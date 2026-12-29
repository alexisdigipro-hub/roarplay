# RoarPlay · instructions for Claude Code

RoarPlay plays every video and every sound file on your own computer: ProRes, DNxHD/HR, MXF, MKV, AVI, MPEG-2, WAV, FLAC,
AC3, AIFF and the rest, with a director's transport (timecode, J K L, frame steps, in and out, a frame as PNG).
The Mad Lions Lab (Alex Konstantinidis, film director, Athens; not a developer). Talk to him in Greek, friendly and
concrete, no em dashes; the app's own text is English by default, with Greek as a choice (renderer.js: `t()` and the
`EL` table, English text as the key; in index.html `data-i18n`, `data-i18n-html`, `data-i18n-label`). Every new text
goes through `t()` or a data-i18n attribute and gets its Greek.

- Electron app (Mac and Windows), no build step: `src/index.html`, `renderer.js`, `styles.css` are the page;
  `src/main.js` the window, the IPC and the `rp://` protocol; `src/preload.js` what the page may ask; `src/updater.js`
  the self-update (from the newest GitHub release, Restart to update, and the offer to move itself to Applications).
- `src/media.js` is the engine, plain Node around ffmpeg (no ffprobe: `ffmpeg -i` is read): `probe` (what a file is
  made of), `plan` (how it is played: native / remux / transcode / audio / none), `streamArgs` + `mimeOf` (the ffmpeg
  that plays it and what the window is told), `firstPacket` (the keyframe a copied picture starts at), `waveform`,
  `cover`, `frameAt`. Change it only with `npm test` passing (`FFMPEG=/usr/bin/ffmpeg npm test` where npm cannot install).
- How it plays: what the window decodes itself (H.264, HEVC on Mac and Windows, VP9, AV1; AAC, MP3, FLAC, Opus, PCM) is the
  `<video>`'s src. Everything else comes in pieces through a Media Source: the picture and the sound each from their own
  ffmpeg (`rp://play/<id>`, a fragmented MP4 whose zero `timestampOffset` puts at its place in the file), each started
  again at a seek outside what has come, never more than `AHEAD` seconds ahead (renderer.js feed / keepFed). A copied
  picture (remux) keeps its own codec; a made-again one is H.264 (VideoToolbox on a Mac, x264 elsewhere); sound is AAC
  for a film, FLAC for a sound file. Camera RAW (BRAW, R3D, ARRIRAW…) is refused with the name of the tool that opens it.
- Frames and timecode count from the file's first frame (`info.phase`, firstPacket at 0); the frame on screen is
  `shownTime` (requestVideoFrameCallback), the steps and the marks go from it; drop-frame when the file's timecode has `;`.
- ffmpeg is a static binary per platform in `vendor/ffmpeg/<platform>-<arch>/` (scripts/fetch-ffmpeg.js, run by
  `npm install`; 9.1 since 0.7.3, every download fixed by its SHA-256; the Linux one is nonfree, only for tests); packaged as `resources/bin/ffmpeg`. The Mac build makes arm64 and x64 from one machine.
- Look: RoarMail's Simba as the other Lab apps (floating graphite glass cards, red #d40000 that glows, the chosen thing
  lit from inside, 12px corners, Jost wordmark from src/fonts). Keep it in step with RoarMorph's theme.css.
- Settings (the gear, Cmd/Ctrl+,): language, what happens at the end of a file, what the clock shows, playing quality
  (1080p or full), sequence fps, resume, the window, saved frames, Open with RoarPlay, updates, the keys. New settings go
  there, as a DEFAULTS key in renderer.js.
