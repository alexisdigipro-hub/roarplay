const { app, BrowserWindow, ipcMain, dialog, screen, shell, protocol, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { PassThrough, Readable } = require('stream');
const { pathToFileURL } = require('url');
const media = require('./media');
const updater = require('./updater');

app.setName('RoarPlay');

if (app.isPackaged) {
  media.setFfmpegPath(path.join(process.resourcesPath, 'bin', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'));
  // the Blackmagic RAW reader and the SDK's libraries beside it (a Mac build only)
  media.setBrawPath(path.join(process.resourcesPath, 'bin', 'roarplay-braw'));
  // the RED R3D reader and RED's libraries beside it (a Mac build only)
  media.setR3dPath(path.join(process.resourcesPath, 'bin', 'roarplay-r3d'));
} else {
  if (process.env.ROARPLAY_BRAW) media.setBrawPath(process.env.ROARPLAY_BRAW);
  if (process.env.ROARPLAY_R3D) media.setR3dPath(process.env.ROARPLAY_R3D);
}

// rp://play/<id>: what ffmpeg makes while it plays, read by the page and handed to its <video> piece by piece
protocol.registerSchemesAsPrivileged([{ scheme: 'rp', privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true, corsEnabled: true } }]);

let win;
let quitting = false;
// files to open that came before the window was ready (Finder's Open With, a double click, the command line)
let waiting = [];

function startSize() {
  const a = screen.getPrimaryDisplay().workAreaSize;
  return { width: Math.min(1280, a.width - 40), height: Math.min(820, a.height - 40) };
}

// the window opens where and as it was left (Alex, 3 Nov: "it should remember how I left it"): its place and size,
// maximized, full screen. userData/window.json; a place on a screen no longer there is dropped. The place kept
// is the picture's own; the size of the window with the tools open is kept beside it (`studio`).
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
let studioOn = false, miniOn = false, htmlFull = false, saveTimer = null;
// a window let go smaller than this becomes the mini player (Alex, 3 Dec: "or when you make it small by dragging")
const MINI_W = 340, MINI_H = 140;
function readState() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    if (!s || typeof s !== 'object') return {};
    const ok = ['x', 'y', 'width', 'height'].every((k) => Number.isFinite(s[k])) && s.width >= MINI_W && s.height >= MINI_H;
    if (ok) {
      // at least a good piece of the window's top on one of the screens there are now
      const seen = screen.getAllDisplays().some(({ workArea: a }) => s.x + s.width - 80 > a.x && s.x + 80 < a.x + a.width && s.y >= a.y - 10 && s.y + 40 < a.y + a.height);
      if (!seen) { delete s.x; delete s.y; }
      const a = screen.getDisplayMatching({ x: s.x ?? 0, y: s.y ?? 0, width: s.width, height: s.height }).workArea;
      s.width = Math.min(s.width, a.width); s.height = Math.min(s.height, a.height);
    } else { delete s.x; delete s.y; delete s.width; delete s.height; }
    return s;
  } catch { return {}; }
}
let lastBounds = null, bigBounds = null, studioSize = null;
function writeState() {
  if (!win || win.isDestroyed()) return;
  const full = win.isFullScreen() && !htmlFull;
  if (studioOn && !miniOn && !win.isMinimized() && !win.isMaximized() && !win.isFullScreen()) { const b = win.getBounds(); studioSize = { width: b.width, height: b.height }; }
  if (!studioOn && !miniOn && !win.isMinimized()) lastBounds = (win.isMaximized() || win.isFullScreen()) ? win.getNormalBounds() : win.getBounds();
  if (lastBounds && lastBounds.width >= MINI_W && lastBounds.height >= MINI_H) bigBounds = lastBounds;
  const s = { ...(bigBounds || lastBounds || {}), maximized: win.isMaximized(), fullscreen: full, studio: studioSize };
  try { fs.writeFileSync(stateFile(), JSON.stringify(s)); } catch {}
}
const writeStateSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(writeState, 500); };

