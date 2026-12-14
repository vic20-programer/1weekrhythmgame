// One play-through of a song: schedules the music, plays the teacher's lines,
// judges the player's presses and tracks the vibe meter.
import { buildTimeline } from './chart.js';
import {
  TurnJudge, WINDOWS, POINTS, nextTier, combineResults, START_TIER, TIERS,
} from './judge.js';
import { KEY_INFO } from './keys.js';

const LEAD_IN = 0.4; // seconds between pressing play and beat 0
const LOOKAHEAD = 0.15; // how far ahead audio is scheduled

const GRADE_STYLE = {
  perfect: { text: 'PERFECT!', color: '#ffd23f' },
  great: { text: 'GREAT', color: '#5dff8f' },
  ok: { text: 'OK', color: '#38d6ff' },
  miss: { text: 'MISS', color: '#ff4d6d' },
  stray: { text: 'OOPS', color: '#b9a7d6' },
  flourish: { text: '✦ FLOURISH', color: '#ff7bd5' },
};

export class Game {
  constructor({ audio, song, settings, autoplay = false, maxPhrases = 0 }) {
    this.audio = audio;
    this.song = song;
    this.settings = settings;
    this.autoplay = autoplay;
    this.maxPhrases = maxPhrases;
    this.running = false;
    this.paused = false;
  }

  start() {
    const a = this.audio;
    a.beginSession();
    const c = a.ctx;
    this.tl = buildTimeline(this.song, { maxPhrases: this.maxPhrases });
    this.spb = this.tl.spb;
    this.stepDur = this.spb / 4;
    this.t0 = c.currentTime + LEAD_IN;
    this.nextStep = 0;
    this.totalSteps = Math.round(this.tl.totalBeats * 4);
    this.endTime = this.timeOf(this.tl.totalBeats);
    this.finalScheduled = false;

    const { teacherBase, cassBase } = this.song.voices;
    this.cassBase = cassBase;
    this.turns = this.tl.turns.map((turn) => {
      const notes = turn.notes.map((n) => ({
        ...n,
        time: this.timeOf(n.beat),
        dur: n.durBeats * this.spb,
        midi: (turn.type === 'teacher' ? teacherBase : cassBase) + KEY_INFO[n.key].semis + n.pitch,
      }));
      const t = { ...turn, notes, startTime: this.timeOf(turn.startBeat), endTime: this.timeOf(turn.endBeat) };
      if (turn.type === 'player') {
        t.judge = new TurnJudge(notes, { stepDur: this.stepDur, gridOrigin: this.t0 });
        t.done = false;
        t.summary = null;
        t.sung = []; // words Cass has said this turn, for the speech bubble
      }
      return t;
    });
    // Which kind of turn each beat belongs to (for the metronome tick).
    this.beatKind = [];
    for (const t of this.turns) for (let b = t.startBeat; b < t.endBeat; b++) this.beatKind[b] = t.type;

    // Teacher syllables + count-in, scheduled ahead of time like the music.
    this.voiceEvents = [];
    for (const t of this.turns) {
      if (t.type !== 'teacher') continue;
      for (const n of t.notes) this.voiceEvents.push({ time: n.time, midi: n.midi, word: n.word, dur: n.dur });
    }
    for (const [beat, word] of this.song.countIn || []) {
      this.voiceEvents.push({ time: this.timeOf(beat), midi: teacherBase + (beat % 2 ? 3 : 0), word, dur: this.spb * 0.6 });
    }
    this.voiceEvents.sort((x, y) => x.time - y.time);
    this.voiceIdx = 0;

    this.tier = START_TIER;
    this.popups = [];
    this.banner = null;
    this.failed = false;
    this.finished = false;
    this.failTime = 0;
    this.anim = { cassHit: -9, cassGrade: null, cassMiss: -9, cassSing: -9, cassSingDur: 0.15, lastKey: 'L' };
    this.now = c.currentTime - 1;
    a.setBrightness(this.tier, true);

    this.running = true;
    this.paused = false;
    this._timer = setInterval(() => this.schedule(), 25);
    this.schedule();
  }

  timeOf(beat) {
    return this.t0 + beat * this.spb;
  }

  beatAt(time) {
    return (time - this.t0) / this.spb;
  }

  /** The clock the visuals follow: it stops when the tape tangles. */
  get visNow() {
    return this.failed ? this.failTime : this.now;
  }

  get beat() {
    return this.beatAt(this.visNow);
  }

