// Characters, drawn with plain canvas shapes (no image assets).
//  - Cass: a cassette tape who wants to record a track of their own. Their reels are their eyes.
//  - Metro-Gnome: a garden gnome whose tall hat is a ticking metronome.
import { INK, rr, pulse, clamp } from './draw.js';

/** Strokes a path twice (dark outline, then colour) so limbs stand out on the night sky. */
function limb(g, path, color, width = 7) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = INK;
  g.lineWidth = width + 6;
  path();
  g.stroke();
  g.strokeStyle = color;
  g.lineWidth = width;
  path();
  g.stroke();
  g.restore();
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param {number} x feet centre
 * @param {number} y feet baseline
 * @param {{beat:number,time:number,singAge:number,singDur:number,hitAge:number,hitGrade?:string,
 *          missAge:number,tier:number,look:number,micUp:boolean,scale?:number}} s
 */
export function drawCass(g, x, y, s) {
  const { beat, time, tier = 2, look = 0, micUp = false, scale = 1 } = s;
  const singing = s.singAge >= 0 && s.singAge < (s.singDur || 0.15) + 0.05;
  const hit = s.hitAge >= 0 && s.hitAge < 0.16 ? 1 - s.hitAge / 0.16 : 0;
  const miss = s.missAge >= 0 && s.missAge < 0.4 ? 1 - s.missAge / 0.4 : 0;
  const p = pulse(beat, 6);

  g.save();
  g.translate(x + Math.sin(time * 60) * 6 * miss, y);
  g.scale(scale, scale);

  // shadow
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath();
  g.ellipse(0, 4, 80, 12, 0, 0, Math.PI * 2);
  g.fill();

  const bounce = p * 6 + hit * 6;
  const sx = 1 + hit * 0.06 + p * 0.02;
  const sy = 1 - hit * 0.08 - p * 0.03;

  // legs + sneakers
  g.strokeStyle = INK;
  g.lineWidth = 7;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    limb(g, () => {
      g.beginPath();
      g.moveTo(side * 34, -70 + bounce);
      g.quadraticCurveTo(side * (40 + bounce), -36, side * 36, -10);
    }, '#fff6d8', 6);
    g.strokeStyle = INK;
    g.fillStyle = '#fff6d8';
    rr(g, side * 36 - 20 + side * 6, -16, 40, 18, 9);
    g.fill();
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#ff5fa2';
    g.fillRect(side * 36 - 14 + side * 6, -10, 28, 5);
    g.lineWidth = 7;
  }

  g.save();
  g.translate(0, -72 + bounce);
  g.scale(sx, sy);
  g.translate(0, -66);

  // arms
  g.strokeStyle = INK;
  g.lineWidth = 7;
  const armSwing = Math.sin(Math.PI * beat) * 8;
  // left arm
  limb(g, () => {
    g.beginPath();
    g.moveTo(-100, 10);
    g.quadraticCurveTo(-130, 30 + armSwing, -122, 62 + armSwing);
  }, '#fff6d8', 6);
  g.fillStyle = '#fff6d8';
  g.beginPath();
  g.arc(-122, 64 + armSwing, 10, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 4;
  g.stroke();
  // right arm holding the mic
  g.lineWidth = 7;
  const micY = micUp ? -46 : 50;
  const micX = micUp ? 122 : 128;
  limb(g, () => {
    g.beginPath();
    g.moveTo(100, 10);
    g.quadraticCurveTo(140, micUp ? -10 : 30, micX, micY + 14);
  }, '#fff6d8', 6);
  g.strokeStyle = INK;
  // mic
  g.save();
  g.translate(micX, micY);
  g.rotate(micUp ? -0.5 : 0.3);
  g.fillStyle = '#5a4a6e';
  rr(g, -6, 0, 12, 34, 5);
  g.fill();
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#c9c2d6';
  g.beginPath();
  g.arc(0, -4, 13, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(36,20,51,0.4)';
  g.lineWidth = 2;
  for (let i = -8; i <= 8; i += 5) {
    g.beginPath();
    g.moveTo(i, -14);
    g.lineTo(i, 6);
    g.stroke();
  }
  g.restore();
  g.fillStyle = '#fff6d8';
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.beginPath();
  g.arc(micX, micY + 16, 10, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // shell
  const body = tier >= 3 ? '#ff7a2f' : tier === 0 ? '#c9774a' : '#ff8a3d';
  g.fillStyle = body;
  g.strokeStyle = INK;
  g.lineWidth = 6;
  rr(g, -104, -66, 208, 132, 16);
  g.fill();
  g.stroke();
  // bottom guide
  g.fillStyle = '#e46f2a';
  g.beginPath();
  g.moveTo(-64, 66);
  g.lineTo(-52, 44);
  g.lineTo(52, 44);
  g.lineTo(64, 66);
  g.closePath();
  g.fill();
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = INK;
  for (const hx of [-30, 30]) {
    g.beginPath();
    g.arc(hx, 56, 4, 0, Math.PI * 2);
    g.fill();
  }
  // screws
  for (const [sx2, sy2] of [[-92, -54], [92, -54], [-92, 54], [92, 54]]) {
    g.fillStyle = '#ffd9b0';
    g.beginPath();
    g.arc(sx2, sy2, 5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(sx2 - 3, sy2);
    g.lineTo(sx2 + 3, sy2);
    g.stroke();
  }
  // label
  g.fillStyle = '#fff6d8';
  rr(g, -88, -56, 176, 30, 8);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#ff5fa2';
  g.fillRect(-88, -34, 176, 4);
  g.fillStyle = '#38d6ff';
  g.fillRect(-88, -30, 176, 3);
  g.fillStyle = INK;
  g.font = 'bold 18px "Trebuchet MS", system-ui, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('CASS  ♪ side A', -78, -43);

  // window (the "face")
  g.fillStyle = '#2b1d3d';
  rr(g, -66, -20, 132, 48, 14);
  g.fill();
  g.lineWidth = 4;
  g.stroke();
  // tape between the reels
  g.fillStyle = '#7a4a2a';
  g.fillRect(-36, 14, 72, 8);

  // reels = eyes
  const spin = singing ? time * 14 : time * 1.2;
  const blink = (Math.sin(time * 0.9) > 0.985) ? 0.15 : 1;
  for (const side of [-1, 1]) {
    const ex = side * 34;
    const ey = 4;
    g.save();
    g.translate(ex, ey);
    g.scale(1, blink);
    g.fillStyle = '#fff6d8';
    g.beginPath();
    g.arc(0, 0, 17, 0, Math.PI * 2);
    g.fill();
    // pupil/hub, looking toward `look` (-1 = left, 1 = right)
    const px = look * 5;
    g.fillStyle = INK;
    g.beginPath();
    g.arc(px, 0, 9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#fff6d8';
    g.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) {
      const a = spin * side + (k * Math.PI * 2) / 3;
      g.beginPath();
      g.moveTo(px, 0);
      g.lineTo(px + Math.cos(a) * 7, Math.sin(a) * 7);
      g.stroke();
    }
    g.restore();
    // eyebrows show the vibe
    const browTilt = [0.35, 0.18, 0, -0.15][tier] * side;
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(ex - 14, -30 - browTilt * 20);
    g.lineTo(ex + 14, -30 + browTilt * 20);
    g.stroke();
  }

  // mouth (under the window)
  g.fillStyle = INK;
  if (singing) {
    const open = 6 + 10 * clamp(1 - s.singAge / ((s.singDur || 0.15) + 0.05), 0, 1);
    g.beginPath();
    g.ellipse(0, 40, 16, open, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ff5fa2';
    g.beginPath();
    g.ellipse(0, 40 + open * 0.4, 9, open * 0.45, 0, 0, Math.PI * 2);
    g.fill();
  } else if (miss > 0 || tier === 0) {
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 48, 10, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
  } else {
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 32, 12, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke();
  }

  // sweat drop on a miss
  if (miss > 0) {
    g.fillStyle = '#7fe3ff';
    g.beginPath();
    g.moveTo(96, -60);
    g.quadraticCurveTo(108, -40, 96, -34);
    g.quadraticCurveTo(84, -40, 96, -60);
    g.fill();
  }
  g.restore(); // body transform
  g.restore();
}

/**
 * @param {{beat:number,time:number,speaking:number,tier:number,scale?:number}} s
 *   speaking: 0..1 how open the mouth is right now
 */
export function drawGnome(g, x, y, s) {
  const { beat, time, speaking = 0, scale = 1 } = s;
  const p = pulse(beat, 6);
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath();
  g.ellipse(0, 4, 78, 12, 0, 0, Math.PI * 2);
  g.fill();

  const bob = p * 5;
  g.translate(0, bob);
  g.strokeStyle = INK;
  g.lineJoin = 'round';

  // boots
  g.fillStyle = '#5a3a1e';
  g.lineWidth = 4;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 28, -6, 26, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // robe
  g.fillStyle = '#2f8f6a';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-66, -10);
  g.quadraticCurveTo(-58, -80, -40, -118);
  g.lineTo(40, -118);
  g.quadraticCurveTo(58, -80, 66, -10);
  g.closePath();
  g.fill();
  g.stroke();
  // belt
  g.fillStyle = '#5a3a1e';
  g.fillRect(-56, -64, 112, 14);
  g.strokeRect(-56, -64, 112, 14);
  g.fillStyle = '#ffd23f';
  g.fillRect(-11, -67, 22, 20);
  g.lineWidth = 3;
  g.strokeRect(-11, -67, 22, 20);

  // arms: the right hand conducts while speaking
  const conduct = speaking > 0 ? Math.sin(time * 18) * 10 : 0;
  g.lineWidth = 6;
  g.fillStyle = '#2f8f6a';
  // left
  limb(g, () => {
    g.beginPath();
    g.moveTo(-42, -108);
    g.quadraticCurveTo(-80, -80, -74, -54);
  }, '#2f8f6a', 14);
  // right
  const rhx = 82;
  const rhy = speaking > 0 ? -124 + conduct : -60;
  limb(g, () => {
    g.beginPath();
    g.moveTo(42, -108);
    g.quadraticCurveTo(84, -100, rhx, rhy + 8);
  }, '#2f8f6a', 14);
  g.strokeStyle = INK;
  g.fillStyle = '#f2c09b';
  for (const [hx, hy] of [[-74, -52], [rhx, rhy]]) {
    g.beginPath();
    g.arc(hx, hy, 12, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.stroke();
  }
  if (speaking > 0) {
    // little conductor's baton
    g.strokeStyle = '#fff6d8';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(rhx, rhy);
    g.lineTo(rhx + 24, rhy - 26 + conduct * 0.5);
    g.stroke();
    g.strokeStyle = INK;
  }

  // head
  const hy = -150;
  g.fillStyle = '#f2c09b';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, hy, 38, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // cheeks
  g.fillStyle = 'rgba(255,120,130,0.55)';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 22, hy + 4, 9, 6, 0, 0, Math.PI * 2);
    g.fill();
  }
  // eyes (blink now and then)
  const blink = (Math.sin(time * 0.75 + 1) > 0.985) ? 0.15 : 1;
  g.fillStyle = INK;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 14, hy - 10, 4.5, 6 * blink, 0, 0, Math.PI * 2);
    g.fill();
  }
  // eyebrows
  g.strokeStyle = '#fff6d8';
  g.lineWidth = 6;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 6, hy - 22 - speaking * 4);
    g.lineTo(side * 24, hy - 20);
    g.stroke();
  }
  g.strokeStyle = INK;

  // beard (a cloud), which drops a little as the mouth opens
  const jaw = speaking * 10;
  g.fillStyle = '#fbf6ec';
  g.lineWidth = 4;
  g.beginPath();
  const puffs = [[-30, hy + 14], [-36, hy + 34], [-22, hy + 54 + jaw], [0, hy + 62 + jaw], [22, hy + 54 + jaw], [36, hy + 34], [30, hy + 14]];
  for (const [bx, by] of puffs) {
    g.moveTo(bx + 18, by);
    g.arc(bx, by, 18, 0, Math.PI * 2);
  }
  g.fill();
  g.beginPath();
  g.arc(0, hy + 30 + jaw * 0.5, 30, 0, Math.PI * 2);
  g.fill();
  // mouth
  g.fillStyle = INK;
  g.beginPath();
  g.ellipse(0, hy + 26 + jaw * 0.5, 11, 2 + speaking * 9, 0, 0, Math.PI * 2);
  g.fill();
  // moustache
  g.fillStyle = '#fbf6ec';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 14, hy + 14, 16, 8, side * 0.3, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  // nose
  g.fillStyle = '#e8907a';
  g.beginPath();
  g.arc(0, hy + 4, 13, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // metronome hat
  const baseY = hy - 30;
  g.fillStyle = '#b5653a';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-46, baseY);
  g.lineTo(-14, baseY - 150);
  g.lineTo(14, baseY - 150);
  g.lineTo(46, baseY);
  g.closePath();
  g.fill();
  g.stroke();
  // face panel with tempo marks
  g.fillStyle = '#e8a66f';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-28, baseY - 10);
  g.lineTo(-9, baseY - 132);
  g.lineTo(9, baseY - 132);
  g.lineTo(28, baseY - 10);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(36,20,51,0.5)';
  g.lineWidth = 2;
  for (let i = 1; i < 9; i++) {
    const yy = baseY - 12 - i * 13;
    g.beginPath();
    g.moveTo(-4, yy);
    g.lineTo(4, yy);
    g.stroke();
  }
  // brim
  g.strokeStyle = INK;
  g.fillStyle = '#8a4a28';
  g.lineWidth = 5;
  rr(g, -54, baseY - 6, 108, 16, 7);
  g.fill();
  g.stroke();
  // pendulum: at an extreme on every beat, like a real metronome
  const theta = Math.cos(Math.PI * beat) * 0.42;
  g.save();
  g.translate(0, baseY - 16);
  g.rotate(theta);
  g.strokeStyle = '#dcdce8';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -128);
  g.stroke();
  g.fillStyle = '#ffd23f';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  rr(g, -11, -86, 22, 18, 4);
  g.fill();
  g.stroke();
  g.restore();
  g.fillStyle = INK;
  g.beginPath();
  g.arc(0, baseY - 16, 5, 0, Math.PI * 2);
  g.fill();

  g.restore();
}

/** Teacher drawings by song `teacherId`. New stages register their teacher here. */
export const TEACHERS = {
  'metro-gnome': drawGnome,
};

export function drawTeacher(g, id, x, y, s) {
  (TEACHERS[id] || drawGnome)(g, x, y, s);
}
