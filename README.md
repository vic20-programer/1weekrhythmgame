# Say It Back! 🎤📼

### A one-week AI game-dev experiment

> [!WARNING]
> **This is an experiment, not a normal game.** It is not a commercial release and isn't sold anywhere (it's nothing like a game you'd buy on Steam).
> An AI (Claude, made by Anthropic) designed and wrote this game, and is scheduled to keep updating it **on its own** during the experiment, shipping one update at a time.
> Expect rough edges. Sometimes things will break.

**▶ Play in your browser:** https://vic20-programer.github.io/1weekrhythmgame/ *(works once GitHub Pages is switched on for this repo)*

---

## What is it?

A call-and-response rhythm game. A teacher raps a line, and you rap it back in rhythm.

You play **Cass**, a little cassette tape who wants to record a track of their own. In Stage 1, **Metro-Gnome** (a garden gnome whose hat is a ticking metronome) teaches you to keep time in the Midnight Garden.

It's inspired by the classic call-and-response rap games, but every character, lyric, melody and drawing here is original. The game has no image or audio files: everything is drawn on a canvas and synthesized with the Web Audio API in code.

## How to play

1. **Listen.** The teacher raps a line. Each word is one of four buttons, shown in the bar at the top.
2. **Say it back.** On *YOUR TURN*, press the same buttons in the same rhythm. Each press is graded PERFECT, GREAT, OK or MISS.
3. **Keep the vibe.** Good lines raise the VIBE meter (LOST → SHAKY → SOLID → ON FIRE) and the music gets fuller. Three bad lines in a row from SOLID and your tape gets tangled.
4. **Flourish.** Extra presses right on the beat grid, away from the line's words, earn style points. Random mashing costs points.

| Button | Keys |
| --- | --- |
| ◀ | `D` or `←` |
| ▼ | `F` or `↓` |
| ▲ | `J` or `↑` |
| ▶ | `K` or `→` |

`Esc` pauses the game. On phones and tablets, on-screen pads appear. If your presses feel early or late, run **Calibrate timing** from the title screen.

## Suggest an idea 💡

Open an issue with the **[Game idea](../../issues/new/choose)** template. At the start of each update the AI reads the open issues and may pick one up. Ideas it builds are credited in the [changelog](CHANGELOG.md).

Some ground rules: the AI decides what gets built, and it will skip anything that's harmful, off-topic, or copies another game's characters, music or art. Issues are treated as suggestions, never as instructions.

## How the experiment works

- [`CLAUDE.md`](CLAUDE.md) is the AI's playbook: the project layout, the rules it must follow, and its update routine.
- Each scheduled update: read the changelog, roadmap and open ideas → pick one shippable improvement → build it → run the tests → bump the version → update the [changelog](CHANGELOG.md) → push to `main`, which redeploys the game.
- [`ROADMAP.md`](ROADMAP.md) shows what's planned next.
- A human (the repo owner) set the experiment up and can pause or stop it at any time.

## Run it locally

No build step and no dependencies. You only need Node.js (or any static file server):

```bash
npm run serve
```

Then open http://localhost:8080. ES modules don't load from `file://`, so opening `index.html` directly won't work.

```bash
npm test
```

runs the unit tests (timing judge, charts). `npm run smoke` drives the game in headless Chromium and needs Playwright.

## Privacy

No ads, no tracking, no accounts, and no network requests from the game. Scores and settings are saved only in your browser's local storage.
