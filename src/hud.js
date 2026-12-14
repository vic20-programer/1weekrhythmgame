// Draws the play screen: scene, characters, lyric bar, vibe meter and feedback.
import {
  W, H, FONT, DISPLAY, INK, rr, text, keyIcon, bubble, ease, pulse, star,
} from './draw.js';
import { drawScene } from './scene.js';
import { drawCass, drawTeacher } from './characters.js';
import { joinWords, displayWord } from './chart.js';
import { TIERS } from './judge.js';

const TEACHER_X = 300;
const CASS_X = 980;
const FEET_Y = 600;
const GRADE_COLOR = { perfect: '#ffd23f', great: '#5dff8f', ok: '#38d6ff', miss: '#ff4d6d' };
const TIER_COLOR = ['#ff4d6d', '#ffa94d', '#69db7c', '#ff7bd5'];

/** @param {import('./game.js').Game} game */
export function drawPlay(g, game, time) {
  const beat = game.beat;
  const now = game.visNow;
  const turn = game.currentTurn();
  drawScene(g, game.song.scene, { time, beat, tier: game.tier }, true);

  // Teacher: mouth opens while one of their syllables is sounding
  let speaking = 0;
  for (const ev of game.voiceEvents) {
    if (ev.time > now) break;
    const age = now - ev.time;
    if (age < ev.dur) speaking = Math.max(speaking, 1 - age / ev.dur);
  }
  drawTeacher(g, game.song.teacherId, TEACHER_X, FEET_Y, { beat, time, speaking, tier: game.tier });

  // Cass on an upturned flower pot
  pot(g, CASS_X, FEET_Y + 4);
  const a = game.anim;
  const playerTurn = turn && turn.type === 'player';
  drawCass(g, CASS_X, FEET_Y - 34, {
    beat, time, tier: game.tier,
    singAge: now - a.cassSing, singDur: a.cassSingDur,
    hitAge: now - a.cassHit, hitGrade: a.cassGrade,
    missAge: now - a.cassMiss,
    look: playerTurn ? 0.3 : -1,
    micUp: playerTurn || (now - a.cassSing < 0.4),
    scale: 0.92,
  });

  drawBubbles(g, game, turn, beat);
  drawLyricBar(g, game, turn, beat);
  drawVibe(g, game.tier, beat);
  drawHud(g, game);
  drawPopups(g, game);
  drawBanner(g, game);
}

function pot(g, x, y) {
  g.save();
  g.fillStyle = '#c0613a';
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x - 62, y - 34);
  g.lineTo(x + 62, y - 34);
  g.lineTo(x + 76, y + 8);
  g.lineTo(x - 76, y + 8);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#a24f2e';
  rr(g, x - 80, y + 4, 160, 18, 6);
  g.fill();
  g.stroke();
  g.restore();
}

function drawBubbles(g, game, turn, beat) {
  const song = game.song;
  // Before the first phrase: the gnome's intro and count-in
  if (beat < game.tl.countInBeats) {
    let line = '';
    for (const t of song.talk || []) if (beat >= t.beat) line = t.text;
    const counted = (song.countIn || []).filter(([b]) => beat >= b).map(([, w]) => w);
    if (counted.length) line = counted.join(' ') + (counted.length === 4 ? '!' : '...');
    bubble(g, TEACHER_X + 110, 330, line, { side: 'left' });
    return;
  }
  if (beat >= game.tl.outroStart) {
    bubble(g, TEACHER_X + 110, 330, song.outroTalk, { side: 'left' });
    return;
  }
  if (!turn) return;
  if (turn.type === 'teacher') {
    const words = turn.notes.filter((n) => beat >= n.beat - 0.02).map((n) => n.word);
    if (words.length) bubble(g, TEACHER_X + 110, 330, joinWords(words), { side: 'left' });
  } else {
    const words = turn.sung;
    if (words.length) bubble(g, CASS_X - 40, 340, joinWords(words), { side: 'right', color: '#fff2c9' });
  }
}