const MIN = { pic: [260, 110], studio: [760, 480] };
function createWindow() {
  const frame = process.platform === 'darwin'
    ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 14 } }
    : { titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#eef0f3', height: 40 } };
  const was = readState();
  if (was.studio?.width >= MIN.studio[0]) studioSize = was.studio;
  const place = Number.isFinite(was.width) ? (Number.isFinite(was.x) ? { x: was.x, y: was.y, width: was.width, height: was.height } : { width: was.width, height: was.height, center: true }) : { ...startSize(), center: true };
  if (Number.isFinite(was.width)) lastBounds = { x: was.x, y: was.y, width: was.width, height: was.height };
  win = new BrowserWindow({
    ...place, minWidth: MIN.pic[0], minHeight: MIN.pic[1], show: false, backgroundColor: '#0b0c0e', autoHideMenuBar: true, ...frame,
    title: 'RoarPlay',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.once('ready-to-show', () => {
    if (was.maximized) win.maximize();
    win.show();
    if (was.fullscreen) win.setFullScreen(true);
  });
  for (const ev of ['resize', 'move', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) win.on(ev, writeStateSoon);
  // let go smaller than MINI_W x MINI_H by dragging: the page turns into the mini player (macOS and Windows tell when
  // the drag ends)
  win.on('resized', () => {
    if (miniOn || studioOn || win.isMaximized() || win.isFullScreen()) return;
    const b = win.getBounds();
    if (b.width < MINI_W || b.height < MINI_H) win.webContents.send('want-mini');
  });
  win.on('enter-html-full-screen', () => { htmlFull = true; });
  win.on('leave-html-full-screen', () => { htmlFull = false; setTimeout(() => settle(), 60); writeStateSoon(); });
  win.on('close', () => { clearTimeout(saveTimer); writeState(); });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.once('did-finish-load', () => { if (waiting.length) { win.webContents.send('open-files', waiting); waiting = []; } });
  const outside = (url) => { if (/^https:\/\//i.test(url)) shell.openExternal(url); };
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); outside(url); } });
  win.on('closed', () => { win = null; });
}

// the files on a command line (Windows' Open With and a double click give them so); flags and the app itself left out
const filesIn = (argv) => argv.slice(1).filter((a) => !a.startsWith('-') && fs.existsSync(a) && ![process.execPath, app.getAppPath()].includes(path.resolve(a)));
function openFiles(list) {
  if (!list.length) return;
  if (win && !win.webContents.isLoading()) { win.webContents.send('open-files', list); if (win.isMinimized()) win.restore(); win.focus(); }
  else waiting.push(...list);
}

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', (_e, argv) => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  openFiles(filesIn(argv));
});
// a Mac gives a double-clicked file this way, also before the app is ready
app.on('open-file', (e, file) => { e.preventDefault(); openFiles([file]); });

/* As in the other Roar apps: RoarPlay can update itself only where it may replace itself, in Applications, not opened
   straight from the .dmg or from Downloads. Started from anywhere else, it offers to move itself there once per start. */
function offerApplications() {
  if (process.platform !== 'darwin' || !app.isPackaged || app.isInApplicationsFolder()) return false;
  const r = dialog.showMessageBoxSync({
    type: 'question', buttons: ['Move to Applications', 'Not now'], defaultId: 0, cancelId: 1,
    message: 'Move RoarPlay to Applications?',
    detail: 'From there RoarPlay updates itself, with nothing to download or install by hand. It opens again by itself.',
  });
  if (r !== 0) return false;
  try {
    return app.moveToApplicationsFolder({ conflictHandler: () => true });
  } catch (e) {
    dialog.showErrorBox('RoarPlay could not move itself', `${e?.message || e}\n\nDrag RoarPlay into the Applications folder yourself and open it from there.`);
    return false;
  }
}

