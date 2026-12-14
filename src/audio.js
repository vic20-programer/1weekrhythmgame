// Web Audio engine. Every sound in the game (drums, bass, keys, and the "talking"
// voices) is synthesized at runtime, so there are no audio files to license.

// Rough vowel formants (Hz) for a "talking synth" voice.
const VOWELS = {
  a: [800, 1150, 2900],
  e: [500, 1800, 2600],
  i: [300, 2250, 3000],
  o: [480, 820, 2600],
  u: [340, 870, 2300],
};

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** Picks the vowel a syllable is "sung" on. Deliberately simple. */
export function vowelOf(word) {
  let w = String(word).toLowerCase().replace(/[^a-z]/g, '');
  w = w.replace(/^y(?=[aeiou])/, '');
  const m = w.match(/[aeiouy]+/);
  if (!m) return 'a';
  const g = m[0];
  if (/^(ee|ea|ie|ey|i)/.test(g)) return 'i';
  if (/^(oo|ou)/.test(g)) return 'u';
  if (/^(ai|ay|e)/.test(g)) return 'e';
  if (/^o/.test(g)) return 'o';
  if (/^y/.test(g)) return 'i';
  return 'a'; // "a", and short "u" as in "up"
}

/** A little noise burst at the start of a syllable makes it read as a consonant. */
export function consonantOf(word) {
  const w = String(word).toLowerCase();
  if (/^(s|sh|ch|f|z|th)/.test(w)) return 'hiss';
  if (/^(t|k|c|p|d|g|b|q)/.test(w)) return 'pop';
  return null;
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.session = null;
    this.volume = 0.8;
  }

  get ready() {
    return !!this.ctx;
  }

  /** Create the AudioContext. Must be called from a user gesture in most browsers. */
  init(ctx) {
    if (this.ctx) return this.ctx;
    if (ctx) {
      this.ctx = ctx;
    } else {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC({ latencyHint: 'interactive' });
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.volume;
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -8;
    this.limiter.knee.value = 6;
    this.limiter.ratio.value = 10;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.12;
    this.master.connect(this.limiter);
    this.limiter.connect(c.destination);

    const len = c.sampleRate;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.beginSession();
    return this.ctx;
  }

  async resume() {
    if (this.ctx && this.ctx.state !== 'running') {
      try { await this.ctx.resume(); } catch { /* ignored */ }
    }
  }

  get running() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  /**
   * Everything a song schedules goes through a per-session bus, so quitting a song
   * silences notes that were already scheduled in the future.
   */
  beginSession() {
    if (this.session) this.endSession();
    const c = this.ctx;
    const out = c.createGain();
    out.connect(this.master);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 9000;
    filter.Q.value = 0.7;
    filter.connect(out);
    const music = c.createGain();
    music.gain.value = 0.9;
    music.connect(filter);
    const voice = c.createGain();
    voice.gain.value = 0.9;
    voice.connect(out);
    const sfx = c.createGain();
    sfx.gain.value = 0.7;
    sfx.connect(out);
    this.session = { out, filter, music, voice, sfx };
    return this.session;
  }

  endSession(fade = 0.03) {
    if (!this.session) return;
    const { out } = this.session;
    try {
      out.gain.cancelScheduledValues(this.ctx.currentTime);
      out.gain.setTargetAtTime(0, this.ctx.currentTime, fade);
    } catch { /* ignored */ }
    setTimeout(() => { try { out.disconnect(); } catch { /* ignored */ } }, fade * 6000 + 50);
    this.session = null;
  }

  /** Music gets darker / brighter with the vibe meter. */
  setBrightness(tier, immediate = false) {
    if (!this.session) return;
    const freq = [700, 2200, 9000, 18000][tier] ?? 9000;
    const f = this.session.filter.frequency;
    if (immediate) f.setValueAtTime(freq, this.ctx.currentTime);
    else f.setTargetAtTime(freq, this.ctx.currentTime, 0.15);
  }

  /**
   * Converts a performance.now()-style timestamp to the audio clock *as heard*,
   * i.e. accounting for output latency. Used for both input judging and visuals.
   */
  nowAt(perfMs = performance.now()) {
    const c = this.ctx;
    if (!c) return 0;
    if (c.getOutputTimestamp) {
      const ts = c.getOutputTimestamp();
      if (ts && ts.performanceTime > 0 && ts.contextTime > 0) {
        const est = ts.contextTime + (perfMs - ts.performanceTime) / 1000;
        return Math.min(est, c.currentTime);
      }
    }
    const lat = c.outputLatency || c.baseLatency || 0;
    return c.currentTime - lat - Math.max(0, performance.now() - perfMs) / 1000;
  }

  // ---------------------------------------------------------------- helpers
  _bus(name) {
    return this.session ? this.session[name] : null;
  }

  _env(gainNode, t, peak, attack, decay) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  _noise(t, dur) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
    return s;
  }

  _filter(type, freq, q = 0.7) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  // ------------------------------------------------------------- drum kit
  kick(t, v = 1) {
    const dest = this._bus('music'); if (!dest) return;
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    this._env(g, t, 1.0 * v, 0.004, 0.36);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.42);
  }

  snare(t, v = 1) {
    const dest = this._bus('music'); if (!dest) return;
    const c = this.ctx;
    const n = this._noise(t, 0.2);
    const bp = this._filter('bandpass', 1900, 0.8);
    const g = c.createGain();
    this._env(g, t, 0.8 * v, 0.002, 0.17);
    n.connect(bp).connect(g).connect(dest);
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(190, t);
    this._env(og, t, 0.45 * v, 0.002, 0.09);
    o.connect(og).connect(dest);
    o.start(t);
    o.stop(t + 0.12);
  }

  hat(t, v = 1, open = false) {
    const dest = this._bus('music'); if (!dest) return;
    const dur = open ? 0.28 : 0.045;
    const n = this._noise(t, dur);
    const hp = this._filter('highpass', 7500, 0.7);
    const g = this.ctx.createGain();
    this._env(g, t, 0.38 * v, 0.002, dur);
    n.connect(hp).connect(g).connect(dest);
  }

  shaker(t, v = 1) {
    const dest = this._bus('music'); if (!dest) return;
    const n = this._noise(t, 0.08);
    const bp = this._filter('bandpass', 5200, 1.5);
    const g = this.ctx.createGain();
    this._env(g, t, 0.12 * v, 0.012, 0.06);
    n.connect(bp).connect(g).connect(dest);
  }

  crash(t, v = 1) {
    const dest = this._bus('music'); if (!dest) return;
    const n = this._noise(t, 1.8);
    const hp = this._filter('highpass', 3500, 0.5);
    const g = this.ctx.createGain();
    this._env(g, t, 0.32 * v, 0.004, 1.7);
    n.connect(hp).connect(g).connect(dest);
  }

  /** The metronome "tick". `bus` lets the calibration screen use it without music filtering. */
  woodblock(t, accent = false, v = 1, bus = 'sfx') {
    const dest = this._bus(bus); if (!dest) return;
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(accent ? 1760 : 1240, t);
    this._env(g, t, 0.5 * v, 0.001, 0.06);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.08);
    const o2 = c.createOscillator();
    const g2 = c.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(accent ? 3520 : 2480, t);
    this._env(g2, t, 0.12 * v, 0.001, 0.025);
    o2.connect(g2).connect(dest);
    o2.start(t);
    o2.stop(t + 0.04);
  }

  // ------------------------------------------------------- tonal parts
  bass(t, midi, dur, v = 1) {
    const dest = this._bus('music'); if (!dest) return;
    const c = this.ctx;
    const f = mtof(midi);
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    const sub = c.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(f, t);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 5;
    lp.frequency.setValueAtTime(1400, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + 0.18);
    const subG = c.createGain();
    subG.gain.value = 0.9;
    const g = c.createGain();
    this._env(g, t, 0.28 * v, 0.008, dur + 0.06);
    o.connect(lp).connect(g);
    sub.connect(subG).connect(g);
    g.connect(dest);
    o.start(t); sub.start(t);
    o.stop(t + dur + 0.1); sub.stop(t + dur + 0.1);
  }

  /** Soft electric-piano-ish chord. */
  keys(t, midis, dur, v = 1) {
    const dest = this._bus('music'); if (!dest) return;
    const c = this.ctx;
    const lp = this._filter('lowpass', 2800, 0.5);
    lp.connect(dest);
    for (const m of midis) {
      const f = mtof(m);
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t);
      o.detune.setValueAtTime((Math.random() - 0.5) * 8, t);
      const o2 = c.createOscillator();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(f * 2, t);
      const g2 = c.createGain();
      g2.gain.value = 0.18;
      const g = c.createGain();
      this._env(g, t, 0.1 * v, 0.006, dur + 0.25);
      o.connect(g);
      o2.connect(g2).connect(g);
      g.connect(lp);
      o.start(t); o2.start(t);
      o.stop(t + dur + 0.3); o2.stop(t + dur + 0.3);
    }
  }

  /** Short sparkly pluck used for the ON FIRE arpeggio layer. */
  pluck(t, midi, v = 1) {
    const dest = this._bus('music'); if (!dest) return;
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(mtof(midi), t);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(600, t + 0.12);
    const g = c.createGain();
    this._env(g, t, 0.05 * v, 0.003, 0.13);
    o.connect(lp).connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.18);
  }

  /**
   * A sung/rapped syllable: an oscillator through vowel formant filters, with a
   * noise burst for the consonant. `who` is 'teacher' (low, buzzy) or 'cass' (high, tape-wobbly).
   */
  voice(t, { midi, word = 'ya', who = 'teacher', dur = 0.2, v = 1 }) {
    const dest = this._bus('voice'); if (!dest) return;
    const c = this.ctx;
    const f0 = mtof(midi);
    const shift = who === 'cass' ? 1.18 : 1;
    const F = VOWELS[vowelOf(word)].map((f) => f * shift);

    const src = c.createOscillator();
    src.type = who === 'cass' ? 'square' : 'sawtooth';
    src.frequency.setValueAtTime(f0 * (who === 'cass' ? 0.97 : 1.06), t);
    src.frequency.exponentialRampToValueAtTime(f0, t + 0.06);

    // Pitch wobble: vibrato for the gnome, tape "wow" for Cass.
    const lfo = c.createOscillator();
    lfo.frequency.value = who === 'cass' ? 5.5 : 6.2;
    const lfoG = c.createGain();
    lfoG.gain.value = f0 * (who === 'cass' ? 0.014 : 0.008);
    lfo.connect(lfoG).connect(src.frequency);

    const mix = c.createGain();
    mix.gain.value = who === 'cass' ? 0.6 : 0.95;
    [[F[0], 1.0, 6], [F[1], 0.6, 9], [F[2], 0.25, 12]].forEach(([f, gain, q]) => {
      const bp = this._filter('bandpass', f, q);
      const g = c.createGain();
      g.gain.value = gain;
      src.connect(bp).connect(g).connect(mix);
    });
    const body = this._filter('lowpass', 700, 0.7);
    const bodyG = c.createGain();
    bodyG.gain.value = 0.12;
    src.connect(body).connect(bodyG).connect(mix);

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.9 * v, t + 0.015);
    env.gain.setValueAtTime(0.9 * v, t + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(env).connect(dest);

    src.start(t); lfo.start(t);
    src.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);

    const cons = consonantOf(word);
    if (cons) {
      const n = this._noise(t, 0.08);
      const f = cons === 'hiss' ? this._filter('highpass', 4000, 0.7) : this._filter('bandpass', 1800, 1);
      const g = c.createGain();
      this._env(g, t, cons === 'hiss' ? 0.22 * v : 0.3 * v, 0.003, cons === 'hiss' ? 0.07 : 0.025);
      n.connect(f).connect(g).connect(dest);
    }
  }

  /** The "tape got tangled" sound when you fail a song. */
  tangle(t) {
    const dest = this._bus('sfx'); if (!dest) return;
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(420, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 1.1);
    const lp = this._filter('lowpass', 1200, 4);
    const g = c.createGain();
    this._env(g, t, 0.35, 0.01, 1.1);
    o.connect(lp).connect(g).connect(dest);
    o.start(t);
    o.stop(t + 1.2);
  }

  /** UI blip for menus. */
  blip(up = true) {
    if (!this.running || !this.session) return;
    const t = this.ctx.currentTime + 0.005;
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(up ? 660 : 520, t);
    o.frequency.exponentialRampToValueAtTime(up ? 990 : 780, t + 0.05);
    const g = c.createGain();
    this._env(g, t, 0.18, 0.003, 0.07);
    o.connect(g).connect(this.session.sfx);
    o.start(t);
    o.stop(t + 0.1);
  }
}
