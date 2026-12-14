// Turns a song definition into a timeline of alternating teacher / player turns.
// Pure: no DOM or audio, tested in tests/chart.test.mjs.
import { KEYS } from './keys.js';

/**
 * Song phrases are written as compact arrays: [beatOffset, key, word, pitchOffset?].
 * A word ending in "-" or "~" is joined to the next one in speech bubbles (see joinWords).
 */
export function parseNotes(phrase) {
  return phrase.notes.map(([offset, key, word, pitch]) => ({
    offset, key, word: word ?? '', pitch: pitch ?? 0,
  }));
}

export function buildTimeline(song, { maxPhrases = 0 } = {}) {
  const phrases = maxPhrases > 0 ? song.phrases.slice(0, maxPhrases) : song.phrases;
  const spb = 60 / song.bpm;
  const turns = [];
  let beat = song.countInBeats;
  phrases.forEach((phrase, i) => {
    const len = phrase.bars * 4;
    const base = parseNotes(phrase);
    // How long each syllable rings: up to the next syllable, within limits.
    base.forEach((n, j) => {
      const nextOffset = j + 1 < base.length ? base[j + 1].offset : len;
      n.durBeats = Math.min(0.9, Math.max(0.2, (nextOffset - n.offset) * 0.85));
    });
    for (const type of ['teacher', 'player']) {
      turns.push({
        type, phrase: i, startBeat: beat, endBeat: beat + len, lengthBeats: len,
        notes: base.map((n) => ({ ...n, beat: beat + n.offset })),
      });
      beat += len;
    }
  });
  return {
    spb,
    turns,
    countInBeats: song.countInBeats,
    outroStart: beat,
    totalBeats: beat + song.outroBeats,
    phraseCount: phrases.length,
  };
}

/**
 * Joins syllables for speech bubbles.
 * A trailing "-" glues to the next syllable: ["WA-", "TER", "IT"] -> "WATER IT".
 * A trailing "~" glues with a visible hyphen: ["TICK~", "A~", "TOCK"] -> "TICK-A-TOCK".
 */
export function joinWords(words) {
  let out = '';
  let glue = null;
  for (const w of words) {
    if (!w) continue;
    const last = w[w.length - 1];
    const cont = last === '-' || last === '~' ? last : null;
    const clean = cont ? w.slice(0, -1) : w;
    if (out) out += glue === '-' ? '' : glue === '~' ? '-' : ' ';
    out += clean;
    glue = cont;
  }
  return out;
}

/** How a single syllable is shown under its note: "WA-" -> "WA-", "TICK~" -> "TICK-". */
export function displayWord(w) {
  return w.endsWith('~') ? w.slice(0, -1) + '-' : w;
}

/** Returns a list of problems with a song definition (empty if it's fine). */
export function validateSong(song) {
  const errs = [];
  const req = ['id', 'stage', 'title', 'teacher', 'teacherId', 'scene', 'bpm', 'countInBeats', 'outroBeats', 'voices', 'phrases', 'music'];
  for (const k of req) if (song[k] === undefined) errs.push(`missing ${k}`);
  if (!(song.bpm >= 60 && song.bpm <= 200)) errs.push(`bpm out of range: ${song.bpm}`);
  if (song.countInBeats % 4 !== 0) errs.push('countInBeats must be whole bars');
  (song.phrases || []).forEach((p, i) => {
    if (!(p.bars >= 1 && p.bars <= 4)) errs.push(`phrase ${i}: bars must be 1-4`);
    if (!p.notes || !p.notes.length) errs.push(`phrase ${i}: no notes`);
    let prev = -1;
    for (const n of p.notes || []) {
      const [off, key, word] = n;
      if (!(off >= 0 && off < p.bars * 4)) errs.push(`phrase ${i}: note at ${off} outside phrase`);
      if (off <= prev) errs.push(`phrase ${i}: notes not strictly increasing at ${off}`);
      if (Math.abs(off * 4 - Math.round(off * 4)) > 1e-9) errs.push(`phrase ${i}: note ${off} not on 16th grid`);
      if (!KEYS.includes(key)) errs.push(`phrase ${i}: bad key ${key}`);
      if (typeof word !== 'string' || !word) errs.push(`phrase ${i}: note at ${off} has no word`);
      prev = off;
    }
  });
  return errs;
}
