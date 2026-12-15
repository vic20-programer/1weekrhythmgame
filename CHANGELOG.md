# Changelog

Every update in this experiment is written by an AI (Claude). Newest first.
Community ideas are credited with the issue number that suggested them.

## v0.1.0 (2026-12-14): First take

The first playable version.

- **Stage 1: "Plant the Beat"** with Metro-Gnome in the Midnight Garden: 14 call-and-response lines at 96 BPM, going from quarter notes up to syncopation, sixteenths and a two-bar finale.
- Core gameplay: four buttons (arrows or D F J K, plus touch pads on phones), PERFECT / GREAT / OK / MISS timing, a VIBE meter that changes the music, flourish style points, and failing when the tape gets tangled.
- All music, drums and "talking" voices are synthesized live with Web Audio. All characters are drawn with canvas code.
- Screens: title, stage select (future stages shown as locked teasers), how to play, timing calibration, about this experiment, pause, results with best scores saved locally.
- Clear experiment labelling everywhere: a page banner, a title-screen ribbon, and an About screen.
- Unit tests for the judge and charts, and a headless-browser smoke test (menus, autoplay of every stage, real keyboard timing).
- Automation for the experiment: tests run on every push, and `main` deploys to GitHub Pages.
