import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TurnJudge, WINDOWS, gradeFor, nextTier, gradeLetter, combineResults, FLOURISH,
} from '../src/judge.js';

const step = 0.15625; // a 16th note at 96 BPM
const notes = [
  { time: 1.0, key: 'L', word: 'TICK' },
  { time: 1.625, key: 'R', word: 'TOCK' },
  { time: 2.25, key: 'L', word: 'TICK' },
];
const mk = () => new TurnJudge(notes, { stepDur: step, gridOrigin: 0 });

test('gradeFor uses the timing windows', () => {
  assert.equal(gradeFor(0), 'perfect');
  assert.equal(gradeFor(WINDOWS.perfect), 'perfect');
  assert.equal(gradeFor(WINDOWS.perfect + 0.001), 'great');
  assert.equal(gradeFor(WINDOWS.ok), 'ok');
  assert.equal(gradeFor(WINDOWS.ok + 0.001), 'miss');
});

test('perfect play scores 100% accuracy', () => {
  const j = mk();
  for (const n of notes) assert.equal(j.press(n.time, n.key).grade, 'perfect');
  j.expire(10);
  const s = j.summary();
  assert.equal(s.accuracy, 1);
  assert.equal(s.counts.perfect, 3);
  assert.equal(s.strays, 0);
});

test('late press is graded by distance', () => {
  const j = mk();
  const r = j.press(1.06, 'L');
  assert.equal(r.kind, 'hit');
  assert.equal(r.grade, 'great');
  assert.ok(Math.abs(r.dt - 0.06) < 1e-9);
});

test('wrong button is a stray and the note is missed after its window', () => {
  const j = mk();
  assert.equal(j.press(1.0 + 0.01, 'R').kind, 'stray');
  assert.deepEqual(j.expire(1.0 + WINDOWS.ok - 0.001), []);
  const missed = j.expire(1.0 + WINDOWS.ok + 0.001);
  assert.equal(missed.length, 1);
  assert.equal(missed[0].result.grade, 'miss');
});

test('a note can only be hit once', () => {
  const j = mk();
  assert.equal(j.press(1.0, 'L').kind, 'hit');
  assert.notEqual(j.press(1.02, 'L').kind, 'hit');
});

test('on-grid extra press away from notes is a flourish, capped per turn', () => {
  const j = new TurnJudge([{ time: 0, key: 'L' }], { stepDur: step, gridOrigin: 0 });
  let flourishes = 0;
  for (let i = 4; i < 4 + FLOURISH.maxPerTurn + 2; i++) {
    if (j.press(i * step + 0.005, 'U').kind === 'flourish') flourishes++;
  }
  assert.equal(flourishes, FLOURISH.maxPerTurn);
  const s = j.summary();
  assert.equal(s.flourishes, FLOURISH.maxPerTurn);
  assert.equal(s.strays, 2);
});

test('off-grid extra press is a stray', () => {
  const j = mk();
  assert.equal(j.press(3.0 + step / 2, 'U').kind, 'stray');
});

test('strays reduce accuracy but never below zero', () => {
  const j = mk();
  for (let i = 0; i < 30; i++) j.press(5 + i * 0.07 + 0.033, 'D');
  j.expire(100);
  assert.equal(j.summary().accuracy, 0);
});

test('vibe tiers move as designed', () => {
  assert.deepEqual(nextTier(2, 0.95), { tier: 3, failed: false });
  assert.deepEqual(nextTier(2, 0.85), { tier: 2, failed: false }, 'needs 92% or a flourish for ON FIRE');
  assert.deepEqual(nextTier(2, 0.85, 1), { tier: 3, failed: false });
  assert.deepEqual(nextTier(3, 0.85), { tier: 3, failed: false });
  assert.deepEqual(nextTier(3, 0.6), { tier: 2, failed: false });
  assert.deepEqual(nextTier(1, 0.6), { tier: 1, failed: false });
  assert.deepEqual(nextTier(1, 0.9), { tier: 2, failed: false });
  assert.deepEqual(nextTier(2, 0.2), { tier: 1, failed: false });
  assert.deepEqual(nextTier(0, 0.2), { tier: 0, failed: true });
});

test('letter grades', () => {
  assert.equal(gradeLetter(1), 'S');
  assert.equal(gradeLetter(0.9), 'A');
  assert.equal(gradeLetter(0.75), 'B');
  assert.equal(gradeLetter(0.55), 'C');
  assert.equal(gradeLetter(0.1), 'D');
});

test('combineResults sums turns', () => {
  const a = mk();
  for (const n of notes) a.press(n.time, n.key);
  const b = mk();
  b.expire(100);
  const r = combineResults([a.summary(), b.summary()]);
  assert.equal(r.pct, 0.5);
  assert.equal(r.counts.perfect, 3);
  assert.equal(r.counts.miss, 3);
  assert.equal(r.grade, 'C');
});
