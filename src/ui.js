// A tiny canvas menu: keyboard (arrows + Enter/Space), mouse and touch.
import { rr, text, DISPLAY, INK } from './draw.js';

export class Menu {
  /**
   * @param {{label:string, action:Function, disabled?:boolean}[]} items
   */
  constructor(items, { x, y, w = 380, h = 56, gap = 12, horizontal = false, size = 24, onMove = null } = {}) {
    this.items = items;
    this.sel = 0;
    this.onMove = onMove;
    this.size = size;
    this.rects = items.map((_, i) => (horizontal
      ? { x: x + i * (w + gap), y, w, h }
      : { x, y: y + i * (h + gap), w, h }));
  }

  draw(g, time) {
    this.items.forEach((it, i) => {
      const r = this.rects[i];
      const on = i === this.sel;
      const wob = on ? Math.sin(time * 6) * 2 : 0;
      g.save();
      g.fillStyle = it.disabled ? 'rgba(40,30,60,0.8)' : on ? '#ffd23f' : 'rgba(24,14,48,0.85)';
      g.strokeStyle = on ? INK : '#ffd23f';
      g.lineWidth = 4;
      if (on) {
        g.shadowColor = '#ffd23f';
        g.shadowBlur = 18;
      }
      rr(g, r.x - wob, r.y - wob / 2, r.w + wob * 2, r.h + wob, 16);
      g.fill();
      g.shadowBlur = 0;
      g.stroke();
      g.restore();
      text(g, it.label, r.x + r.w / 2, r.y + r.h / 2 + 1, {
        size: this.size, font: DISPLAY, weight: '900',
        color: it.disabled ? '#7d6f96' : on ? INK : '#fff6d8',
      });
    });
  }

  move(d) {
    this.sel = (this.sel + d + this.items.length) % this.items.length;
    if (this.onMove) this.onMove(d);
  }

  activate(i = this.sel) {
    const it = this.items[i];
    if (it && !it.disabled) it.action();
  }

  /** @returns {boolean} whether the key was used */
  key(code) {
    if (code === 'ArrowUp' || code === 'ArrowLeft') { this.move(-1); return true; }
    if (code === 'ArrowDown' || code === 'ArrowRight' || code === 'Tab') { this.move(1); return true; }
    if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') { this.activate(); return true; }
    return false;
  }

  hit(x, y) {
    return this.rects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  }

  pointer(x, y) {
    const i = this.hit(x, y);
    if (i >= 0 && i !== this.sel) this.sel = i;
    return i >= 0;
  }

  click(x, y) {
    const i = this.hit(x, y);
    if (i >= 0) {
      this.sel = i;
      this.activate(i);
      return true;
    }
    return false;
  }
}
