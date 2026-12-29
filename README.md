# RoarPlay

**Plays everything.** Every video and every sound file, on your own computer. The Mad Lions Lab.

Download: [Mac with Apple Silicon](https://github.com/alexisdigipro-hub/roarplay/releases/latest/download/RoarPlay-Mac-arm64.dmg) ·
[Mac with Intel](https://github.com/alexisdigipro-hub/roarplay/releases/latest/download/RoarPlay-Mac-x64.dmg) ·
[Windows](https://github.com/alexisdigipro-hub/roarplay/releases/latest/download/RoarPlay-Windows-Setup.exe)

Signed with Developer ID and notarized by Apple since 0.6.2: it opens with no warning. scripts/devid.py in desktop.yml finds the account's Developer ID certificate (its key is derived from the ASC_KEY_P8 secret, never stored); the updater only swaps in a new app whose signature holds. ffmpeg's licence ships in Resources/licenses/ffmpeg.txt, with RoarPlay's own terms (EULA.txt) and the notices of the other parts inside it (NOTICES.txt) since 0.6.3.
RoarPlay offers to move itself to Applications; from there it updates itself.

## What it plays

- **Video**: MP4, MOV, M4V, MKV, WebM, AVI, WMV, FLV, MPEG-1/2 (MPG, VOB, TS, MTS, M2TS), 3GP, OGV, MXF, DV, GIF, and
  everything else ffmpeg reads. Codecs: H.264, HEVC, VP8/9, AV1, ProRes (every flavour), DNxHD and DNxHR, XDCAM, MPEG-2,
  MPEG-4, DV, MJPEG, Cinepak, and the rest.
- **Sound**: MP3, WAV (and BWF), AIFF, FLAC, ALAC, AAC/M4A, Ogg, Opus, WMA, AC3, E-AC3, DTS, APE, WavPack, AMR, CAF, and more.
- **VJ and LED-wall codecs**: Resolume DXV (every quality, with or without alpha), HAP, NotchLC.
- **Image sequences**: DPX, EXR, PNG, TIFF, JPEG, DNG (CinemaDNG) numbered frames play as one clip, at 24, 25 or 30 fps (Settings).
- **Web addresses**: a direct http(s) link to a video or sound file (Cmd/Ctrl+U, or drop the link on the window).
- **Blackmagic RAW** (.braw, on a Mac): decoded by Blackmagic's own SDK (6.0, every camera up to URSA Cine 17K and
  PYXIS 12K), at the size the screen needs, with its timecode, its sound, the camera's name, frame steps, In/Out, saved
  frames. Colour (Settings > Picture): Rec.709 (the default), the camera's LUT, or as shot.
  Info shows the clip's gamma, gamut, LUT and the sizes it decodes at.
- **REDCODE RAW** (.R3D, on a Mac, since 0.5.0): decoded by RED's own SDK (9.2.1), the same way: the size the screen
  needs, timecode, sound, the camera's name.
- **Camera RAW resolution** (since 0.5.1, Alex: "no reason to play it full"): a **Auto / Full / Half / Low** button in the bar,
  only for BRAW and R3D clips, decodes at 1/1, 1/2 or 1/4 of the clip's size. **Auto** (0.5.2, the start) takes the largest
  that keeps the picture no taller than 1700 (a 6K clip at Half, 12K and 17K at Low). A press goes on from the same frame.
- **Smooth RAW** (0.5.2, Alex: "make it play like oil"): on his URSA Cine 17K clip Half decoded at 8 fps, Low at 26, hence
  Auto. Blackmagic RAW is decoded on the Mac's GPU (Metal) where it can hand the picture back, else on the CPU as before
  (remembered until RoarPlay closes); the picture is made H.264 no larger than 4K (Full), 1440p (Half) or 1080p (Low), so
  the Mac's own encoder always takes it (it stops at 4096x2304: Half of a 12K or 17K clip fell back to the slow software one).
  Settings > Picture > Blackmagic RAW is decoded by: Graphics (the start) or Processor. Metal's picture equals the CPU's
  (PSNR 48.7 dB on Alex's clip).
- **Not yet**: ARRIRAW, Canon RAW, Nikon N-RAW, and BRAW and R3D on Windows. RoarPlay says which tool opens each.

What the computer decodes itself (H.264, HEVC, VP9, AV1; AAC, MP3, FLAC, Opus, WAV) plays as it is. Everything else is
made playable by ffmpeg while it plays, on your own computer, with nothing written to disk: a picture the computer can
decode in a wrapper it cannot read (H.264 in MKV, AVI, TS) is only re-wrapped; a picture it cannot decode (ProRes,
DNxHR, MPEG-2…) is made H.264 on the fly (with the Mac's own encoder), at 1080p for smooth playing on every computer
(Settings > Full keeps the size); sound the computer cannot play comes as FLAC, lossless. The Info tab says which of
these is happening.

## The player

- **Turn** (since 0.5.1): Picture > Turn 90° (or R) turns the picture 90° at each press, fitted whole in the
  window; Picture > Turn keeps 0°, 90°, 180°, 270° and the flips.

- **Clock**: timecode from the file's own (01:00:00:00, drop-frame as 01:00:00;00), or time, or frames. Click it to switch.
- **J K L** as in the edit suite: J back, L forward, faster with each press (up to 8×), K stops. K held with J or L: one frame.
- **Arrows**: one frame back or forward; with Shift, one second. Home and End.
- **I and O** mark in and out; Shift+I / Shift+O go there; `/` plays from in to out; Cmd/Ctrl+L loops; Alt+X clears.
- **Cmd/Ctrl+Shift+S** (or Picture > Save frame) saves the frame on screen as a PNG, full size, beside the file, named with its timecode.
  The In and Out handles on the bar clear with a click; the × beside them clears both.
- **Subtitles** (S, or Picture > Subtitles): the tracks inside the file (MKV, MOV, MP4) and any .srt/.ass/.vtt/.sub beside
  it (Film.srt, Film.el.srt), or a file you pick; three sizes; delay in half seconds. Bitmap subtitles (DVD, Blu-ray) are
  named but cannot be shown.
- **Speed** 0.25× to 4× (Playing > Speed, or [ and ], \ for normal), the voices keeping their pitch.
- **Chapters**: ticks on the bar with their names, Page Up and Page Down, the list in Info.
- **Picture**: Fit, Fill or 1:1; an aspect (2.39, 2.00, 1.85, 16:9, 4:3, 1:1, 4:5, 9:16) that
  reshapes the window itself and fills it with the picture (in full screen or with the tools open, dark bands show the frame instead);
  zoom; turn, mirror, upside down; brightness, contrast, saturation. The window takes the picture's shape when a file
  opens and keeps it while you resize (can be turned off).
- **Sound**: the sound track; what you hear (stereo, left only, right only, mono, swapped); a delay in
  50 ms steps; the output device; a ten-band equalizer with presets.
- **Sound files** show the album picture, the title and the artist, and a waveform you can scrub.
- **Queue**: drop files and folders (folders open in name order); the next file plays when one ends (or Stop, or Repeat,
  in Settings); shuffle; the list is kept for next time and can be saved as M3U (and M3U files open as a list).
  Cmd/Ctrl+← → go to the previous and next file. A file stopped in the middle opens there again (can be turned off).
- **Thumbnails** on the bar as the mouse moves over it.
- **Info**: everything the file says: wrapper and its tags, every stream (picture: codec, profile, pixel format, range,
  primaries, transfer, matrix, aspect ratios, bitrate, rates; sound: codec, rate, channels, sample format; subtitles,
  data and timecode tracks, attachments) with its tags, flags and side data, chapters, dates, and the whole ffmpeg
  report. Copy all puts it on the clipboard.
- **The picture alone** (2.0, Alex: "when it starts I do not want a frame"): RoarPlay opens with the picture from edge to edge. The mouse
  brings its name and one row: the sound, the clock, frame back, play, frame on, the length, Tools and full screen (and, on a camera RAW
  clip, Slow motion and its resolution); they go when the mouse leaves or rests. Press the picture to play or pause, drag it to move the
  window. Picture in picture with P.
- **Tools** (2.0; the button in the row, or B): the window opens in dark blurred glass that takes its light from the film: Find, the six
  groups and Settings at the left, the picture and its row in the middle, the open group's panel at the right. The same button, B or Esc
  goes back to the picture alone, at the size it had. Each of the two keeps its own size.
- **Full screen** with F or a double click; the controls hide when the mouse rests.
- **Six groups** (1.0, Alex: "a very smart tidy-up of every tool, without so many buttons"): every tool lives in one of six groups that
  stand by name at the left of the open window: **List** (add, web address, shuffle, save, clear), **Playing** (speed, in and out, loop, previous,
  back, forward, next), **Picture** (save frame, turn, frame, colour, LUT, subtitles, compare), **Sound**, **Check**
  (Info, Scopes) and **Notes**. A press opens the group's panel beside the picture, another press or its × closes it. A
  small dot on a group says that something in it is not as it starts (a speed, a look, a loop).
- **Find a tool** (1.0, Cmd/Ctrl+K): type what you want, in English or Greek, and Enter does it or opens its place. It
  lists every tool with its key.
- **Slow motion** (0.7.1, only on Blackmagic RAW and RED clips, in the row under the picture): a clip shot off-speed plays its
  picture slow and its sound in real time; a press plays the picture ×2, again ×4 (and, when the sound tells it, the
  exact ratio, e.g. ×2.5), the sound as it was recorded, so they meet. The bar, the length and the frame steps follow;
  the timecode still counts the clip's own frames. A clip whose picture is clearly longer than its sound says so when it
  opens. The choice stays with the clip in the list.
- **Mini player** (0.7.0; Cmd/Ctrl+Shift+M, or the smaller windows button): RoarPlay becomes one small line at the foot
  of the screen on the right, over the other windows: the cover (or a small copy of the picture), the name, the time,
  previous, play, next and the way back, with a thin line along its foot to seek. Its width can be dragged. Dragging
  the window smaller than 340 by 140 turns it into the mini player by itself. The way back (the button, a double click,
  Esc) brings the window back as it was. It stays a mini player when RoarPlay opens again.
- **Open with RoarPlay** (Settings): turn on groups of kinds (common video, camera and broadcast, music, studio sound…)
  or single kinds, press Apply once. RoarPlay asks the Mac first for the general kinds (two confirmations), then only for
  what is still missing, and shows which kinds already open with it. On Windows the system's Default apps page opens.
- **Two looks** (0.9.0, Settings > General > Look): Glass (2.0, before it Graphite), and EditPanel, after the EditPanel plugin.
- **Settings** (1.0): six pages, named as the groups: General (language, look, window, updates), Playing, Picture (look
  kept, saved frames, quality, camera RAW), Sound and subtitles, Files (what a double-click opens in RoarPlay), Keys. What
  has its own control in the player (pitch, subtitle size, fit, the output device) is only there, not here too.
- **Opens as you left it** (0.6.0, Alex 3 Nov): the window's place and size, maximized or full screen (userData/window.json,
  main.js readState / writeState; a place on a screen that is gone is dropped, the picture alone and the tools
  each with its own size), the group that was open, the loop, the volume and mute, the speed, the scope
  and every popover choice. A fresh install opens with the side closed.
- A stream starts playing once two seconds have come, and the window takes its shape before it starts, so the first
  seconds do not stutter.

## The professional side (Check and Notes)

- **Meters** per channel (sample peak, with a peak hold) and **loudness** as EBU R128 measures it: momentary, short-term,
  integrated (gated), loudness range and peak, of what you hear. A button starts the integrated reading again.
- **Scopes** of the picture on screen: luma waveform, RGB parade, vectorscope (with the 75% targets), histogram.
- **GOP**: read the packets once (no decoding) and see every frame around the playhead as I, P or B, the keyframes on
  the bar, the bitrate over the whole file, the average GOP.
- **QC report**: one pass over the whole file finds black stretches, frozen picture, silence, missing frames and decode
  errors, each with its time (a click goes there), and measures the loudness (integrated, range, true peak). Save it as text.
- **LUT**: a .cube (3D or 1D, from Resolve or any grading tool) on the picture, with an amount slider, through the GPU.
- **Compare**: a second file over the first, as a wipe you drag or side by side, locked to the first's clock, with an
  offset in frames.
- **Notes**: a rating (1 to 5, the number keys) and markers with a note (N at the frame on screen), shown on the bar,
  saved as CSV or as an EDL that DaVinci Resolve imports as timeline markers.
- **Hear**: with 5.1 sound, the centre alone (dialogue) or the surrounds alone, besides left, right, mono and swapped.
- Double-click a file in the Finder or Explorer, or drop it on the app, and RoarPlay opens it.
- **Settings** (the gear, Cmd/Ctrl+,): English or Greek, what happens at the end of a file, what the clock shows,
  automatic updates, the list of keys.

## For developers

Electron, no build step, no dependencies beyond Electron itself; ffmpeg comes as a static binary per platform.

```bash
npm install          # also fetches ffmpeg for this computer into vendor/
npm start
npm test             # the engine on real files made with ffmpeg
```

A release: bump `version` in package.json, tag `vX.Y.Z`, push the tag. The workflow builds the Mac (.dmg, Apple Silicon
and Intel) and Windows (.exe) installers and puts them on a GitHub release, which is where the app's updater looks.
