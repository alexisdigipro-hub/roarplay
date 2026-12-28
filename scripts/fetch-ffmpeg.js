// Brings the static ffmpeg of each platform into vendor/ffmpeg/<platform>-<arch>/
//
// Every download is fixed: its exact address and its SHA-256. A file that is not byte for byte the one tried here stops
// the build. To move to a newer ffmpeg: change the address and the SHA-256 (the builders publish it beside the file),
// then run the tests and look at real clips.
//   Mac and Linux: Martin Riedl's builds (ffmpeg.martin-riedl.de). Windows: gyan.dev's essentials build.
//   The Mac and Windows builds, which RoarPlay ships, are plain GPL v3. The Linux one has "nonfree" parts and may not be
//   given to others: it is only for the tests.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const VERSION = '9.1';
const RIEDL = 'https://ffmpeg.martin-riedl.de/download';
const SOURCES = {
  'darwin-arm64': [`${RIEDL}/macos/arm64/1795207104_9.1/ffmpeg.zip`, '1f66e9a690a7f1c9e60b012379f8869c11818d1797f45b21dbb2f2564ba61ae1'],
  'darwin-x64': [`${RIEDL}/macos/amd64/1795212433_9.1/ffmpeg.zip`, '35b3d82cccc2c1d644d49d15f5e57eb913a08ef68f798042c90eecec62c51f1e'],
  'linux-x64': [`${RIEDL}/linux/amd64/1795205506_9.1/ffmpeg.zip`, '707d4fa675932cc310e39e1506ac9224049786119689e345fed1c453a8a0896e'],
  'linux-arm64': [`${RIEDL}/linux/arm64/1795204341_9.1/ffmpeg.zip`, 'e42242dd20b01cf9fe6cff1902b6e5e72be07c2b551d95abc8f332cdb0ff7d86'],
  'win32-x64': ['https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.zip', 'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd'],
};
const targets = process.argv.slice(2).length ? process.argv.slice(2) : [`${process.platform}-${process.arch}`];
const LICENCE = path.join(__dirname, '..', 'build', 'GPL-3.0.txt');

// a zip opened with what the system has: bsdtar on a Mac and Windows, unzip on Linux
function unzip(zip, dir) {
  try { execFileSync('tar', ['-xf', zip, '-C', dir], { stdio: 'ignore' }); return; } catch { /* GNU tar opens no zip */ }
  execFileSync('unzip', ['-oq', zip, '-d', dir], { stdio: 'ignore' });
}
function find(dir, name) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const f = find(p, name); if (f) return f; } else if (e.name === name) return p;
  }
  return '';
}

(async () => {
  for (const t of targets) {
    if (!SOURCES[t]) throw new Error(`${t}: no ffmpeg for this platform`);
    const [url, sha] = SOURCES[t];
    const name = t.startsWith('win32') ? 'ffmpeg.exe' : 'ffmpeg';
    const dir = path.join(__dirname, '..', 'vendor', 'ffmpeg', t);
    const out = path.join(dir, name), mark = path.join(dir, 'SOURCE');
    if (fs.existsSync(out) && fs.existsSync(mark) && fs.readFileSync(mark, 'utf8').includes(sha)) { console.log(`ok ${t} is here already`); continue; }
    fs.mkdirSync(dir, { recursive: true });
    console.log(`getting ffmpeg ${VERSION} for ${t}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${t}: HTTP ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer());
    const got = crypto.createHash('sha256').update(data).digest('hex');
    if (got !== sha) throw new Error(`${t}: this is not the ffmpeg we know (SHA-256 ${got})`);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ffmpeg-'));
    try {
      const zip = path.join(tmp, 'ffmpeg.zip');
      fs.writeFileSync(zip, data);
      unzip(zip, tmp);
      const bin = find(tmp, name);
      if (!bin) throw new Error(`${t}: no ${name} in the download`);
      fs.copyFileSync(bin, out);
      fs.chmodSync(out, 0o755);
      // the licence goes with the app (Resources/licenses/ffmpeg.txt)
      fs.writeFileSync(path.join(dir, 'LICENSE'), `FFmpeg ${VERSION}, https://ffmpeg.org, under the GNU General Public License, version 3.\nBuild: ${url}\nSource code: https://ffmpeg.org/releases/ffmpeg-${VERSION}.tar.xz\n\n${fs.readFileSync(LICENCE, 'utf8')}`);
      fs.writeFileSync(mark, `${url}\n${sha}\n`);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    console.log(`ok ${t}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
