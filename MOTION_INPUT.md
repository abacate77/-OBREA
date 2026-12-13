# Motion and interaction systems (OBREA 0.2.5)

These systems share the authorized session, workflow, evidence index and comparison/refinement procedures. They do not monitor global input or access private messages, credentials or unrelated windows.

## Motion Engine

Run `node obunga.mjs motion-video track ID VIDEO.mp4 CONFIG.json` on a local authorized MP4 in the session. Example config: {"fps":20,"seconds":3,"rgb":[0,240,60],"tolerance":60,"roi":[0,180,640,180]}. The video is resampled to a padded 640x640 canvas, bounded to 5 seconds and 30 fps. ROI coordinates refer to that canvas. The engine uses FFmpeg and PNG parsing to track the color centroid in the selected region; it reports position, bounding box, speed, duration, missing frames and coverage. Matching objects can merge; source timing and coordinates are resampled. This is not general-purpose object tracking or exact easing recovery. For complex animations obtain multiple authorized tracked points, compare time series with advanced motion, and validate the reconstructed animation across matching states.

## Gesture Engine

Run `node obunga.mjs gesture-selftest ID` in a fresh session. The controlled mobile Chromium fixture exercises tap, hold, swipe, pinch-out, pinch-in and rotate. It records observed touch events and replays their coordinates and timing inside the owned fixture; the output includes reference/replay traces, recorded sequence and screenshots. No native APK gesture replay or physical touch recording is implemented here. Do not replay input to unrelated applications, password fields or system dialogs. Native Android requires separate authorized target testing.

## Input Engine

Run `node obunga.mjs key-selftest ID` in a fresh session. The controlled WinForms fixture receives scoped key-down and key-up messages, records its own event timestamps, and replays the recorded sequence to the same owned process. Arrow keys, repeated key-down, space and F2 are tested. The fixture checks event order and its internal state. This is not a general keyboard recorder, global hook, shortcut/chord implementation or universal Windows input provider.

## Combined test and integration

Run `node obunga.mjs motion-input-selftest` for the three local fixture tests; reports are indexed in memory. The agent uses the motion and input results in observe/motion/crosscheck/refine stages when relevant. Compare timing and state transitions in addition to visual screenshots; record unsupported gestures, incomplete tracking and timing differences. Use resource profiles and dependency consent for missing tools. Do not claim fidelity beyond the observed evidence.

Earlier local tests: moving marker over 21 frames, 200.02 of 200 expected analysis pixels, 1000 ms duration; 24 mobile Chromium touch events, including two-finger cases, maximum observed timing delta 28.9 ms; 11 Windows fixture keyboard events, maximum observed timing delta 12 ms. These timings depend on local scheduling. The original tests exposed timing and CSV parsing flaws which were corrected before the later successful run.

Installed v0.2.5 regression: all three motion/input checks passed; 24 touch events with 14.6 ms maximum delta and 11 keyboard events with 18 ms maximum delta. The dependency consent suite also passed 11/11; no downloads were performed.
