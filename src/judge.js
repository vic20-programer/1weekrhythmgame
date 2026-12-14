// Pure judging logic. No DOM, no audio: everything here is unit-tested in tests/judge.test.mjs.
// All times are in seconds on the same clock (the audio clock, as heard by the player).

export const WINDOWS = { perfect: 0.045, great: 0.09, ok: 0.14 };
export const POINTS = { perfect: 100, great: 70, ok: 40, miss: 0 };
export const STRAY_PENALTY = 20;

// A "flourish" is an extra press that isn't part of the line but lands right on the
// 16th-note grid, away from the notes you were asked to say. Style points, capped per turn.
export const FLOURISH = { gridTolerance: 0.03, clearance: 0.12, points: 30, maxPerTurn: 4 };

export const TIERS = ['LOST', 'SHAKY', 'SOLID', 'ON FIRE'];
export const START_TIER = 2;

export function gradeFor(absDt, w = WINDOWS) {
  if (absDt <= w.perfect) return 'perfect';
  if (absDt <= w.great) return 'great';
  if (absDt <= w.ok) return 'ok';
  return 'miss';
}

export class TurnJudge {
  /**
   * @param {{time:number,key:string,word?:string}[]} notes expected notes, absolute times
   * @param {{stepDur?:number, gridOrigin?:number, windows?:typeof WINDOWS}} opts
   */
  constructor(notes, { stepDur = 0.15, gridOrigin = 0, windows = WINDOWS } = {}) {
    this.notes = notes.map((n, idx) => ({ ...n, idx, result: null }));
    this.stepDur = stepDur;
    this.gridOrigin = gridOrigin;
    this.w = windows;
    this.extras = []; // presses that didn't match a note: { t, key, flourish }
  }

  press(t, key) {
    let best = null;
    let bestAbs = Infinity;
    for (const n of this.notes) {
      if (n.result || n.key !== key) continue;
      const d = Math.abs(t - n.time);
      if (d <= this.w.ok && d < bestAbs) { best = n; bestAbs = d; }
    }
    if (best) {
      const grade = gradeFor(bestAbs, this.w);
      best.result = { grade, dt: t - best.time, t };
      return { kind: 'hit', grade, dt: t - best.time, note: best };
    }
    const flourish = this.isFlourish(t) && this.flourishCount() < FLOURISH.maxPerTurn;
    const extra = { t, key, flourish };
    this.extras.push(extra);
    return { kind: flourish ? 'flourish' : 'stray', extra };
  }

  isFlourish(t) {
    const steps = (t - this.gridOrigin) / this.stepDur;
    const slot = Math.round(steps);
    if (Math.abs(steps - slot) * this.stepDur > FLOURISH.gridTolerance) return false;
    for (const n of this.notes) {
      if (Math.abs(t - n.time) < FLOURISH.clearance) return false;
    }
    // Only one flourish per grid slot.
    for (const e of this.extras) {
      if (e.flourish && Math.round((e.t - this.gridOrigin) / this.stepDur) === slot) return false;
    }
    return true;
  }

  flourishCount() {
    return this.extras.reduce((c, e) => c + (e.flourish ? 1 : 0), 0);
  }

  /** Marks notes whose window has fully passed as missed. Returns the newly missed notes. */
  expire(now) {
    const out = [];
    for (const n of this.notes) {
      if (!n.result && now > n.time + this.w.ok) {
        n.result = { grade: 'miss', dt: null, t: null };
        out.push(n);
      }
    }
    return out;
  }

  get complete() {
    return this.notes.every((n) => n.result);
  }

  /** Running score so far (used for the live HUD). */
  runningScore() {
    return this.summary().score;
  }

  summary() {
    const counts = { perfect: 0, great: 0, ok: 0, miss: 0 };
    let notePoints = 0;
    for (const n of this.notes) {
      if (!n.result) continue;
      counts[n.result.grade] += 1;
      notePoints += POINTS[n.result.grade];
    }
    const maxPoints = this.notes.length * POINTS.perfect;
    const flourishes = this.flourishCount();
    const strays = this.extras.length - flourishes;
    const penalized = Math.max(0, notePoints - STRAY_PENALTY * strays);
    const accuracy = maxPoints ? penalized / maxPoints : 1;
    const stylePoints = flourishes * FLOURISH.points;
    return {
      counts, notePoints, maxPoints, strays, flourishes,
      penalized, accuracy, stylePoints, score: penalized + stylePoints,
    };
  }
}

/**
 * How the vibe meter moves after a finished player turn.
 * Reaching ON FIRE needs a great turn: 92%+ accuracy, or 80%+ with at least one flourish.
 * Three bad turns in a row from the start (SOLID → SHAKY → LOST → fail) ends the song.
 */
export function nextTier(tier, accuracy, flourishes = 0) {
  let t = tier;
  let failed = false;
  if (accuracy >= 0.8) {
    t = Math.min(3, tier + 1);
    if (tier < 3 && t === 3 && !(accuracy >= 0.92 || flourishes > 0)) t = 2;
  } else if (accuracy >= 0.5) {
    if (tier === 3) t = 2;
  } else {
    if (tier === 0) failed = true;
    t = Math.max(0, tier - 1);
  }
  return { tier: t, failed };
}

export function gradeLetter(pct) {
  if (pct >= 0.95) return 'S';
  if (pct >= 0.85) return 'A';
  if (pct >= 0.7) return 'B';
  if (pct >= 0.5) return 'C';
  return 'D';
}

/** Combine finished turn summaries into final results. */
export function combineResults(summaries) {
  const counts = { perfect: 0, great: 0, ok: 0, miss: 0 };
  let max = 0, pen = 0, style = 0, strays = 0, flourishes = 0;
  for (const s of summaries) {
    for (const k of Object.keys(counts)) counts[k] += s.counts[k];
    max += s.maxPoints;
    pen += s.penalized;
    style += s.stylePoints;
    strays += s.strays;
    flourishes += s.flourishes;
  }
  const pct = max ? pen / max : 0;
  return { counts, pct, grade: gradeLetter(pct), score: pen + style, stylePoints: style, strays, flourishes };
}