  // ------------------------------------------------------------ scheduling
  schedule() {
    if (!this.running || this.paused) return;
    const a = this.audio;
    const horizon = a.ctx.currentTime + LOOKAHEAD;
    while (this.nextStep < this.totalSteps && this.timeOf(this.nextStep / 4) < horizon) {
      this.scheduleStep(this.nextStep, this.timeOf(this.nextStep / 4));
      this.nextStep++;
    }
    while (this.voiceIdx < this.voiceEvents.length && this.voiceEvents[this.voiceIdx].time < horizon) {
      const ev = this.voiceEvents[this.voiceIdx++];
      a.voice(ev.time, { midi: ev.midi, word: ev.word, who: 'teacher', dur: ev.dur });
    }
    if (!this.finalScheduled && this.endTime < horizon) {
      this.finalScheduled = true;
      const prog = this.song.music.progression[0];
      a.kick(this.endTime, 1);
      a.crash(this.endTime, 1);
      a.bass(this.endTime, prog.bass, 1.2, 1);
      a.keys(this.endTime, prog.chord, 1.6, 1);
    }
  }

  scheduleStep(step, t) {
    const a = this.audio;
    const m = this.song.music;
    const s = step % 16;
    const beat = step / 4;
    const bar = Math.floor(step / 16);
    const tier = this.tier;

    if (beat < 4) { // first bar: just the gnome's metronome
      if (s % 4 === 0) a.woodblock(t, s === 0, 0.9);
      return;
    }
    if (m.kick[s] === 'x') a.kick(t, tier === 0 ? 0.8 : 1);
    if (m.snare[s] === 'x') a.snare(t, 1);
    else if (m.snare[s] === 'g' && tier >= 2) a.snare(t, 0.22);
    if (tier >= 1 || s % 4 === 0) {
      if (m.hat[s] === 'x') a.hat(t, s % 4 === 0 ? 0.9 : 0.6);
      else if (m.hat[s] === 'o') a.hat(t, 0.7, true);
    }
    if (tier >= 3 && s % 2 === 1) a.shaker(t, 0.8);
    if (beat < 8) return; // second bar: drums only while the gnome counts in

    const prog = m.progression[bar % m.progression.length];
    for (const [bs, semi, len] of m.bass) if (bs === s) a.bass(t, prog.bass + semi, len * this.stepDur);
    if (tier >= 1) for (const [cs, len, v] of m.chords) if (cs === s) a.keys(t, prog.chord, len * this.stepDur, v);
    if (tier >= 3 && s % 2 === 0) a.pluck(t, prog.chord[(s / 2) % prog.chord.length] + 12, 0.8);
    // The metronome keeps ticking quietly while the teacher talks.
    if (s % 4 === 0 && this.beatKind[Math.floor(beat)] === 'teacher') a.woodblock(t, s === 0, 0.22);
  }

  // ------------------------------------------------------------ input
  /** Called by the input layer with an event timestamp (performance.now() clock). */
  input(key, perfMs) {
    if (!this.running || this.paused || this.failed) return;
    const t = this.audio.nowAt(perfMs) - (this.settings.inputOffsetMs || 0) / 1000;
    this.press(key, t);
  }

  press(key, t) {
    const a = this.audio;
    const turn = this.turns.find((tr) => tr.type === 'player' && !tr.done
      && t >= tr.startTime - WINDOWS.ok && t <= tr.endTime + WINDOWS.ok);
    let res = null;
    if (turn) res = turn.judge.press(t, key);
    const note = res && res.kind === 'hit' ? res.note : null;

    // Cass always "says" something when you press, so pressing feels like rapping.
    const midi = note ? note.midi : this.cassBase + KEY_INFO[key].semis;
    const dur = note ? Math.min(note.dur, 0.35) : 0.12;
    a.voice(a.ctx.currentTime + 0.002, { midi, word: note ? note.word : 'ya', who: 'cass', dur, v: note ? 1 : 0.55 });
    this.anim.cassSing = this.now;
    this.anim.cassSingDur = dur;
    this.anim.lastKey = key;

    if (!turn) return;
    if (res.kind === 'hit') {
      this.anim.cassHit = this.now;
      this.anim.cassGrade = res.grade;
      turn.sung.push(note.word);
      this.popup(GRADE_STYLE[res.grade]);
    } else if (res.kind === 'flourish') {
      this.anim.cassHit = this.now;
      this.anim.cassGrade = 'flourish';
      this.popup(GRADE_STYLE.flourish);
    } else {
      this.popup(GRADE_STYLE.stray, 0.45);
    }
  }