/** The bar at the top that shows the line to say and where the playhead is. */
function drawLyricBar(g, game, turn, beat) {
  const x = 110, y = 22, w = 1060, h = 150;
  const isPlayer = turn && turn.type === 'player';
  const accent = isPlayer ? '#ff8a3d' : '#5dff8f';

  g.save();
  g.fillStyle = 'rgba(18,10,40,0.82)';
  g.strokeStyle = turn ? accent : '#8a7aa8';
  g.lineWidth = 4;
  rr(g, x, y, w, h, 20);
  g.fill();
  g.stroke();

  // label
  const label = !turn ? (beat < game.tl.countInBeats ? 'READY' : 'DONE!') : isPlayer ? 'YOUR TURN' : 'LISTEN';
  g.fillStyle = turn ? accent : '#8a7aa8';
  rr(g, x + 14, y + 14, 150, 38, 12);
  g.fill();
  text(g, label, x + 89, y + 34, { size: 22, color: INK, font: DISPLAY, weight: '900' });
  const who = !turn ? '' : isPlayer ? 'Cass (you)' : game.song.teacher;
  text(g, who, x + 89, y + 72, { size: 17, color: '#d9cdee', weight: 'bold' });
  if (turn) {
    text(g, `Line ${turn.phrase + 1}/${game.tl.phraseCount}`, x + 89, y + 100, { size: 16, color: '#a597c4', weight: 'normal' });
  }

  // The track area. If there's no current turn, preview the first line during the count-in.
  let shown = turn;
  if (!shown && beat < game.tl.countInBeats) shown = game.turns[0];
  const tx = x + 200, tw = w - 230, ty = y + 66;
  if (shown) {
    const len = shown.lengthBeats;
    const bx = (b) => tx + (b / len) * tw;
    // grid
    for (let i = 0; i <= len * 4; i++) {
      const gx = bx(i / 4);
      const isBeat = i % 4 === 0;
      const isBar = i % 16 === 0;
      g.strokeStyle = isBar ? 'rgba(255,255,255,0.45)' : isBeat ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)';
      g.lineWidth = isBar ? 3 : 2;
      g.beginPath();
      g.moveTo(gx, ty - (isBeat ? 34 : 18));
      g.lineTo(gx, ty + (isBeat ? 34 : 18));
      g.stroke();
    }
    const local = turn === shown ? beat - shown.startBeat : -1;
    // Shrink the icons on dense lines so sixteenth notes don't pile on top of each other.
    let minGap = len;
    for (let i = 1; i < shown.notes.length; i++) minGap = Math.min(minGap, shown.notes[i].offset - shown.notes[i - 1].offset);
    const r = Math.max(15, Math.min(len > 4 ? 19 : 23, (minGap / len) * tw * 0.4));
    shown.notes.forEach((n, i) => {
      const nx = bx(n.offset);
      if (shown.type === 'teacher') {
        const said = local >= n.offset - 0.02;
        const fresh = said && local - n.offset < 0.3 ? 1 - (local - n.offset) / 0.3 : 0;
        keyIcon(g, nx, ty - 8 - fresh * 6, r + fresh * 4, n.key, { alpha: said ? 1 : 0.45, glow: fresh * 25 });
      } else {
        const jn = shown.judge.notes[i];
        const res = jn.result;
        if (!res) {
          keyIcon(g, nx, ty - 8, r, n.key, { filled: false, alpha: 0.9 });
        } else if (res.grade === 'miss') {
          keyIcon(g, nx, ty - 8, r, n.key, { filled: false, alpha: 0.35 });
          g.strokeStyle = '#ff4d6d';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(nx - 12, ty - 20); g.lineTo(nx + 12, ty + 4);
          g.moveTo(nx + 12, ty - 20); g.lineTo(nx - 12, ty + 4);
          g.stroke();
        } else {
          const age = game.now - res.t;
          const pop = age < 0.25 ? 1 - age / 0.25 : 0;
          keyIcon(g, nx, ty - 8, r + pop * 5, n.key, { ring: GRADE_COLOR[res.grade], glow: pop * 25 });
          // tiny marker showing early/late
          const off = Math.max(-1, Math.min(1, res.dt / 0.14));
          g.fillStyle = GRADE_COLOR[res.grade];
          g.fillRect(nx + off * 20 - 2, ty + 20, 4, 8);
        }
      }
      text(g, displayWord(n.word), nx, ty + 46, {
        size: len > 4 ? 15 : 18, color: '#f4ecff', weight: 'bold',
        alpha: shown.type === 'teacher' && local < n.offset - 0.02 ? 0.5 : 1,
      });
    });
    // extra presses on the player's line
    if (shown.type === 'player') {
      for (const e of shown.judge.extras) {
        const eb = game.beatAt(e.t) - shown.startBeat;
        if (eb < 0 || eb > len) continue;
        const ex = bx(eb);
        if (e.flourish) {
          g.fillStyle = '#ff7bd5';
          star(g, ex, ty - 44, 9, 4, 0.4);
          g.fill();
        } else {
          g.fillStyle = 'rgba(185,167,214,0.8)';
          g.fillRect(ex - 2, ty - 50, 4, 14);
        }
      }
    }
    // playhead
    if (turn === shown && local >= 0) {
      const px = bx(Math.min(len, local));
      g.save();
      g.shadowColor = accent;
      g.shadowBlur = 16;
      g.strokeStyle = accent;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(px, ty - 48);
      g.lineTo(px, ty + 56);
      g.stroke();
      g.restore();
    }
  } else if (beat >= game.tl.outroStart) {
    text(g, 'Track recorded! ♪', tx + tw / 2, ty, { size: 34, color: '#ffd23f', font: DISPLAY, weight: '900' });
  }
  g.restore();
}

