// Every screen is a small object: { enter?, leave?, update?, draw, key?, gameKey?, move?, click? }.
import { VERSION, REPO_URL } from './version.js';
import {
  W, H, DISPLAY, INK, rr, text, wrap, keyIcon, bubble, pulse, star, FONT,
} from './draw.js';
import { drawGarden } from './scene.js';
import { drawCass, drawGnome } from './characters.js';
import { drawPlay } from './hud.js';
import { Menu } from './ui.js';
import { Game } from './game.js';
import { STAGE_SLOTS, getSong } from './songs/index.js';
import { KEYS, KEY_INFO } from './keys.js';
import * as store from './storage.js';

const TITLE_BPM = 96;
const idleCass = (time) => ({ beat: time * TITLE_BPM / 60, time, singAge: 9, hitAge: 9, missAge: 9, tier: 2, look: -0.6, micUp: false });

function backdrop(g, time, tier = 2) {
  const beat = time * TITLE_BPM / 60;
  drawGarden(g, { time, beat, tier });
  return beat;
}

function panel(g, x, y, w, h) {
  g.save();
  g.fillStyle = 'rgba(18,10,40,0.88)';
  g.strokeStyle = '#ffd23f';
  g.lineWidth = 4;
  rr(g, x, y, w, h, 24);
  g.fill();
  g.stroke();
  g.restore();
}

function heading(g, str, y = 70) {
  text(g, str, W / 2, y, { size: 52, font: DISPLAY, weight: '900', color: '#ffd23f', stroke: INK, strokeW: 12 });
}

