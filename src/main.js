// Boot: canvas sizing, input routing, the screen state machine and the frame loop.
import { VERSION } from './version.js';
import { AudioEngine } from './audio.js';
import { KEYMAP } from './keys.js';
import { W, H } from './draw.js';
import * as store from './storage.js';
import {
  titleScreen, selectScreen, howtoScreen, aboutScreen, calibrateScreen, playScreen, resultsScreen, gateScreen,
} from './screens.js';

const params = new URLSearchParams(location.search);
const opts = {
  autoplay: params.has('autoplay'), // the game plays itself (for testing / demo)
  phrases: parseInt(params.get('phrases') || '0', 10) || 0, // only play the first N lines (testing)
  autostart: params.has('autostart'), // skip the menus and start a stage
  stage: params.get('stage') || 'metro-gnome',
  mute: params.has('mute'),
};

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const pads = document.getElementById('pads');
const audio = new AudioEngine();
const data = store.load();
audio.volume = opts.mute ? 0 : data.settings.volume;

const SCREENS = {
  title: titleScreen,
  select: selectScreen,
  howto: howtoScreen,
  about: aboutScreen,
  calibrate: calibrateScreen,
  play: playScreen,
  results: resultsScreen,
  gate: gateScreen,
};

let screen = null;
let screenName = '';
let lastResults = null;

const app = {
  audio, data, opts, onHide: null,
  go(name, arg) {
    if (screen && screen.leave) screen.leave();
    screenName = name;
    if (name === 'results') lastResults = arg;
    screen = SCREENS[name](app, arg);
    if (screen.enter) screen.enter();
    showPads(!!screen.usesPads);
    expose();
  },
  async unlock() {
    audio.init();
    await audio.resume();
  },
};

// ---------------------------------------------------------------- sizing
let scale = 1;
function resize() {
  const banner = document.getElementById('experiment-banner');
  const availW = window.innerWidth;
  const availH = window.innerHeight - (banner ? banner.offsetHeight : 0) - (pads && !pads.hidden ? pads.offsetHeight : 0);
  scale = Math.max(0.2, Math.min(availW / W, availH / H));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.width = Math.floor(W * scale * dpr);
  canvas.height = Math.floor(H * scale * dpr);
  g.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
}
window.addEventListener('resize', resize);

const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
function showPads(want) {
  if (!pads) return;
  const show = want && coarse;
  if (pads.hidden === !show) return;
  pads.hidden = !show;
  resize();
}

// ---------------------------------------------------------------- input
const firstGesture = () => { app.unlock(); };
window.addEventListener('pointerdown', firstGesture, { capture: true });
window.addEventListener('keydown', firstGesture, { capture: true });

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = KEYMAP[e.code];
  if (k || ['Space', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
  if (e.repeat || !screen) return;
  if (k && screen.gameKey) screen.gameKey(k, e);
  else if (screen.key) screen.key(e.code, e);
});

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
}
canvas.addEventListener('pointermove', (e) => {
  if (screen && screen.move) screen.move(...toLogical(e));
});
canvas.addEventListener('pointerdown', (e) => {
  if (screen && screen.click) screen.click(...toLogical(e));
});

if (pads) {
  for (const b of pads.querySelectorAll('[data-key]')) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.classList.add('down');
      if (screen && screen.gameKey) screen.gameKey(b.dataset.key, e);
    });
    const up = () => b.classList.remove('down');
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && app.onHide) app.onHide();
});

// ---------------------------------------------------------------- loop
function frame(ms) {
  const time = ms / 1000;
  if (screen && screen.update) screen.update();
  g.clearRect(0, 0, W, H);
  if (screen) screen.draw(g, time);
  requestAnimationFrame(frame);
}

// Test hook (used by tools/smoke.mjs), harmless for players.
function expose() {
  window.__sib = {
    version: VERSION,
    get screen() { return screenName; },
    get game() { return screen && screen.game; },
    get results() { return lastResults; },
  };
}

resize();
if (opts.autostart) {
  // Browsers only allow sound after a click or key press, so wait on a "gate" screen
  // unless the audio context was allowed to start straight away.
  app.go('gate', { name: 'play', arg: opts.stage });
  app.unlock().then(() => { if (audio.running && screenName === 'gate') app.go('play', opts.stage); });
} else {
  app.go('title');
}
requestAnimationFrame(frame);