// ---------- playing what the window cannot play: ffmpeg into rp://play/<id> ----------

const sessions = new Map(); // id -> { file, info, mode, start, track, part }
const running = new Map();  // session id -> ffmpeg process now playing
let lastId = 0;
let noMetal = false; // set when the BRAW reader fell back from the GPU to the CPU
let brawCpu = false; // the person chose the CPU (Settings)

function stopAll(ids = null) {
  for (const [id, p] of running) { if (ids && !ids.includes(id)) continue; try { p.kill('SIGKILL'); p.reader?.kill('SIGKILL'); } catch {} running.delete(id); }
}

// ffmpeg's output as the response's body. On a Mac the picture is made with the Mac's own encoder first; if that
// cannot start (no output at all), the same again with x264. An ffmpeg that fails before any output is told to the page.
function playStream(s) {
  const out = new PassThrough({ highWaterMark: 1 << 20 });
  let proc = null;
  const run = (hw) => {
    const args = media.streamArgs(s.file, s.info, s.mode, s.start, { track: s.track, hw, part: s.part, maxH: s.maxH });
    // a BRAW or R3D clip: the camera maker's reader decodes, its frames or its sound go straight into this ffmpeg. They used to
    // pass through the app itself (hundreds of MB a second in 4K), which held the window up while it played (Alex, 29 Dec)
    let r = null;
    if (s.info.braw) {
      const src = media.brawSource(s.file, s.info, s.part, s.start, s.maxH);
      // a Mac whose GPU could not hand the picture back once is not asked again (each try costs a seek its start)
      r = spawn(media.readerPath(s.info), src.cmd, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: noMetal || brawCpu ? { ...process.env, ROARPLAY_BRAW_CPU: '1' } : process.env });
      r.on('error', () => {});
    }
    const direct = !!r?.stdout && process.platform !== 'win32';
    const p = spawn(media.ffmpegPath(), args, { windowsHide: true, stdio: [direct ? r.stdout : 'pipe', 'pipe', 'pipe'] });
    proc = p;
    running.set(s.id, p);
    let got = false, err = '';
    if (r) {
      if (direct) r.stdout.destroy(); // ours is closed: the two talk to each other, and each sees the other go
      else { r.stdout.pipe(p.stdin); r.stdout.on('error', () => {}); p.stdin.on('error', () => {}); }
      r.stderr.on('data', (d) => { if (/Metal gave no picture|Metal could not/.test(d)) noMetal = true; err = (err + d).slice(-2000); });
      p.on('close', () => { try { r.kill('SIGKILL'); } catch {} });
      p.reader = r;
    }
    p.stdout.on('data', () => { got = true; });
    p.stdout.pipe(out, { end: false });
    p.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
    p.on('error', (e) => { err = e.message; });
    p.on('close', (code) => {
      if (running.get(s.id) === p) running.delete(s.id);
      if (out.destroyed) return;
      if (!got && hw && code !== 0) return run(false);
      if (!got && code !== 0) win?.webContents.send('stream-error', { id: s.id, error: err.trim().split('\n').pop() || `ffmpeg ${code}` });
      out.end();
    });
  };
  run(s.part === 'video' && s.mode === 'transcode' && process.platform === 'darwin');
  // the page let go (another file, a seek, closed): ffmpeg stops
  out.on('close', () => { if (proc) { try { proc.kill('SIGKILL'); proc.reader?.kill('SIGKILL'); } catch {} if (running.get(s.id) === proc) running.delete(s.id); } });
  return Readable.toWeb(out);
}

