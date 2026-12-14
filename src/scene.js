// Stage backgrounds. Each song names a scene; new stages add a new draw function here.
import { W, H, pulse, star } from './draw.js';

// Deterministic pseudo-random so the stars don't jump around between frames.
function rand(seed) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: rand(i + 1) * W, y: rand(i + 101) * 420, r: 0.8 + rand(i + 201) * 1.8, p: rand(i + 301) * 6,
}));

const FLOWERS = [
  { x: 70, h: 150, c: '#ff5fa2', petals: 6 },
  { x: 175, h: 95, c: '#ffd23f', petals: 5 },
  { x: 520, h: 120, c: '#38d6ff', petals: 7 },
  { x: 640, h: 165, c: '#ff7bd5', petals: 6 },
  { x: 760, h: 110, c: '#5dff8f', petals: 5 },
  { x: 1150, h: 140, c: '#ffd23f', petals: 6 },
  { x: 1245, h: 100, c: '#38d6ff', petals: 5 },
];

const FIREFLIES = Array.from({ length: 14 }, (_, i) => ({ s: i * 13.7, sp: 0.15 + rand(i + 501) * 0.25 }));

/** Scenes by song `scene` name. `props` adds the foreground decorations used on the play screen. */
export const SCENES = {
  garden: (g, state, props) => {
    drawGarden(g, state);
    if (props) mushroom(g, 140, 590, 1, state.beat);
  },
};

export function drawScene(g, name, state, props = false) {
  (SCENES[name] || SCENES.garden)(g, state, props);
}

/**
 * @param {{time:number, beat:number, tier:number}} s
 */
export function drawGarden(g, { time, beat, tier = 2 }) {
  const p = pulse(beat);
  // Sky
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#120a2e');
  sky.addColorStop(0.55, '#33195e');
  sky.addColorStop(0.8, tier >= 3 ? '#7a2f7f' : '#5a2a72');
  sky.addColorStop(1, '#1b0f2c');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  // Stars
  for (const s of STARS) {
    const tw = 0.5 + 0.5 * Math.sin(time * 2 + s.p);
    g.globalAlpha = 0.35 + tw * 0.6;
    g.fillStyle = '#fff6d8';
    g.beginPath();
    g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // Moon, which pulses with the beat
  const mr = 58 + p * 4;
  g.save();
  g.shadowColor = '#ffe9a8';
  g.shadowBlur = 40 + p * 30;
  g.fillStyle = '#fff1c4';
  g.beginPath();
  g.arc(1105, 250, mr, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = 'rgba(214,190,140,0.5)';
  for (const [dx, dy, r] of [[-18, -12, 10], [14, 10, 13], [20, -20, 6]]) {
    g.beginPath();
    g.arc(1105 + dx, 250 + dy, r, 0, Math.PI * 2);
    g.fill();
  }

  // Hills
  hill(g, 470, 90, 0.004, '#241443', 0);
  hill(g, 520, 60, 0.007, '#1c1035', 2);

  // Neon flowers that bounce on the beat (and droop when the vibe is lost)
  const droop = [0.55, 0.25, 0, 0][tier];
  FLOWERS.forEach((f, i) => {
    const sway = Math.sin(time * 1.3 + i) * 6;
    const bob = (i % 2 === 0 ? p : pulse(beat + 0.5)) * 10;
    const baseY = 575;
    const topX = f.x + sway + droop * 60 * (i % 2 ? 1 : -1);
    const topY = baseY - f.h + bob + droop * 70;
    g.strokeStyle = '#2f8f5a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(f.x, baseY);
    g.quadraticCurveTo(f.x + sway * 0.3, baseY - f.h * 0.6, topX, topY);
    g.stroke();
    // leaf
    g.fillStyle = '#3fae6c';
    g.beginPath();
    g.ellipse(f.x + 14, baseY - f.h * 0.35, 18, 7, -0.5, 0, Math.PI * 2);
    g.fill();
    // head
    const r = 20 + p * 4 + (tier >= 3 ? 4 : 0);
    g.save();
    g.translate(topX, topY);
    g.rotate(tier >= 3 ? time * 1.5 : 0);
    g.shadowColor = f.c;
    g.shadowBlur = tier >= 2 ? 18 + p * 20 : 4;
    g.fillStyle = tier === 0 ? '#6d5a80' : f.c;
    for (let k = 0; k < f.petals; k++) {
      const a = (k / f.petals) * Math.PI * 2;
      g.beginPath();
      g.ellipse(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.55, r * 0.32, a, 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 0;
    g.fillStyle = '#fff6d8';
    g.beginPath();
    g.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });

  // Ground
  const ground = g.createLinearGradient(0, 560, 0, H);
  ground.addColorStop(0, '#1f5b3c');
  ground.addColorStop(1, '#0d2a1c');
  g.fillStyle = ground;
  g.fillRect(0, 565, W, H - 565);
  g.strokeStyle = '#2f8f5a';
  g.lineWidth = 3;
  for (let x = 6; x < W; x += 22) {
    const sw = Math.sin(time * 2 + x * 0.05) * 3;
    g.beginPath();
    g.moveTo(x, 568);
    g.lineTo(x + sw - 4, 552 - (x % 3) * 4);
    g.stroke();
  }

  // Fireflies (more of them when the vibe is high)
  const count = [3, 6, 10, 14][tier];
  for (let i = 0; i < count; i++) {
    const f = FIREFLIES[i];
    const x = (f.s * 97 + time * 40 * f.sp) % (W + 40) - 20;
    const y = 330 + Math.sin(time * f.sp * 4 + f.s) * 120;
    const a = 0.4 + 0.6 * Math.abs(Math.sin(time * 3 + f.s));
    g.save();
    g.globalAlpha = a;
    g.shadowColor = '#f6ff8a';
    g.shadowBlur = 12;
    g.fillStyle = '#f6ff8a';
    g.beginPath();
    g.arc(x, y, 3, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  if (tier >= 3) {
    // sparkles drifting up
    for (let i = 0; i < 10; i++) {
      const t = (time * 0.4 + i / 10) % 1;
      g.save();
      g.globalAlpha = 1 - t;
      g.fillStyle = i % 2 ? '#ffd23f' : '#ff7bd5';
      star(g, ((i * 131) % W) + Math.sin(time + i) * 20, 560 - t * 420, 7, 4, 0.4);
      g.fill();
      g.restore();
    }
  }
}

function hill(g, y, amp, freq, color, phase) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) {
    g.lineTo(x, y - Math.sin(x * freq + phase) * amp - Math.sin(x * freq * 2.3 + phase) * amp * 0.3);
  }
  g.lineTo(W, H);
  g.closePath();
  g.fill();
}

/** A mushroom for the gnome's corner of the garden. */
export function mushroom(g, x, y, s = 1, beat = 0) {
  const p = pulse(beat);
  g.save();
  g.translate(x, y);
  g.scale(s, s * (1 - p * 0.05));
  g.fillStyle = '#f3e6d0';
  g.strokeStyle = '#241433';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(-14, 0);
  g.quadraticCurveTo(-16, -30, -10, -44);
  g.lineTo(10, -44);
  g.quadraticCurveTo(16, -30, 14, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#e8473f';
  g.beginPath();
  g.ellipse(0, -46, 42, 26, 0, Math.PI, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#fff6d8';
  for (const [dx, dy, r] of [[-20, -54, 6], [4, -62, 7], [22, -52, 5]]) {
    g.beginPath();
    g.arc(dx, dy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