function paragraph(g, str, x, y, maxW, { size = 22, color = '#f4ecff', lh = 1.35, weight = 'normal' } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${FONT}`;
  const lines = wrap(g, str, maxW);
  g.restore();
  lines.forEach((l, i) => text(g, l, x, y + i * size * lh, { size, color, align: 'left', weight }));
  return y + lines.length * size * lh;
}

/** Diagonal corner ribbon so nobody mistakes this for a finished product. */
export function experimentRibbon(g) {
  g.save();
  g.translate(W - 120, 92);
  g.rotate(Math.PI / 4);
  g.fillStyle = '#ff4d6d';
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.fillRect(-200, -22, 400, 44);
  g.strokeRect(-200, -22, 400, 44);
  text(g, '⚗ AI EXPERIMENT', 0, 1, { size: 22, font: DISPLAY, weight: '900', color: '#fff6d8' });
  g.restore();
}

// ---------------------------------------------------------------- title
export function titleScreen(app) {
  const menu = new Menu([
    { label: 'PLAY', action: () => app.go('select') },
    { label: 'HOW TO PLAY', action: () => app.go('howto') },
    { label: 'CALIBRATE TIMING', action: () => app.go('calibrate') },
    { label: 'ABOUT THIS EXPERIMENT', action: () => app.go('about') },
  ], { x: W / 2 - 210, y: 360, w: 420, h: 54, gap: 12, onMove: () => app.audio.blip() });

  return {
    draw(g, time) {
      const beat = backdrop(g, time);
      drawGnome(g, 175, 620, { beat, time, speaking: 0, tier: 2, scale: 0.85 });
      drawCass(g, 1090, 600, { ...idleCass(time), scale: 0.85 });

      // Title with bouncing letters
      const title = 'SAY IT BACK!';
      g.save();
      g.font = `900 104px ${DISPLAY}`;
      const total = g.measureText(title).width;
      let x = W / 2 - total / 2;
      const colors = KEYS.map((k) => KEY_INFO[k].color);
      [...title].forEach((ch, i) => {
        const cw = g.measureText(ch).width;
        const bounce = pulse(beat - i * 0.06, 6) * 14;
        text(g, ch, x + cw / 2, 150 - bounce, {
          size: 104, font: DISPLAY, weight: '900', color: ch === ' ' ? '#fff' : colors[i % 4], stroke: INK, strokeW: 16,
        });
        x += cw;
      });
      g.restore();
      text(g, 'a call-and-response rhythm game', W / 2, 232, { size: 28, color: '#fff6d8', stroke: INK, strokeW: 7 });
      text(g, 'An experiment: an AI designs, builds and updates this game on its own. Not a commercial release.', W / 2, 282, {
        size: 19, color: '#ffd23f', stroke: INK, strokeW: 6, maxWidth: 820,
      });
      menu.draw(g, time);
      text(g, `v${VERSION}  ·  made by Claude (an AI)  ·  ideas welcome on GitHub`, W / 2, H - 24, {
        size: 17, color: '#cbbbe6', stroke: INK, strokeW: 5, weight: 'normal',
      });
      experimentRibbon(g);
      if (!app.audio.running) {
        const a = 0.6 + 0.4 * Math.sin(time * 4);
        text(g, 'press any key or click to turn the sound on', W / 2, 330, { size: 18, color: '#fff', alpha: a, stroke: INK, strokeW: 5 });
      }
    },
    key: (code) => menu.key(code),
    move: (x, y) => menu.pointer(x, y),
    click: (x, y) => menu.click(x, y),
  };
}

// ---------------------------------------------------------------- stage select
export function selectScreen(app) {
  let sel = 0;
  let shake = -9;
  const cw = 214, ch = 330, gap = 22;
  const x0 = (W - (cw * 5 + gap * 4)) / 2;
  const y0 = 170;
  const rect = (i) => ({ x: x0 + i * (cw + gap), y: y0, w: cw, h: ch });
  const choose = (i) => {
    const slot = STAGE_SLOTS[i];
    if (slot.locked) { shake = performance.now() / 1000; app.audio.blip(false); return; }
    app.go('play', slot.song.id);
  };
  return {
    draw(g, time) {
      backdrop(g, time, 1);
      heading(g, 'CHOOSE A STAGE');
      STAGE_SLOTS.forEach((slot, i) => {
        const r = rect(i);
        const on = i === sel;
        const sh = on && time - shake < 0.35 ? Math.sin(time * 70) * 8 : 0;
        g.save();
        g.translate(sh, on ? -10 : 0);
        g.fillStyle = slot.locked ? 'rgba(26,18,44,0.9)' : on ? '#fff2c9' : 'rgba(255,242,201,0.85)';
        g.strokeStyle = on ? '#ffd23f' : INK;
        g.lineWidth = on ? 7 : 4;
        if (on) { g.shadowColor = '#ffd23f'; g.shadowBlur = 24; }
        rr(g, r.x, r.y, r.w, r.h, 20);
        g.fill();
        g.shadowBlur = 0;
        g.stroke();
        const cx = r.x + r.w / 2;
        if (slot.locked) {
          text(g, slot.teaser.toUpperCase(), cx, r.y + 40, { size: 22, font: DISPLAY, weight: '900', color: '#7d6f96' });
          text(g, '?', cx, r.y + 140, { size: 110, font: DISPLAY, weight: '900', color: '#3a2c55' });
          g.save();
          g.font = `italic 18px ${FONT}`;
          wrap(g, `"${slot.hint}"`, r.w - 30).forEach((l, k) => text(g, l, cx, r.y + 232 + k * 24, { size: 18, weight: 'italic', color: '#a597c4' }));
          g.restore();
          text(g, 'coming in a', cx, r.y + 292, { size: 15, color: '#7d6f96', weight: 'normal' });
          text(g, 'future update', cx, r.y + 311, { size: 15, color: '#7d6f96', weight: 'normal' });
        } else {
          const song = slot.song;
          text(g, `STAGE ${song.stage}`, cx, r.y + 34, { size: 22, font: DISPLAY, weight: '900', color: '#ff5fa2' });
          g.save();
          g.beginPath();
          rr(g, r.x + 12, r.y + 54, r.w - 24, 150, 14);
          g.clip();
          drawGarden(g, { time, beat: time * song.bpm / 60, tier: 2 });
          drawGnome(g, cx, r.y + 250, { beat: time * song.bpm / 60, time, speaking: 0, scale: 0.55 });
          g.restore();
          text(g, song.title, cx, r.y + 228, { size: 22, font: DISPLAY, weight: '900', color: INK, maxWidth: r.w - 20 });
          text(g, `with ${song.teacher}`, cx, r.y + 256, { size: 17, color: '#5a3a6e' });
          const best = app.data.best[song.id];
          text(g, best ? `BEST ${best.grade} · ${best.score.toLocaleString('en-US')}` : 'not cleared yet', cx, r.y + 300, {
            size: 17, color: best ? '#14823a' : '#8a7aa8', weight: 'bold',
          });
        }
        g.restore();
      });
      text(g, '← → choose   ·   Enter play   ·   Esc back', W / 2, 560, { size: 20, color: '#fff6d8', stroke: INK, strokeW: 6 });
      text(g, 'More stages are planned for future updates of this experiment. Suggest one on GitHub!', W / 2, 600, {
        size: 18, color: '#ffd23f', stroke: INK, strokeW: 5, weight: 'normal',
      });
      experimentRibbon(g);
    },
    key(code) {
      if (code === 'ArrowLeft' || code === 'ArrowUp') { sel = (sel + 4) % 5; app.audio.blip(); }
      else if (code === 'ArrowRight' || code === 'ArrowDown') { sel = (sel + 1) % 5; app.audio.blip(); }
      else if (code === 'Enter' || code === 'Space') choose(sel);
      else if (code === 'Escape' || code === 'Backspace') app.go('title');
    },
    move(x, y) {
      for (let i = 0; i < 5; i++) {
        const r = rect(i);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) sel = i;
      }
    },
    click(x, y) {
      for (let i = 0; i < 5; i++) {
        const r = rect(i);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { sel = i; choose(i); }
      }
    },
  };
}

// ---------------------------------------------------------------- how to play
export function howtoScreen(app) {
  const menu = new Menu([{ label: 'GOT IT', action: () => app.go('title') }], { x: W / 2 - 120, y: 630, w: 240, h: 54 });
  const steps = [
    ['LISTEN', 'The teacher raps a line. Every word is one of four buttons, shown in the bar at the top.'],
    ['SAY IT BACK', 'On YOUR TURN, press the same buttons in the same rhythm. Timing is graded PERFECT, GREAT, OK or MISS.'],
    ['KEEP THE VIBE', 'Good lines raise the VIBE meter: LOST, SHAKY, SOLID, ON FIRE. Three bad lines in a row from SOLID and your tape gets tangled!'],
    ['FLOURISH', 'Extra presses right on the beat grid, away from the line\'s words, earn style points. Random mashing costs points.'],
  ];
  return {
    draw(g, time) {
      backdrop(g, time, 1);
      heading(g, 'HOW TO PLAY', 64);
      panel(g, 90, 110, W - 180, 500);
      steps.forEach(([t, body], i) => {
        const y = 142 + i * 98;
        text(g, `${i + 1}`, 140, y + 16, { size: 40, font: DISPLAY, weight: '900', color: '#ff5fa2' });
        text(g, t, 180, y, { size: 26, font: DISPLAY, weight: '900', color: '#ffd23f', align: 'left' });
        paragraph(g, body, 180, y + 32, 900, { size: 20 });
      });
      // controls
      const cy = 552;
      text(g, 'CONTROLS', 140, cy, { size: 22, font: DISPLAY, weight: '900', color: '#5dff8f', align: 'left' });
      KEYS.forEach((k, i) => {
        const x = 330 + i * 170;
        keyIcon(g, x, cy, 22, k);
        text(g, KEY_INFO[k].hint, x + 34, cy, { size: 20, align: 'left', color: '#fff6d8' });
      });
      text(g, 'Esc pauses · on phones and tablets, use the on-screen pads · presses feel off? try CALIBRATE TIMING', W / 2, 594, {
        size: 17, color: '#cbbbe6', weight: 'normal',
      });
      menu.draw(g, time);
    },
    key(code) {
      if (code === 'Escape' || code === 'Backspace') app.go('title');
      else menu.key(code);
    },
    move: (x, y) => menu.pointer(x, y),
    click: (x, y) => menu.click(x, y),
  };
}

// ---------------------------------------------------------------- about
export function aboutScreen(app) {
  const menu = new Menu([
    { label: 'OPEN GITHUB PAGE', action: () => window.open(REPO_URL, '_blank', 'noopener') },
    { label: 'BACK', action: () => app.go('title') },
  ], { x: W / 2 - 330, y: 620, w: 320, h: 54, gap: 20, horizontal: true });
  const points = [
    'This is an EXPERIMENT, not a normal game release. It is not a commercial product and is not sold anywhere.',
    'An AI (Claude, made by Anthropic) designed and wrote this game, and is scheduled to keep updating it on its own during the experiment. Expect rough edges, and sometimes things will break.',
    'Every update is published on GitHub with a changelog, so you can see exactly what the AI changed and when.',
    'Have an idea? Open an issue on the GitHub page. The AI reads suggestions and may pick some up. It decides what to build and will skip anything harmful or that copies someone else\'s game.',
    'It is inspired by the classic call-and-response rap games. All characters, music, lyrics and art here are original, and everything is drawn and synthesized in code.',
    'No ads, no tracking, no accounts. Your scores and settings stay in your own browser.',
  ];
  return {
    draw(g, time) {
      backdrop(g, time, 2);
      heading(g, 'ABOUT THIS EXPERIMENT', 64);
      panel(g, 90, 110, W - 180, 486);
      let y = 150;
      points.forEach((p) => {
        g.fillStyle = '#ff5fa2';
        star(g, 130, y + 2, 10, 4, 0.45);
        g.fill();
        y = paragraph(g, p, 155, y, 1000, { size: 21 }) + 14;
      });
      text(g, REPO_URL.replace('https://', ''), W / 2, y + 6, { size: 18, color: '#38d6ff' });
      menu.draw(g, time);
      experimentRibbon(g);
    },
    key(code) {
      if (code === 'Escape' || code === 'Backspace') app.go('title');
      else menu.key(code);
    },
    move: (x, y) => menu.pointer(x, y),
    click: (x, y) => menu.click(x, y),
  };
}

// ---------------------------------------------------------------- calibration
export function calibrateScreen(app) {
  const BPM = 100;
  const spb = 60 / BPM;
  const BEATS = 20;
  let t0 = 0;
  let taps = [];
  let measured = null;
  let lastTap = -9;
  const settings = app.data.settings;
  const setOffset = (ms) => {
    settings.inputOffsetMs = Math.max(-250, Math.min(350, Math.round(ms)));
    store.save(app.data);
  };
  const start = () => {
    const a = app.audio;
    if (!a.ready) return;
    a.beginSession();
    t0 = a.ctx.currentTime + 0.6;
    for (let i = 0; i < BEATS; i++) a.woodblock(t0 + i * spb, i % 4 === 0, 1, 'sfx');
    taps = [];
    measured = null;
  };
  const menu = new Menu([
    { label: 'RESTART', action: () => start() },
    { label: '−5 ms', action: () => setOffset(settings.inputOffsetMs - 5) },
    { label: '+5 ms', action: () => setOffset(settings.inputOffsetMs + 5) },
    { label: 'RESET', action: () => setOffset(0) },
    { label: 'DONE', action: () => app.go('title') },
  ], { x: 120, y: 620, w: 196, h: 54, gap: 14, horizontal: true, size: 22 });

  const tap = (perfMs) => {
    const a = app.audio;
    if (!a.ready || !t0) return;
    const t = a.nowAt(perfMs);
    const b = (t - t0) / spb;
    lastTap = performance.now() / 1000;
    const n = Math.round(b);
    if (n < 4 || n >= BEATS) return; // the first bar is just for listening
    const off = (t - (t0 + n * spb)) * 1000;
    if (Math.abs(off) > 250) return;
    taps.push(off);
    if (taps.length >= 8) {
      const sorted = [...taps].sort((x, y) => x - y);
      measured = sorted[Math.floor(sorted.length / 2)];
      setOffset(measured);
    }
  };

  return {
    enter() { start(); },
    leave() { app.audio.endSession(); },
    draw(g, time) {
      backdrop(g, time, 2);
      heading(g, 'CALIBRATE TIMING', 64);
      panel(g, 90, 110, W - 180, 480);
      paragraph(g, 'Listen to the clicks. After the first four, tap SPACE (or any arrow / D F J K) exactly on each click. After 8 taps your offset is measured and saved. You can also nudge it by hand.', 130, 150, W - 260, { size: 21 });
      const a = app.audio;
      if (a.ready && t0) {
        const b = (a.nowAt() - t0) / spb;
        const p = b >= 0 && b < BEATS ? pulse(b, 7) : 0;
        g.save();
        g.fillStyle = b < 4 ? '#38d6ff' : '#ffd23f';
        g.globalAlpha = 0.3 + p * 0.7;
        g.beginPath();
        g.arc(W / 2, 340, 50 + p * 20, 0, Math.PI * 2);
        g.fill();
        g.restore();
        const label = b < 0 ? 'get ready' : b < 4 ? `listen ${Math.floor(b) + 1}` : b < BEATS ? 'TAP!' : (measured === null ? 'press RESTART to try again' : 'done!');
        text(g, label, W / 2, 340, { size: 28, font: DISPLAY, weight: '900', color: INK });
        const ta = performance.now() / 1000 - lastTap;
        if (ta < 0.2) {
          g.strokeStyle = '#fff';
          g.lineWidth = 5;
          g.globalAlpha = 1 - ta / 0.2;
          g.beginPath();
          g.arc(W / 2, 340, 90 + ta * 100, 0, Math.PI * 2);
          g.stroke();
          g.globalAlpha = 1;
        }
      } else {
        text(g, 'press any key to start the clicks', W / 2, 340, { size: 24, color: '#fff' });
      }
      text(g, `taps: ${taps.length}/8`, W / 2, 450, { size: 22, color: '#cbbbe6' });
      const off = settings.inputOffsetMs;
      text(g, `input offset: ${off > 0 ? '+' : ''}${off} ms`, W / 2, 500, { size: 34, font: DISPLAY, weight: '900', color: '#5dff8f' });
      text(g, off > 0 ? '(you tend to press late; the game will compensate)' : off < 0 ? '(you tend to press early; the game will compensate)' : '', W / 2, 545, { size: 18, color: '#cbbbe6', weight: 'normal' });
      menu.draw(g, time);
    },
    key(code, e) {
      if (code === 'Escape' || code === 'Backspace') { app.go('title'); return; }
      if (code === 'Space') { tap(e.timeStamp); return; }
      if (code === 'Enter') { menu.activate(); return; }
      if (code === 'Tab') menu.move(1);
    },
    gameKey(k, e) {
      if (!t0) start();
      tap(e.timeStamp);
    },
    move: (x, y) => menu.pointer(x, y),
    click: (x, y) => menu.click(x, y),
    usesPads: true,
  };
}

// ---------------------------------------------------------------- play
export function playScreen(app, songId) {
  const song = getSong(songId);
  const game = new Game({
    audio: app.audio, song, settings: app.data.settings,
    autoplay: app.opts.autoplay, maxPhrases: app.opts.phrases,
  });
  let menu = null;
  const openPause = () => {
    game.pause();
    menu = new Menu([
      { label: 'RESUME', action: () => { menu = null; game.resume(); } },
      { label: 'RESTART', action: () => app.go('play', song.id) },
      { label: 'QUIT', action: () => app.go('select') },
    ], { x: W / 2 - 160, y: 300, w: 320, h: 58, gap: 14 });
  };
  return {
    usesPads: true,
    game,
    enter() {
      game.start();
      app.onHide = () => { if (!game.paused && !game.failed) openPause(); };
    },
    leave() {
      app.onHide = null;
      game.destroy();
    },
    update() {
      game.update();
      if (game.finished) {
        const res = game.results();
        res.newBest = store.recordResult(app.data, res);
        app.go('results', res);
      }
    },
    draw(g, time) {
      drawPlay(g, game, time);
      if (game.paused && menu) {
        g.fillStyle = 'rgba(10,6,24,0.7)';
        g.fillRect(0, 0, W, H);
        text(g, 'PAUSED', W / 2, 230, { size: 64, font: DISPLAY, weight: '900', color: '#ffd23f', stroke: INK, strokeW: 12 });
        menu.draw(g, time);
      }
    },
    key(code) {
      if (menu) {
        if (code === 'Escape' || code === 'KeyP') menu.items[0].action();
        else menu.key(code);
        return;
      }
      if (code === 'Escape' || code === 'KeyP') openPause();
    },
    gameKey(k, e) {
      if (menu) { menu.key({ L: 'ArrowLeft', R: 'ArrowRight', U: 'ArrowUp', D: 'ArrowDown' }[k]); return; }
      game.input(k, e.timeStamp);
    },
    move: (x, y) => menu && menu.pointer(x, y),
    click(x, y) {
      if (menu) menu.click(x, y);
    },
  };
}

// ---------------------------------------------------------------- results
export function resultsScreen(app, res) {
  const song = getSong(res.songId);
  const menu = new Menu([
    { label: res.failed ? 'REWIND & RETRY' : 'PLAY AGAIN', action: () => app.go('play', song.id) },
    { label: 'STAGES', action: () => app.go('select') },
    { label: 'TITLE', action: () => app.go('title') },
  ], { x: W / 2 - 375, y: 622, w: 240, h: 54, gap: 15, horizontal: true });
  const born = performance.now() / 1000;
  const gradeColor = { S: '#ffd23f', A: '#5dff8f', B: '#38d6ff', C: '#ffa94d', D: '#ff4d6d' }[res.grade];
  const comment = res.failed ? 'The tape got tangled! Rewind and give it another go.'
    : { S: 'Flawless flow! The whole garden is dancing.', A: 'Great track! Metro-Gnome is impressed.', B: 'Solid take. A little more polish and it\'s a hit.', C: 'You got through it! Practice makes perfect.', D: 'Rough recording... but every star starts somewhere.' }[res.grade];
  return {
    draw(g, time) {
      const age = time - born;
      const beat = backdrop(g, time, res.failed ? 0 : res.grade === 'S' ? 3 : 2);
      drawGnome(g, 170, 620, { beat, time, speaking: 0, tier: 2, scale: 0.8 });
      drawCass(g, 1100, 600, { ...idleCass(time), tier: res.failed ? 0 : 2, hitAge: age % 0.62, scale: 0.8 });
      panel(g, 300, 40, W - 600, 560);
      text(g, res.failed ? 'TAPE TANGLED' : 'TRACK COMPLETE', W / 2, 92, { size: 44, font: DISPLAY, weight: '900', color: res.failed ? '#ff4d6d' : '#5dff8f', stroke: INK, strokeW: 10 });
      text(g, `Stage ${song.stage}: ${song.title}`, W / 2, 140, { size: 22, color: '#fff6d8' });
      if (!res.failed) {
        const s = Math.min(1, age / 0.4);
        g.save();
        g.translate(W / 2 - 150, 268);
        g.scale(0.5 + s * 0.5, 0.5 + s * 0.5);
        g.rotate(-0.08);
        text(g, res.grade, 0, 0, { size: 170, font: DISPLAY, weight: '900', color: gradeColor, stroke: INK, strokeW: 16 });
        g.restore();
      }
      const lx = res.failed ? W / 2 - 160 : W / 2 - 20;
      const rows = [
        ['SCORE', res.score.toLocaleString('en-US')],
        ['ACCURACY', `${Math.round(res.pct * 100)}%`],
        ['PERFECT', res.counts.perfect], ['GREAT', res.counts.great], ['OK', res.counts.ok], ['MISS', res.counts.miss],
        ['FLOURISHES', res.flourishes],
      ];
      rows.forEach(([k, v], i) => {
        const y = 190 + i * 36;
        text(g, k, lx, y, { size: 22, align: 'left', color: '#cbbbe6' });
        text(g, String(v), lx + 300, y, { size: 24, align: 'right', color: '#fff', font: DISPLAY, weight: '900' });
      });
      if (res.newBest) {
        const a = 0.6 + 0.4 * Math.sin(time * 6);
        text(g, '★ NEW BEST! ★', W / 2, 470, { size: 30, font: DISPLAY, weight: '900', color: '#ffd23f', alpha: a, stroke: INK, strokeW: 8 });
      } else if (!res.full) {
        text(g, '(short test run, not saved)', W / 2, 470, { size: 18, color: '#cbbbe6' });
      } else if (res.autoplay) {
        text(g, '(autoplay, not saved)', W / 2, 470, { size: 18, color: '#cbbbe6' });
      }
      g.save();
      g.font = `bold 22px ${FONT}`;
      const lines = wrap(g, comment, W - 700);
      g.restore();
      lines.forEach((l, i) => text(g, l, W / 2, 520 + i * 28, { size: 22, color: '#fff6d8' }));
      menu.draw(g, time);
      experimentRibbon(g);
    },
    key(code) {
      if (code === 'Escape') app.go('select');
      else menu.key(code);
    },
    move: (x, y) => menu.pointer(x, y),
    click: (x, y) => menu.click(x, y),
  };
}

// ---------------------------------------------------------------- gate (needs a gesture for audio)
export function gateScreen(app, next) {
  return {
    draw(g, time) {
      backdrop(g, time, 2);
      bubble(g, W / 2, 400, 'Click or press any key to start!', { side: 'left' });
      experimentRibbon(g);
    },
    key() { app.unlock().then(() => app.go(next.name, next.arg)); },
    gameKey() { app.unlock().then(() => app.go(next.name, next.arg)); },
    click() { app.unlock().then(() => app.go(next.name, next.arg)); },
  };
}
