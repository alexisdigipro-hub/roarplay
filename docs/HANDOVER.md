# RoarPlay · where we stopped (29 Dec 2026)

Start a new session by reading this, CLAUDE.md and README.md. Talk to Alex in Greek, friendly and concrete, no em dashes.

## 2.0.1 (released 29 Dec 2026, build-27, with 2.0.0 inside it)
- One thing against 2.0.0: the first screen, before a file is open, had 20 px of empty edge all round (body.empty caught the list's own .empty rule), so
  it looked framed. Now it fills the window. The empty tools window lost its empty box, and "Find a tool" fits in Greek.

## 2.0.0 (29 Dec 2026, released inside 2.0.1: GitHub had no free Mac for its own build)
- The new design, from Alex's two pictures: it opens with the picture alone and no frame; the mouse brings the name and one row (sound, clock, frame
  back, play, frame on, length, Tools, full screen); Tools (or B) opens the dark blurred glass with the groups at the left, the picture, the open panel at
  the right. How it is built is in CLAUDE.md, 2.0.0.
- Gone because the new start does the same: the small bezel and its "always on top", and the choice "Only the picture while it plays" (Always on top is
  still in Settings). The Graphite look became Glass; EditPanel stays and has the new arrangement too.
- Checked in Electron on Linux: every tool, both looks, windows from 300 to 1360 wide, camera RAW's buttons, full screen, mini player, moving the window
  with a real pointer, 60 refreshes a second and no dropped frame with the scopes on. **Not seen on a real Mac or Windows**: the three lights of the Mac
  that hide with the controls, moving the window by the picture, Windows' transparent buttons.
- Live with 2.0.1: the three downloads equal to the release's SHA-256, both Mac builds accepted by Apple, themadlions.com/lab/roarplay/ and
  roarstars.com/products/roarplay/ with new pictures and words. Every later version needs a new yes from Alex.
- To hear from Alex: how it feels on his Mac (the hiding lights, moving the window by the picture) with one Blackmagic, one RED and one ProRes clip.

## 1.0.0 (released 29 Dec 2026, build-25, with 0.9.0 inside it)
- The new arrangement: one light row, six groups in a rail with one panel each, Find a tool (Cmd/Ctrl+K), Settings in six pages. No tool
  and no setting was lost (the ids of 0.9.0 and 1.0.0 were compared); pitch, subtitle size, fit and the output device were in two places
  and are now only in the player.
- Checked: BRAW and R3D on GitHub's Macs, both Mac builds accepted by Apple, the three downloads equal to the release. The pages of
  themadlions.com/lab/roarplay/ and roarstars.com show 1.0. Not seen yet on Alex's own Mac or on Windows: one BRAW, one R3D, one ProRes.
- GitHub is often short of Macs: a check cancelled with "not acquired by Runner" never ran; ask again with rerun-failed-jobs.
- The work goes on in a Claude project (Alex, 29 Dec). Waiting for his decision: signing for Windows (about 10 $ a month), the owner's
  name in the licence (a lawyer), a private repository (as it is now it would stop downloads and updates), branch protection, deleting old
  branches and two hidden draft packages, drawing on the frame in Notes.

## 0.9.0 (29 Dec 2026, released inside 1.0.0)
- The EditPanel look (Settings > General > Look), after the plugin's panel.
- The side has its own button at the end of the top row (Alex: "the right panel does not close?"); a press on the lit tab still closes it.
- Much lighter. Measured in Electron on Linux without a graphics card, 0.8.0 against 0.9.0: screen refreshes while playing 21 -> 60 a
  second, film frames dropped in 6 s 43 -> 0; scrolling the list while 400 files are read 15 -> 60; ffmpegs started by one drag on
  the bar 82 -> 0 to 2; a stand-in 4K camera RAW clip played 2.5 s -> 7.9 s of 10, the app's own process 84% -> 2%.
- Found and fixed on the way: a jump to a fraction of a second before what had come could stay loading for ever; a piece of a
  heavy film was dropped when the window's store was full; the end of a film could be missed.
- Not seen on a real Mac or Windows. After a release: one BRAW, one R3D, one ProRes on Alex's Mac.

## 0.8.0 (28 Dec 2026, from the service's proposals; Alex: "fix them all")
- One row under the picture: clock, keys, then loop, speed, subtitles, turn, (Slow motion, RAW size), save frame, sound,
  window. The second row of 0.7.0 is gone. Words beside the signs only from 1400px of stage (@container stage).
