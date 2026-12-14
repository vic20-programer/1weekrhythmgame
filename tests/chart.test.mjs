import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline, validateSong, joinWords } from '../src/chart.js';
import { SONGS } from '../src/songs/index.js';

for (const song of SONGS) {
  test(`song "${song.id}" is valid`, () => {
    assert.deepEqual(validateSong(song), []);
  });

  test(`song "${song.id}" builds alternating teacher/player turns`, () => {
    const tl = buildTimeline(song);
    assert.equal(tl.turns.length, song.phrases.length * 2);
    tl.turns.forEach((t, i) => {
      assert.equal(t.type, i % 2 === 0 ? 'teacher' : 'player');
      for (const n of t.notes) assert.ok(n.beat >= t.startBeat && n.beat < t.endBeat);
    });
    const lengthSec = tl.totalBeats * tl.spb;
    assert.ok(lengthSec > 30 && lengthSec < 240, `song length ${lengthSec}s`);
  });

  test(`song "${song.id}" can be truncated for quick tests`, () => {
    const tl = buildTimeline(song, { maxPhrases: 2 });
    assert.equal(tl.turns.length, 4);
    assert.equal(tl.phraseCount, 2);
  });
}

test('validateSong catches broken charts', () => {
  const bad = {
    id: 'x', stage: 9, title: 'x', teacher: 'x', teacherId: 'x', scene: 'x', voices: {}, bpm: 100, countInBeats: 8, outroBeats: 4, music: {},
    phrases: [{ bars: 1, notes: [[1, 'L', 'A'], [0.5, 'Q', 'B'], [4, 'R', 'C'], [0.3, 'L', '']] }],
  };
  const errs = validateSong(bad);
  assert.ok(errs.some((e) => e.includes('bad key')));
  assert.ok(errs.some((e) => e.includes('outside phrase')));
  assert.ok(errs.some((e) => e.includes('16th grid')));
  assert.ok(errs.some((e) => e.includes('not strictly increasing')));
});

test('joinWords glues hyphenated syllables', () => {
  assert.equal(joinWords(['WA-', 'TER', 'IT', 'SLOW']), 'WATER IT SLOW');
  assert.equal(joinWords(['TICK~', 'A~', 'TOCK', 'BOOM']), 'TICK-A-TOCK BOOM');
  assert.equal(joinWords([]), '');
});

test('every song has a registered teacher drawing and scene', async () => {
  // characters.js / scene.js only touch the canvas when called, so importing them in Node is fine.
  const { TEACHERS } = await import('../src/characters.js');
  const { SCENES } = await import('../src/scene.js');
  for (const song of SONGS) {
    assert.ok(TEACHERS[song.teacherId], `no teacher drawing for ${song.teacherId}`);
    assert.ok(SCENES[song.scene], `no scene for ${song.scene}`);
  }
});

test('song ids and stage numbers are unique', () => {
  assert.equal(new Set(SONGS.map((s) => s.id)).size, SONGS.length);
  assert.equal(new Set(SONGS.map((s) => s.stage)).size, SONGS.length);
});