function registerProtocol() {
  protocol.handle('rp', (req) => {
    const id = +new URL(req.url).pathname.replace(/\D/g, '');
    const s = sessions.get(id);
    if (!s) return new Response('gone', { status: 404 });
    sessions.delete(id);
    return new Response(playStream(s), { status: 200, headers: { 'Content-Type': s.part === 'audio' ? 'audio/mp4' : 'video/mp4', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });
  });
}

// a downloaded app carries the Mac's quarantine mark; the person allowed RoarPlay itself (Open Anyway), but the camera
// readers in Resources/bin load their makers' libraries, which the Mac refuses to load while marked. RoarPlay takes
// the mark off its own tools (Alex, 31 Oct: a BRAW clip would not open in the installed 0.4.0, while it did in CI).
function unquarantineTools() {
  if (process.platform !== 'darwin' || !app.isPackaged) return;
  const bin = path.join(process.resourcesPath, 'bin');
  try { require('child_process').execFile('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', bin], () => {}); } catch {}
}

app.whenReady().then(() => {
  unquarantineTools();
  if (offerApplications()) return;
  registerProtocol();
  waiting.push(...filesIn(process.argv));
  createWindow();
  updater.start(ipcMain, () => { quitting = true; });
});
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { stopAll(); app.quit(); });
app.on('activate', () => { if (!win && app.isReady()) createWindow(); });

// ---------- IPC ----------

const ALL = [...media.VIDEO_EXT, ...media.AUDIO_EXT, ...Object.keys(media.RAW)];

ipcMain.handle('pick-files', async (_e, lang) => {
  const el = lang === 'el';
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: el ? 'Βίντεο και ήχος' : 'Video and sound', extensions: ALL },
      { name: el ? 'Όλα τα αρχεία' : 'All files', extensions: ['*'] },
    ],
  });
  return r.canceled ? [] : r.filePaths;
});