- Picture and Sound are the side's **Adjust** tab (#adjust, `.box.adj`); in full screen, which shows only the stage,
  dockAdjust() puts the same two boxes on it as popovers.
- Side closed + playing + mouse resting: everything steps away and the picture takes the whole window (body.idle-ui,
  wakeUi, fitWindow waits). Side open: nothing goes.
- The clock is a place to type (askClock / readClock, key G): 518 = 5:18, +10, -1:00; the length beside it changes what
  the clock shows.
- The wordmark is white, as on the site. Not built: drawing on the frame in Notes (P6).

## Done (31 Oct to 1 Nov 2026)
- 0.1.0 to 0.3.2: the player, the pro side (scopes, loudness, QC, LUT, compare, notes), the minimal row, the bezel,
  Settings in pages, Open with RoarPlay as groups, a smooth start. Lab page at themadlions.com/lab/roarplay/.
- 0.4.0 to 0.4.5 Blackmagic RAW on the Mac: SDK 6.0 (draft release sdk-braw), colour Rec.709 / camera LUT / as shot,
  the stripes on URSA Cine / PYXIS fixed (the SDK pads the frame buffer to 4 KB pages; rows are packed).
  Proved in CI on Alex's clip A001_07061344_C106.braw (URSA Cine 17K 65, 11680x5360; draft release sdk-braw-clip).
  That clip decodes upside down while its metadata says rotation = 0: Alex is to say how it looks in Resolve.
- 0.5.0 RED R3D on the Mac: SDK 9.2.1 (draft release sdk-r3d), helper/r3d.cpp, scripts/r3d-build.sh. Proved on
  Alex's clip A037_C062_02253S_001.R3D (KOMODO 6K, 6144x3240; draft release sdk-r3d-clip), also inside the packed app.

- 0.5.2 (Alex, 2 Nov: "BRAW stutters a bit, make it play like oil"). Measured in CI on his URSA Cine 17K clip
  (braw-check.yml SPEED lines): CPU decode 8 fps at Half, 26 fps at Low; the 17K camera offers no 1/8 (asked 1/8, got
  1/4). So: the RAW button is Auto / Full / Half / Low (S.rawRes, Auto = the largest scale keeping the picture <= 1700
  tall); media.js rawBox encodes a RAW picture into <= 3840x2160 / 2560x1440 / 1920x1080; braw.cpp decodes on Metal
  (useMetal; picture read by host pointer, else copied into a CPU resource), back to the CPU when the first frame
  comes back empty, and main.js then sets ROARPLAY_BRAW_CPU for the rest of the session; toRGBA passes RGBA at the
  asked size on as it is. Settings > Playing > Blackmagic RAW is decoded by Graphics / Processor (S.brawDecode, main.js
  brawCpu). On the CI's virtual GPU Metal was faster at Half (7.6 vs 5.6 fps) and slower at Low (10 vs 19-26): the real
  Mac decides; Alex is to try both on his clips and say which plays smoother. Metal's picture = CPU's (PSNR 48.7 dB).

- 0.6.0 (Alex, 3 Nov: "the side must not show the first time; remember how I leave it"; "settings like RoarMail's"):
  a fresh install opens with the side closed; RoarPlay opens as it was left (the window's place, size, maximized, full
  screen in userData/window.json; the side and its tab, ⋯, loop, volume, speed, popover choices in the S settings; the
  setting "The side open at start" is gone, the side is simply remembered). Settings rebuilt as RoarMail's sheet: pages
  in two groups with icons and values, the sliding lit lens, big title, round close, titled cards of rows, round pills.