- 0.2.0 (Alex, 31 Oct, from the players' comparison): subtitles (media.js subtitles -> WebVTT, drawn by the page in #subs,
  tracks inside and files beside), speed with pitch kept, chapters, the Picture popover (fit/fill/1:1, aspect mask #mask,
  zoom, turn, look as CSS filter; the window takes the picture's shape through main.js 'fit' = setAspectRatio), the Sound
  popover (Web Audio graph in renderer.js audioStart: channel gains, delay, 10 biquads; output device by setSinkId),
  resume positions, the queue kept and as M3U, thumbnails on the bar (media.js thumb), image sequences (media.js
  sequenceOf / inputArgs), web addresses, picture in picture, always on top, the small bezel (body.compact, main.js
  'compact'), full Info (media.js parseDetail), Open with RoarPlay (helper/setdefault.swift built in CI, Resources/bin).
- 0.3.0 (the professional side, Alex 31 Oct): the player is an object (`main`, and `B` for the compare) so startAt / feed /
  keepFed / closeMse take a player; Scopes tab: meters and loudness (src/lufs-worklet.js, K-weighting and 100 ms blocks;
  renderer.js onLufsBlock gates and sums), scopes from a 192px copy of the frame (drawScopeNow), GOP and bitrate from
  media.js packets (framecrc, no decoding), the QC report from media.js qc (blackdetect, freezedetect, silencedetect,
  ebur128, decode errors) plus packet gaps; Notes tab: rating and markers in localStorage 'notes', CSV and EDL out
  (main.js save-text); LUT: media.js parseCube, a WebGL2 3D texture in #glc over the video (applyLut / drawLutFrame);
  compare: B player over A, wipe or side by side, syncB every 300 ms; six-channel downmix in applyAudio.
- 0.4.0 Blackmagic RAW (Alex, 31 Oct): helper/braw.cpp against the Blackmagic RAW SDK, which is never in the repo: Alex
  sends it with RoarTransfer, `.github/workflows/sdk.yml` (manual, token + name) copies it into the draft release
  `sdk-braw`, `scripts/braw-build.sh` (desktop.yml and braw-check.yml, Mac) builds the reader universal and proves it
  on the SDK's sample.braw. Shipped as Resources/bin/roarplay-braw with BlackmagicRawAPI.framework beside it. media.js:
  probeBraw, brawSource (reader args + ffmpeg rawvideo / PCM input), brawScale; main.js pipes the reader into ffmpeg.
- 0.4.1 to 0.4.5 (Alex, 31 Oct, on his own clips): the quarantine mark is taken off Resources/bin at start; the build
  takes the newest SDK zip (BRAW 6.0); the BRAW colour (Settings > Playing: Rec.709 / camera LUT / as shot, braw.cpp
  lookFor, media.js setBrawLook); braw.cpp toRGBA makes any SDK output the size ffmpeg was told, and rows are packed
  (the SDK rounds the buffer up to 4 KB pages: size / height is not the row length; this was the stripes on URSA Cine).
- 0.5.0 RED R3D: helper/r3d.cpp, scripts/r3d-build.sh (universal, RED's dylibs beside it), SDK in draft release sdk-r3d.
  media.js carries a RED clip as info.braw with reader 'r3d' (readerPath, BGRA, s32le), one path for both readers.
- Camera clips to prove on: Alex sends them with RoarTransfer, sdk.yml (name braw-clip / r3d-clip) keeps them in
  draft releases (over 2 GB in parts); braw-check.yml and r3d-check.yml decode them at every scale and put small
  pictures in the draft release camera-looks, to be looked at before a release. The logs are public: never print a picture, a clip's facts or a part of an SDK there. Never ship a camera fix unseen.
- 0.6.0 (Alex, 3 Nov): RoarPlay opens as it was left: the page's state is the `S` settings in localStorage (side false by
  default, sideTab, loop, moreOpen, volume, speed…; save() keeps the side from before the small bezel), the window's place,
  size, maximized and full screen are main.js window.json. Settings are RoarMail's sheet (index.html #settings: .set-side
  with .set-item pages and the sliding .list-lens, .set-head big title, .set-sec / .set-sub / .set-group cards of
  .set-row and .check rows; styles.css "Settings as RoarMail's"; renderer.js drawSetHead). New settings go in a card there.
- 0.7.0 (Alex, 3 Dec): every tool in sight, in groups (no ⋯): the transport row, then .toolbar with Playing / Picture /
  Sound (.tgroup of .tb pills with their words); the side's tabs in the top row. A new tool goes into one of those groups.
  The mini player: body.mini, #mini, renderer.js setMini, main.js 'mini' and the 'resized' -> want-mini below 480 x 300.
- 0.8.0 (28 Dec): one row under the picture; Picture and Sound live in the side's Adjust (popovers only in full screen, dockAdjust); side
  closed and playing, the picture takes the whole window; the clock takes a typed timecode (G). This replaces 0.7.0's second row.