// what was dropped or chosen, folders opened, in name order; anything that is not video or sound is named, not dropped silently
ipcMain.handle('inspect', (_e, paths) => {
  const files = [], skipped = [];
  const walk = (p, top) => {
    let st; try { st = fs.statSync(p); } catch { return; }
    if (st.isDirectory()) {
      const names = fs.readdirSync(p).filter((f) => !f.startsWith('.')).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
      for (const f of names) walk(path.join(p, f), false);
      return;
    }
    const kind = media.kindOf(p);
    if (kind) files.push({ file: p, name: path.basename(p), kind, size: st.size });
    else if (top) files.push({ file: p, name: path.basename(p), kind: 'unknown', size: st.size }); // ffmpeg may read it anyway
    else skipped.push(path.basename(p));
  };
  for (const p of paths) {
    if (media.isUrl(p)) { files.push({ file: p, name: p.replace(/^https?:\/\//, '').split('?')[0].split('/').pop() || p, kind: 'url', size: 0 }); continue; }
    // a saved list (.m3u / .m3u8): its files, in its order
    if (/\.m3u8?$/i.test(p)) { for (const f of readList(p)) walk(f, true); continue; }
    walk(p, true);
  }
  // one frame of an image sequence stands for the whole sequence; the rest of its frames are left out
  const seen = new Set();
  const out = [];
  for (const f of files) {
    const seq = f.kind === 'unknown' || f.kind === 'sequence' ? media.sequenceOf(f.file) : null;
    if (seq) { if (seen.has(seq.pattern)) continue; seen.add(seq.pattern); out.push({ ...f, file: seq.first, name: `${path.basename(seq.pattern).replace(/%0\d+d/, '#')} (${seq.count})`, kind: 'sequence' }); }
    else out.push(f);
  }
  return { files: out, skipped };
});

ipcMain.handle('probe', async (_e, file, opts = {}) => {
  const info = await media.probe(file, opts);
  try { const st = fs.statSync(file); info.file = { size: st.size, created: st.birthtimeMs || st.ctimeMs, modified: st.mtimeMs }; } catch {}
  // where the first frame sits: the frames, the steps and the timecode count from there
  if (!info.braw) info.phase = info.video ? Math.max(0, (await media.firstPacket(file, info, 0)).pts) : 0;
  // what the page tells its Media Source each part is, for each way of playing it
  const mime = info.video || info.audio.length ? {
    'remux/video': info.video ? media.mimeOf(info, 'remux', 'video') : '', 'transcode/video': info.video ? media.mimeOf(info, 'transcode', 'video') : '',
    'film/audio': media.mimeOf(info, 'remux', 'audio'), 'audio/audio': media.mimeOf(info, 'audio', 'audio'),
  } : {};
  return { info, plan: media.plan(info, file), url: media.isUrl(file) ? file : pathToFileURL(file).href, mime };
});

// one part ('video' or 'audio') of `file` from `start`: its address, and where its zero is in the file
ipcMain.handle('stream', async (_e, { file, info, mode, start = 0, track = 0, part = 'video', maxH = 1080 }) => {
  const id = ++lastId;
  const from = Math.max(0, info.duration ? Math.min(start, info.duration - 0.05) : start);
  const offset = part === 'video' && mode === 'remux' ? (await media.firstPacket(file, info, from)).dts : from;
  for (const k of sessions.keys()) if (k < id - 8) sessions.delete(k);
  sessions.set(id, { id, file, info, mode, start: from, track, part, maxH });
  return { id, url: `rp://play/${id}`, offset };
});
ipcMain.handle('stop', (_e, ids) => stopAll(Array.isArray(ids) ? ids : null));

ipcMain.handle('waveform', (_e, { file, track, duration }) => media.waveform(file, track, 1600, duration));
ipcMain.handle('cover', async (_e, file) => { const b = await media.cover(file); return b ? `data:image/jpeg;base64,${b.toString('base64')}` : null; });

// the frame on screen as a picture: beside the file, on the Desktop or in a chosen folder (Settings > Saved frames)
ipcMain.handle('snapshot', async (_e, { file, at, label, info, format = 'png', where = 'beside', folder = '' }) => {
  const ext = format === 'jpg' ? 'jpg' : 'png';
  label = String(label).replace(/[\\/:*?"<>|\x00-\x1f]/g, '-'); // only a name, never a way into another folder
  const stem = media.isUrl(file) ? 'RoarPlay' : path.parse(file).name;
  let dir = where === 'folder' && folder ? folder : where === 'desktop' || media.isUrl(file) ? app.getPath('desktop') : path.dirname(file);
  try { fs.accessSync(dir, fs.constants.W_OK); } catch { dir = app.getPath('desktop'); }
  let out = path.join(dir, `${stem} ${label}.${ext}`);
  for (let i = 2; fs.existsSync(out); i++) out = path.join(dir, `${stem} ${label} ${i}.${ext}`);
  try { await media.frameAt(file, at, out, info); return { ok: true, out }; } catch (e) { return { ok: false, error: e.message }; }
});

// a small frame for the bar's thumbnail
ipcMain.handle('thumb', async (_e, { file, at, info }) => { const b = await media.thumb(file, at, info); return b ? `data:image/jpeg;base64,${b.toString('base64')}` : null; });

// subtitles: the tracks inside the file and the files beside it, each as WebVTT text when asked
ipcMain.handle('sub-files', (_e, file) => media.subtitleFilesBeside(file));
ipcMain.handle('subtitles', async (_e, job) => { try { return { ok: true, vtt: await media.subtitles(job.file, job) }; } catch (e) { return { ok: false, error: e.message }; } });
ipcMain.handle('pick-sub', async (_e, lang) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: lang === 'el' ? 'Υπότιτλοι' : 'Subtitles', extensions: media.SUB_EXT }] });
  return r.canceled ? null : r.filePaths[0];
});

// the queue as an M3U list, and an M3U read back
ipcMain.handle('save-list', async (_e, { files, lang }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), lang === 'el' ? 'Λίστα.m3u8' : 'List.m3u8'), filters: [{ name: 'M3U', extensions: ['m3u8', 'm3u'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, '#EXTM3U\n' + files.map((f) => `#EXTINF:-1,${path.basename(f)}\n${f}`).join('\n') + '\n');
  return r.filePath;
});

// the professional side (0.3): the packets, the QC report, a LUT, the notes saved out
const scans = new Map(); // file -> packets, kept while the app runs
ipcMain.handle('packets', async (_e, { file, info }) => {
  if (scans.has(file)) return scans.get(file);
  const pk = await media.packets(file, info, { onProgress: (p) => win?.webContents.send('scan-progress', { file, p }) });
  if (scans.size > 20) scans.delete(scans.keys().next().value);
  scans.set(file, pk);
  return pk;
});
ipcMain.handle('qc', (_e, { file, info }) => media.qc(file, info, { onProgress: (p) => win?.webContents.send('qc-progress', { file, p }) }));
ipcMain.handle('pick-lut', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'LUT (.cube)', extensions: ['cube'] }] });
  if (r.canceled) return null;
  try { return { file: r.filePaths[0], lut: media.parseCube(fs.readFileSync(r.filePaths[0], 'utf8')) }; } catch (e) { return { file: r.filePaths[0], error: e.message }; }
});
ipcMain.handle('read-lut', (_e, file) => { try { return { file, lut: media.parseCube(fs.readFileSync(file, 'utf8')) }; } catch (e) { return { file, error: e.message }; } });
ipcMain.handle('pick-one', async (_e, lang) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: lang === 'el' ? 'Βίντεο και ήχος' : 'Video and sound', extensions: ALL }, { name: lang === 'el' ? 'Όλα τα αρχεία' : 'All files', extensions: ['*'] }] });
  return r.canceled ? null : r.filePaths[0];
});
// the notes (markers, rating, the QC report) saved as a text file the person names: CSV, EDL or plain text
ipcMain.handle('save-text', async (_e, { name, text, ext, lang }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, text);
  return r.filePath;
});
function readList(p) {
  try {
    const dir = path.dirname(p);
    return fs.readFileSync(p, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
      .map((l) => (media.isUrl(l) || path.isAbsolute(l) ? l : path.join(dir, l)));
  } catch { return []; }
}
ipcMain.handle('pick-folder', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? null : r.filePaths[0]; });
ipcMain.handle('braw-look', (_e, l) => media.setBrawLook(l));
// Settings > Playing: the GPU (Metal, the start) or the CPU decodes BRAW; a GPU that failed once stays off (noMetal)
ipcMain.handle('braw-decode', (_e, d) => { brawCpu = d === 'cpu'; });
ipcMain.handle('on-top', (_e, on) => { if (win) win.setAlwaysOnTop(!!on, 'floating'); });