- 0.6.1: new icon (the Lab's one family of icons, 10 Nov 2026): build/icon.png and build/icon.svg.

## 0.7.3 (28 Dec 2026, after the full check)
- The 63 public logs of the camera checks were deleted: they held pictures of Alex's clips and parts of the SDKs. The
  workflows print none of it any more; pictures go to the draft release camera-looks. braw-look.yml is gone.
- ffmpeg 9.1 (was 6.1.1), each download fixed by its SHA-256 (scripts/fetch-ffmpeg.js). ffmpeg 9 lists a group's streams
  together (parseProbe / parseDetail put them back in order) and speaks of tags it leaves out (qc leaves that out).
- Electron 45.8.2, package-lock.json, npm ci everywhere.
- The updater checks GitHub's SHA-256 and, on a Mac, that the new app is signed by our team; desktop.yml fails if macOS
  or the updater would refuse the .dmg. Windows has no signature yet: there only the SHA-256 is checked.
- **Six tools worked again**: 0.3.2 (31 Oct) lost by mistake the part of main.js that answers QC, Read the packets, Choose
  a .cube, Compare and the CSV / EDL / QC saving; every version since had buttons that did nothing. Put back; test/
  media.test.js now fails when preload.js asks something main.js does not answer.
- Small ones: a hurt subtitle never becomes a picture on screen (parseVtt keeps only i, b, u); a saved frame's name cannot
  lead to another folder; faint and tiny words are easier to read (--dim, --muted); every field has a name for a screen
  reader; "beta" is out of the names of the release and its files (the updater reads the number, not the word).
- Compare: the second file is no longer asked to seek while it is still seeking (a heavy file stayed black).
- With the side open nothing fades while it plays. Small windows: the popovers scroll, the settings' choices go under
  their words, the gear stays in sight, Waveform is not cut.
- Waiting for Alex: Windows signing, private repository, whose name is the owner (EULA, legal page), the privacy page's
  wording (lawyer), the wordmark's colour, "beta", the design proposals P2 / P3 (one row of controls, an Adjust tab).

## 0.7.0 (3 Dec 2026)
- Alex: "gather and group everything in the interface, now they get lost; a button that makes it a tiny player for
  music, a line at the edge; or when you drag it very small". The ⋯ (More tools) is gone: under the transport row a
  toolbar of three groups with words (index.html .toolbar / .tgroup / .tb), the side's tabs moved to the top row
  (#sideTab .seg.panels; SEG_VAL shows no lens while the side is closed), popovers placed over their button
  (renderer.js placePop). Mini player: body.mini + #mini strip (renderer.js setMini, miniInfo, paintMini, drawMiniPic),
  main.js 'mini' (400 x 52, bottom right, on top, height fixed) and 'resized' -> want-mini under MINI_W x MINI_H
  (480 x 300); the normal minimum is now 360 x 220; bigBounds keeps the last size that was not small for the way back.
  Checked as rendered pages in Chromium with a stand-in api; the window part only on Alex's Mac.

## 0.7.2 (28 Dec 2026)
- The icon is the size of RoarMe's inside its square (Alex: every Roar app alike). Source: scripts/lab-icons/make.py in themadlions-projects.

## 0.7.1 (3 Dec 2026)
- Alex: "Blackmagic and RED clips are sometimes slow motion: the picture slow, the sound real time; a button only on those
  that plays the picture ×2 and leaves the sound". renderer.js setPicSpeed / picSpeeds / slowRatio / showPicSpeed and
  #picSpeed: info.braw.fps = fps0 × k (the reader's frames handed to ffmpeg at k times the rate, -r), info.video.fps and
  info.duration follow; clockText, CSV and EDL count the timecode at fps0. No change to media.js or the readers.
  Checked as a rendered page with a stand-in clip; not yet on one of Alex's slow-motion clips. Markers are kept as
  times, so they move if Slow motion is changed after they were set.

## Alex still has to
- Update to 0.6.0: close RoarPlay with the side closed (or open), open it again and see it the same; look at Settings.
- Update to 0.5.2 and play the 17K and PYXIS clips with the RAW button on Auto; if they still stutter, Settings >
  Playing > Blackmagic RAW is decoded by: try Processor, and say which is smoother (that becomes the start).
- Update to 0.5.0 (Restart to update) and check: the BRAW clips (A001, the A038 ones from PYXIS 12K) without stripes,
  and the R3D clip with picture and sound. He wants to check himself before the Lab page says BRAW and RED play.

## Next
- When Alex confirms: update the Lab page (themadlions-projects public/site/lab/roarplay/, then themadlions-site) to
  say Blackmagic RAW and RED play on a Mac.
- Next for smooth RAW: RED on the GPU (the R3D SDK's REDMetal), and a seek that keeps the reader open instead of
  starting it again.
- Offered, not asked yet: Rec.709 for R3D (RED's ImageProcessingSettings), as BRAW has.
- Not yet: BRAW and R3D on Windows (needs Blackmagic's Windows SDK; the R3D SDK already has win64), ARRIRAW, Canon RAW.
- Leftover draft releases sdk-inbox, sdk-inbox2 can be deleted.

## How a camera fix is proved
Alex sends a clip with RoarTransfer; run sdk.yml with the link and name braw-clip or r3d-clip; braw-check.yml /
r3d-check.yml decode it at every scale and put small pictures in the draft release camera-looks: look at
them before any release. Never print a picture or a clip's facts in a log: they are public. Never ship a camera fix unseen.