- 1.0.0 (Alex, 29 Dec: "a very smart tidy-up, everything grouped, without so many buttons, fresh, more 2027", Settings too): the row under
  the picture is only clock, frame back, play, frame on, volume, #viewBtn (#popView: mini, only the picture, picture in picture), full screen,
  and on camera RAW #picSpeed and #rawRes (body.raw). Every other tool lives in one of the six groups of the rail (#sideTab: queue, play,
  picture, sound, check, notes; PANELS, openTab, setSide), whose panel (.side) opens beside the picture; drawDots() marks a group that is not as
  it starts. **A new tool goes into its group's panel and into TOOLS (Find, Cmd/Ctrl+K) with its Greek; never a new button in the row.** Settings
  are six pages named as the groups; what has a control in a panel is not repeated there. Full screen is the whole page (body.full, body.idle).
  Its styles are the last block of styles.css ("1.0"). This replaces what 0.6.0 to 0.9.0 say of rows, tabs, Adjust and #sideBtn's place.
- **2.0.0** (Alex, 29 Dec, with two pictures: "when it starts I do not want a frame; with hover the basic buttons, and one of them opens it, in an
  arrangement of our own, with the logic of liquid glass, blurred and dark, the corners a little rounded"): two shapes. **The picture alone**, always
  the start: it fills the window, the name (.top) and one row (.transport) come over it with the mouse (body.over, peek / restUi) and go with it; the
  picture itself is what moves the window (main.js 'drag'). **The tools** (body.studio, setStudio, B or #studioBtn; openTab opens them too): .rail with
  Find, the six groups by name and Settings at the left, the picture and its row in the middle, the group's .side at the right (S.panel). Each shape
  has its own window size (main.js settle, 'studio'); the window's own buttons come and go with the controls (main.js chrome). The glass is lit by the
  film: paintAmb draws the frame 48 px wide, blurred in itself, four times a second, into every canvas.amb; never a backdrop-filter. Corners: --r 8px,
  --R 12px; only play is round. This replaces what 1.0.0, 0.9.0 and 0.6.0 say of the top row, the rail at the right, full screen's floating bars, the
  small bezel (gone: the picture alone is it) and "opens as it was left" for the panel.
- 0.9.0 (29 Dec): two looks, Settings > General > Look (S.look, html[data-look], applyLook): Glass (the key is still graphite) and EditPanel (src/theme-panel.css only). Anything new must look right in both. The side opens and closes with #sideBtn (setSide), or a press on the tab that is on.
- Light (Alex, 29 Dec: "make it much lighter, it must not stutter"): the page draws per film frame (watchFrames), never in an endless
  requestAnimationFrame; what moves while playing moves by transform (put / fill); no backdrop blur anywhere; scopes and meters work only when scopesOn();
  the list is patched row by row (drawQueue); loudness is a histogram (lufsAdd); camera readers write straight into ffmpeg, never through main.js;
  what stands in the window's store is bounded by bytes (aheadOf / behindOf) and a piece is never dropped (append).
- Slow motion (Alex, 3 Dec, 0.7.1): only camera RAW clips; #picSpeed sets info.braw.k, fps = fps0 × k, so picture, bar
  and length are k times shorter while the real-time sound stays; timecode counts at fps0 (braw.fps0).
- Licences (Alex, 3 Dec): licenses/EULA.txt (RoarPlay's own terms, which the RED SDK licence requires: no redistribution, no reverse engineering, ownership kept by us and our suppliers, no warranty, limited liability, other RED software under its own licence) and licenses/NOTICES.txt (FFmpeg, Blackmagic RAW, RED R3D, Electron, Jost) ship in Resources/licenses with ffmpeg.txt. Never publish the RED SDK licence text (it is confidential) and never market RoarPlay with RED's or Blackmagic's names.
- Signing: the Mac build is signed with Developer ID and notarized (scripts/devid.py, the ASC_* secrets, as RoarMe and RoarMail); it opens with no warning.
- Releases: bump `version` in package.json, tag `vX.Y.Z`, push the tag (.github/workflows/desktop.yml); the release's
  files are the download links (themadlions.com/lab/roarplay/) and what src/updater.js looks at.
- Work on a branch, open a PR, wait for the green check (.github/workflows/check.yml), merge it yourself.