// Open with RoarPlay (Alex, 31 Oct): on a Mac the helper tells the system; on Windows the system's own page opens,
// where the person picks RoarPlay (Windows lets no app do that for itself)
ipcMain.handle('file-kinds', () => ({ video: media.VIDEO_EXT, audio: media.AUDIO_EXT }));
// the helper that talks to the Mac about file kinds (helper/setdefault.swift); `mode` is '--status', '--broad' or ''
function runHelper(mode, exts) {
  const helper = path.join(process.resourcesPath, 'bin', 'setdefault');
  if (!app.isPackaged || !fs.existsSync(helper)) return Promise.resolve({ ok: false, error: 'The helper is missing (it comes with the installed app)' });
  return new Promise((resolve) => {
    require('child_process').execFile(helper, ['com.themadlions.roarplay', ...(mode ? [mode] : []), ...exts], { timeout: 120000, maxBuffer: 1 << 20 }, (e, out) => {
      if (e && !out) return resolve({ ok: false, error: e.message });
      const map = {};
      for (const l of String(out).trim().split('\n')) { const i = l.indexOf('='); if (i > 0) map[l.slice(0, i)] = l.slice(i + 1); }
      resolve({ ok: true, map });
    });
  });
}
// which app opens each kind now (a Mac only): ext -> bundle id
ipcMain.handle('default-status', async (_e, exts) => {
  if (process.platform !== 'darwin') return { ok: false };
  return runHelper('--status', exts);
});
ipcMain.handle('set-default', async (_e, { exts, broad }) => {
  if (process.platform === 'win32') { shell.openExternal('ms-settings:defaultapps?registeredAppUser=RoarPlay').catch(() => shell.openExternal('ms-settings:defaultapps')); return { ok: true, opened: true }; }
  if (process.platform !== 'darwin') return { ok: false, error: 'Only on a Mac or Windows' };
  if (broad) return runHelper('--broad', []);
  if (!Array.isArray(exts) || !exts.length) return { ok: false, error: 'Nothing ticked' };
  const r = await runHelper('', exts);
  if (!r.ok) return r;
  const vals = Object.values(r.map);
  return { ok: true, done: vals.filter((x) => x === 'ok').length, same: vals.filter((x) => x === 'same').length, of: exts.length, map: r.map, detail: Object.entries(r.map).filter(([, v]) => !['ok', 'same'].includes(v)).map(([k, v]) => `${k}: ${v}`).join(', ') };
});