  popup({ text, color }, life = 0.7) {
    this.popups.push({ text, color, born: this.now, life, x: 1150 + (Math.random() - 0.5) * 40 });
    if (this.popups.length > 8) this.popups.shift();
  }

  // ------------------------------------------------------------ per-frame
  update() {
    if (!this.running || this.paused) return;
    const est = this.audio.nowAt(performance.now());
    if (est > this.now) this.now = est; // keep the visual clock monotonic
    const now = this.now;
    this.popups = this.popups.filter((p) => now - p.born < p.life);
    if (this.banner && now - this.banner.born > this.banner.life) this.banner = null;

    if (this.failed) {
      if (now - this.failTime > 1.8) this.finished = true;
      return;
    }

    for (const turn of this.turns) {
      if (turn.type !== 'player' || turn.done) continue;
      if (now < turn.startTime - WINDOWS.ok) break;
      if (this.autoplay) {
        for (const n of turn.notes) {
          if (!n.auto && now >= n.time) { n.auto = true; this.press(n.key, n.time); }
        }
      }
      const missed = turn.judge.expire(now);
      if (missed.length) {
        this.anim.cassMiss = now;
        for (let i = 0; i < missed.length; i++) this.popup(GRADE_STYLE.miss);
      }
      if (now > turn.endTime + WINDOWS.ok + 0.01) this.finishTurn(turn);
    }

    if (now >= this.endTime + 1.6) {
      this.finished = true;
      this.running = false;
      clearInterval(this._timer);
    }
  }

  finishTurn(turn) {
    turn.done = true;
    turn.summary = turn.judge.summary();
    const before = this.tier;
    const { tier, failed } = nextTier(this.tier, turn.summary.accuracy, turn.summary.flourishes);
    this.tier = tier;
    this.audio.setBrightness(tier);
    const acc = turn.summary.accuracy;
    let text = acc >= 0.92 ? 'AWESOME!' : acc >= 0.8 ? 'NICE!' : acc >= 0.5 ? 'OKAY...' : 'UH-OH!';
    let color = acc >= 0.8 ? '#5dff8f' : acc >= 0.5 ? '#ffd23f' : '#ff4d6d';
    if (tier > before) { text = tier === 3 ? 'ON FIRE!' : 'VIBE UP!'; color = '#ff7bd5'; }
    else if (tier < before) { text = 'VIBE DOWN...'; color = '#ff8f5a'; }
    this.banner = { text, color, born: this.now, life: this.spb * 1.6 };
    if (failed) this.fail();
  }

  fail() {
    this.failed = true;
    this.failTime = this.now;
    const a = this.audio;
    a.tangle(a.ctx.currentTime + 0.01);
    if (a.session) a.session.music.gain.setTargetAtTime(0, a.ctx.currentTime, 0.25);
    clearInterval(this._timer);
    this.banner = { text: 'THE TAPE GOT TANGLED!', color: '#ff4d6d', born: this.now, life: 3 };
  }

  // ------------------------------------------------------------ state
  get liveScore() {
    let s = 0;
    for (const t of this.turns) if (t.type === 'player') s += t.summary ? t.summary.score : t.judge.runningScore();
    return s;
  }

  get tierName() {
    return TIERS[this.tier];
  }

  /** The turn the playhead is in, or null during count-in / outro. */
  currentTurn() {
    const b = this.beat;
    for (const t of this.turns) if (b >= t.startBeat && b < t.endBeat) return t;
    return null;
  }

  results() {
    const sums = this.turns.filter((t) => t.type === 'player').map((t) => t.summary || t.judge.summary());
    const r = combineResults(sums);
    return {
      ...r,
      songId: this.song.id,
      failed: this.failed,
      finalTier: this.tier,
      phrases: this.tl.phraseCount,
      full: !this.maxPhrases,
      autoplay: this.autoplay,
      maxScore: sums.reduce((m, s) => m + s.maxPoints, 0),
      perfectPoints: POINTS.perfect,
    };
  }

  async pause() {
    if (!this.running || this.paused || this.failed) return;
    this.paused = true;
    clearInterval(this._timer);
    try { await this.audio.ctx.suspend(); } catch { /* ignored */ }
  }

  async resume() {
    if (!this.paused) return;
    try { await this.audio.ctx.resume(); } catch { /* ignored */ }
    this.paused = false;
    this._timer = setInterval(() => this.schedule(), 25);
    this.schedule();
  }

  destroy() {
    this.running = false;
    clearInterval(this._timer);
    if (this.audio.ctx && this.audio.ctx.state === 'suspended') this.audio.ctx.resume();
    this.audio.endSession();
  }
}