function drawVibe(g, tier, beat) {
  const w = 128, gap = 8, h = 34;
  const total = w * 4 + gap * 3;
  const x0 = (W - total) / 2 + 30;
  const y = H - 52;
  text(g, 'VIBE', x0 - 44, y + h / 2, { size: 22, font: DISPLAY, weight: '900', color: '#fff', stroke: INK, strokeW: 6 });
  const p = pulse(beat, 4);
  TIERS.forEach((name, i) => {
    const x = x0 + i * (w + gap);
    const active = i === tier;
    g.save();
    if (active) {
      g.shadowColor = TIER_COLOR[i];
      g.shadowBlur = 14 + p * 16;
    }
    g.fillStyle = active ? TIER_COLOR[i] : 'rgba(20,12,40,0.75)';
    g.strokeStyle = active ? INK : TIER_COLOR[i];
    g.lineWidth = 3;
    const grow = active ? p * 3 : 0;
    rr(g, x - grow, y - grow, w + grow * 2, h + grow * 2, 12);
    g.fill();
    g.shadowBlur = 0;
    g.stroke();
    g.restore();
    text(g, name, x + w / 2, y + h / 2 + 1, {
      size: 18, font: DISPLAY, weight: '900', color: active ? INK : TIER_COLOR[i], alpha: active ? 1 : 0.7,
    });
  });
}

function drawHud(g, game) {
  text(g, `SCORE ${Math.round(game.liveScore).toLocaleString('en-US')}`, W - 24, H - 34, {
    size: 26, font: DISPLAY, weight: '900', align: 'right', color: '#fff', stroke: INK, strokeW: 6,
  });
  text(g, `STAGE ${game.song.stage} · ${game.song.title}`, 24, H - 46, {
    size: 18, align: 'left', color: '#fff', stroke: INK, strokeW: 5,
  });
  text(g, 'Esc: pause' + (game.autoplay ? '  ·  AUTOPLAY' : ''), 24, H - 22, {
    size: 15, align: 'left', color: '#cbbbe6', stroke: INK, strokeW: 4, weight: 'normal',
  });
}

function drawPopups(g, game) {
  for (const p of game.popups) {
    const age = (game.now - p.born) / p.life;
    const y = 420 - ease(age) * 70;
    const s = age < 0.15 ? 0.7 + (age / 0.15) * 0.4 : 1.1 - Math.min(0.1, (age - 0.15));
    g.save();
    g.translate(p.x, y);
    g.scale(s, s);
    text(g, p.text, 0, 0, { size: 34, font: DISPLAY, weight: '900', color: p.color, stroke: INK, strokeW: 8, alpha: 1 - Math.max(0, age - 0.6) / 0.4 });
    g.restore();
  }
}

function drawBanner(g, game) {
  const b = game.banner;
  if (!b) return;
  const age = (game.now - b.born) / b.life;
  const s = age < 0.12 ? 0.6 + (age / 0.12) * 0.5 : 1.1 - Math.min(0.1, age);
  g.save();
  g.translate(W / 2, 440);
  g.rotate(-0.04);
  g.scale(s, s);
  text(g, b.text, 0, 0, {
    size: 60, font: DISPLAY, weight: '900', color: b.color, stroke: INK, strokeW: 12,
    alpha: 1 - Math.max(0, age - 0.7) / 0.3,
  });
  g.restore();
}

export { FONT };