ipcMain.handle('reveal', (_e, file) => shell.showItemInFolder(file));
ipcMain.handle('copy', (_e, text) => clipboard.writeText(String(text || '')));

// the window takes the picture's shape (Alex, 31 Oct): `extra` is what the window holds around the picture (the top
// row, the transport, the side, the paddings), so the picture itself keeps `ratio` while the window is resized by hand
ipcMain.handle('fit', (_e, { ratio, extra, resize }) => {
  if (!win) return;
  if (!ratio || miniOn || studioOn) { win.setAspectRatio(0); return; }
  win.setAspectRatio(ratio, { width: Math.round(extra.width), height: Math.round(extra.height) });
  if (!resize) return;
  // keep the width, give the picture its height; smaller only when the screen is smaller
  const area = screen.getDisplayMatching(win.getBounds()).workArea;
  const [w] = win.getContentSize();
  let pw = w - extra.width, ph = Math.round(pw / ratio);
  if (ph + extra.height > area.height - 20) { ph = area.height - 20 - extra.height; pw = Math.round(ph * ratio); }
  const [minW, minH] = win.getMinimumSize();
  const cw = Math.max(minW, pw + extra.width), ch = Math.max(minH, ph + extra.height);
  const b = win.getBounds();
  win.setContentSize(cw, ch);
  // stay on the screen
  const nb = win.getBounds();
  win.setPosition(Math.max(area.x, Math.min(b.x, area.x + area.width - nb.width)), Math.max(area.y, Math.min(b.y, area.y + area.height - nb.height)));
});
/* the two shapes of the window (Alex, 29 Dec: "when it starts I do not want a frame; with hover the basic buttons, and one of
   them opens it"): the picture alone, and the picture with the tools. Each keeps its own size; a full or maximized window
   stays as it is and settles when it is let go. */
