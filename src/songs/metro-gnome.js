// Stage 1 — "Plant the Beat"
// Teacher: Metro-Gnome, a garden gnome whose hat is a ticking metronome.
// Lesson: keep time. Everything here (lyrics, melody, groove) is original to this project.
//
// Note format: [beatOffsetInPhrase, key, word, pitchOffsetInSemitones?]
// Keys: L ◀  D ▼  U ▲  R ▶. Offsets are in beats (0.5 = eighth note, 0.25 = sixteenth).

export default {
  id: 'metro-gnome',
  stage: 1,
  title: 'Plant the Beat',
  teacher: 'Metro-Gnome',
  teacherId: 'metro-gnome', // drawing in src/characters.js TEACHERS
  location: 'The Midnight Garden',
  scene: 'garden', // background in src/scene.js SCENES
  bpm: 96,
  countInBeats: 8,
  outroBeats: 8,

  voices: { teacherBase: 50, cassBase: 62 }, // MIDI: D3 and D4

  // Speech-bubble lines that aren't part of the call-and-response (beats are absolute).
  talk: [
    { beat: 0, text: 'Psst! Little tape!' },
    { beat: 2, text: 'I say it... you SAY IT BACK!' },
  ],
  countIn: [[4, 'ONE'], [5, 'TWO'], [6, 'THREE'], [7, 'FOUR']],
  outroTalk: 'Now THAT is a track. Keep growing, kid!',

  music: {
    progression: [
      { name: 'Dm9', bass: 38, chord: [53, 57, 60, 64] },
      { name: 'G13', bass: 43, chord: [53, 59, 64] },
      { name: 'Cmaj9', bass: 36, chord: [52, 55, 59, 62] },
      { name: 'Am9', bass: 45, chord: [55, 59, 60, 64] },
    ],
    // 16 steps per bar. x = hit, g = ghost note, o = open hat.
    kick:  'x.....x...x.....',
    snare: '....x......g..x.',
    hat:   'x.x.x.x.x.x.x.o.',
    // [step, semitones above root, length in steps]
    bass: [[0, 0, 3], [3, 0, 2], [6, 12, 2], [8, 0, 2], [11, 7, 2], [14, 0, 2]],
    // [step, length in steps, velocity]
    chords: [[0, 5, 0.9], [10, 3, 0.6]],
  },

  phrases: [
    // A — quarter notes
    { bars: 1, notes: [[0, 'L', 'TICK'], [1, 'R', 'TOCK'], [2, 'L', 'TICK'], [3, 'R', 'TOCK']] },
    { bars: 1, notes: [[0, 'D', 'PLANT'], [1, 'D', 'THE'], [2, 'U', 'BEAT']] },
    { bars: 1, notes: [[0, 'L', 'WA-'], [0.5, 'L', 'TER'], [1, 'R', 'IT'], [2, 'D', 'SLOW']] },
    { bars: 1, notes: [[0, 'U', 'GROW'], [1, 'U', 'GROW'], [2, 'U', 'GROW', 2], [3, 'R', 'GO!']] },
    // B — eighth notes
    { bars: 1, notes: [[0, 'L', 'LEFT'], [1, 'R', 'RIGHT'], [2, 'L', 'LEFT'], [2.5, 'L', 'LEFT'], [3, 'R', 'RIGHT']] },
    { bars: 1, notes: [[0, 'D', 'ROOTS'], [0.5, 'D', 'GO'], [1, 'D', 'DOWN', -2], [2, 'U', 'LEAVES'], [2.5, 'U', 'GO'], [3, 'U', 'UP', 2]] },
    { bars: 1, notes: [[0, 'L', "DON'T"], [1, 'L', 'RUSH'], [2, 'R', "DON'T"], [3, 'R', 'DRAG']] },
    { bars: 1, notes: [[0, 'D', 'STAY'], [0.5, 'D', 'IN'], [1, 'U', 'THE'], [2, 'R', 'POCK-'], [2.5, 'R', 'ET']] },
    // C — syncopation and sixteenths
    { bars: 1, notes: [[0, 'L', 'SWING'], [0.75, 'L', 'LIKE'], [1.5, 'R', 'MY'], [2, 'U', 'PEN-'], [2.5, 'D', 'DU-'], [3, 'R', 'LUM']] },
    { bars: 1, notes: [[0, 'L', 'TICK~'], [0.25, 'L', 'A~'], [0.5, 'R', 'TOCK'], [1.5, 'L', 'TICK~'], [1.75, 'L', 'A~'], [2, 'R', 'TOCK'], [3, 'D', 'BOOM', -2]] },
    { bars: 1, notes: [[0, 'D', 'DIG'], [0.5, 'D', 'DIG'], [1, 'D', 'DIG'], [2, 'U', 'SPROUT'], [3, 'U', 'OUT', 2]] },
    { bars: 1, notes: [[0, 'R', 'ONE'], [0.5, 'R', 'MORE'], [1, 'L', 'TIME'], [2, 'L', 'WITH'], [2.5, 'U', 'FEEL-'], [3, 'U', 'ING', 2]] },
    // D — two-bar finale
    { bars: 2, notes: [[0, 'L', 'NOW'], [1, 'L', "YOU'RE"], [1.5, 'D', 'RE-'], [2, 'D', 'CORD-'], [2.5, 'D', 'ING'], [3, 'U', 'YOUR'], [4, 'R', 'VER-'], [4.5, 'R', 'Y'], [5, 'U', 'OWN'], [6, 'R', 'SONG', 2]] },
    { bars: 2, notes: [[0, 'U', 'PRESS'], [1, 'U', 'PLAY'], [2, 'L', 'CASS'], [3, 'R', 'YOU'], [3.5, 'R', "CAN'T"], [4, 'D', 'GO'], [5, 'D', 'WRONG', -2], [6, 'U', 'YEAH!', 5]] },
  ],
};
