// Small canvas drawing helpers shared by every screen.
import { KEY_INFO } from './keys.js';

export const W = 1280;
export const H = 720;
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const DISPLAY = '"Arial Black", "Segoe UI Black", "Trebuchet MS", system-ui, sans-serif';
export const INK = '#241433';

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  const rad = Math.min(r, w / 2, h / 2);
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

export function text(g, str, x, y, {
  size = 24, weight = 'bold', color = '#fff', align = 'center', baseline = 'middle',
  font = FONT, stroke = null, strokeW = 6, alpha = 1, maxWidth,
} = {}) {
  g.save();
  g.globalAlpha *= alpha;
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = baseline;
  if (stroke) {
    g.lineJoin = 'round';
    g.lineWidth = strokeW;
    g.strokeStyle = stroke;
    g.strokeText(str, x, y, maxWidth);
  }
  g.fillStyle = color;
  g.fillText(str, x, y, maxWidth);
  g.restore();
}

/** Wraps text into lines that fit `maxW` at the current font. */
export function wrap(g, str, maxW) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** A round button icon with an arrow, in the key's colour. */
export function keyIcon(g, cx, cy, r, key, { filled = true, alpha = 1, ring = null, glow = 0 } = {}) {
  const info = KEY_INFO[key];
  g.save();
  g.globalAlpha *= alpha;
  if (glow) {
    g.shadowColor = info.color;
    g.shadowBlur = glow;
  }
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  if (filled) {
    g.fillStyle = info.color;
    g.fill();
  }
  g.shadowBlur = 0;
  g.lineWidth = Math.max(2, r * 0.16);
  g.strokeStyle = filled ? INK : info.color;
  g.stroke();
  // Arrow
  g.translate(cx, cy);
  g.rotate(info.angle);
  g.beginPath();
  g.moveTo(r * 0.55, 0);
  g.lineTo(-r * 0.3, -r * 0.48);
  g.lineTo(-r * 0.3, r * 0.48);
  g.closePath();
  g.fillStyle = filled ? INK : info.color;
  g.fill();
  g.restore();
  if (ring) {
    g.save();
    g.beginPath();
    g.arc(cx, cy, r + 6, 0, Math.PI * 2);
    g.lineWidth = 4;
    g.strokeStyle = ring;
    g.stroke();
    g.restore();
  }
}

export function star(g, cx, cy, r, points = 5, inner = 0.45) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * inner;
    g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  g.closePath();
}

/** A speech bubble. (x, y) is the tip of the tail. */
export function bubble(g, x, y, str, { maxW = 380, size = 26, side = 'left', color = '#fff', ink = INK } = {}) {
  if (!str) return;
  g.save();
  g.font = `bold ${size}px ${FONT}`;
  const lines = wrap(g, str, maxW - 36);
  const lh = size * 1.2;
  const w = Math.min(maxW, Math.max(...lines.map((l) => g.measureText(l).width)) + 40);
  const h = lines.length * lh + 26;
  const bx = side === 'left' ? x - 40 : x - w + 40;
  const by = y - 26 - h;
  g.fillStyle = color;
  g.strokeStyle = ink;
  g.lineWidth = 5;
  rr(g, bx, by, w, h, 22);
  g.fill();
  g.stroke();
  // tail
  g.beginPath();
  g.moveTo(x - 14, by + h - 3);
  g.lineTo(x, y);
  g.lineTo(x + 14, by + h - 3);
  g.fill();
  g.beginPath();
  g.moveTo(x - 14, by + h);
  g.lineTo(x, y);
  g.lineTo(x + 14, by + h);
  g.stroke();
  g.fillRect(x - 12, by + h - 6, 24, 6);
  g.fillStyle = ink;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, bx + 20, by + 13 + lh * (i + 0.5)));
  g.restore();
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
/** 1 right on the beat, decaying to 0 before the next one. */
export const pulse = (beat, k = 5) => Math.exp(-((beat % 1 + 1) % 1) * k);