let picBefore = null;
function settle() {
  if (!win || win.isDestroyed() || miniOn || win.isMaximized() || win.isFullScreen() || htmlFull) return;
  const now = win.getBounds(), a = screen.getDisplayMatching(now).workArea;
  let w, h, cx = now.x + now.width / 2, cy = now.y + now.height / 2;
  if (studioOn) {
    if (!picBefore) picBefore = now;
    w = studioSize?.width || Math.max(1240, now.width + 240); h = studioSize?.height || Math.max(780, now.height + 60);
    win.setAspectRatio(0);
  } else {
    if (!picBefore) return;
    w = picBefore.width; h = picBefore.height; cx = picBefore.x + w / 2; cy = picBefore.y + h / 2; picBefore = null;
  }
  w = Math.round(Math.min(w, a.width - 16)); h = Math.round(Math.min(h, a.height - 16));
  win.setMinimumSize(...MIN[studioOn ? 'studio' : 'pic']);
  win.setBounds({ x: Math.round(Math.max(a.x, Math.min(cx - w / 2, a.x + a.width - w))), y: Math.round(Math.max(a.y, Math.min(cy - h / 2, a.y + a.height - h))), width: w, height: h });
}
ipcMain.handle('studio', (_e, on) => {
  if (!win || !!on === studioOn) return;
  writeState();
  studioOn = !!on;
  settle();
});
// the window's own buttons (the Mac's three lights, Windows' three marks) come and go with the controls
function chrome(show) {
  if (!win || win.isDestroyed()) return;
  if (process.platform === 'darwin') win.setWindowButtonVisibility(!!show);
  else win.setTitleBarOverlay({ color: '#00000000', symbolColor: show ? '#eef0f3' : '#00000000', height: 40 });
}
ipcMain.handle('chrome', (_e, show) => { if (!miniOn) chrome(show); });
// the picture is what one takes hold of to move the window: 'start' at the press, true as the mouse goes, false when it is let go;
// where the mouse is on the screen is asked of the system, so the window's own moving cannot confuse it
let dragFrom = null;
ipcMain.handle('drag', (_e, d) => {
  if (!win || !d || win.isMaximized() || win.isFullScreen()) { dragFrom = null; return; }
  const at = screen.getCursorScreenPoint();
  if (d === 'start') dragFrom = { at, b: win.getBounds() };
  else if (dragFrom) win.setBounds({ ...dragFrom.b, x: Math.round(dragFrom.b.x + at.x - dragFrom.at.x), y: Math.round(dragFrom.b.y + at.y - dragFrom.at.y) });
});
/* the mini player (Alex, 3 Dec: "a very small player, a line, playing somewhere at the edge"): one strip, 52 high, at
   the foot of the screen on the right, over the other windows; its width can be dragged, not its height. The way back
   is the size from before (or, when it came from dragging the window small, the last size that was not small). */
const MINI = { w: 400, h: 52 };
let miniBefore = null;
ipcMain.handle('mini', (_e, on) => {
  if (!win || !!on === miniOn) return;
  if (on) {
    if (win.isFullScreen()) win.setFullScreen(false);
    if (win.isMaximized()) win.unmaximize();
    writeState();
    miniBefore = { bounds: win.getBounds(), onTop: win.isAlwaysOnTop() };
    miniOn = true;
    win.setAspectRatio(0);
    if (process.platform === 'darwin') win.setWindowButtonVisibility(false);
    const w = MINI.w + (process.platform === 'win32' ? 140 : 0);
    win.setMinimumSize(260, MINI.h);
    win.setMaximumSize(2000, MINI.h);
    const a = screen.getDisplayMatching(win.getBounds()).workArea;
    win.setBounds({ x: a.x + a.width - w - 16, y: a.y + a.height - MINI.h - 16, width: w, height: MINI.h });
    win.setAlwaysOnTop(true, 'floating');
  } else {
    miniOn = false;
    const a = screen.getDisplayMatching(win.getBounds()).workArea;
    win.setMaximumSize(Math.max(a.width, 10000), Math.max(a.height, 10000));
    win.setMinimumSize(...MIN[studioOn ? 'studio' : 'pic']);
    chrome(true);
    let b = miniBefore?.bounds;
    if (!b || b.width < MINI_W || b.height < MINI_H) b = bigBounds;
    if (studioOn && b && b.width < MIN.studio[0]) b = null;
    if (b) win.setBounds(b);
    else { win.setSize(startSize().width, startSize().height); win.center(); }
    win.setAlwaysOnTop(!!miniBefore?.onTop, 'floating');
    miniBefore = null;
    writeStateSoon();
  }
});
ipcMain.handle('platform', () => process.platform);
ipcMain.handle('version', () => app.getVersion());
ipcMain.handle('title', (_e, t) => { if (win) win.setTitle(t || 'RoarPlay'); });
