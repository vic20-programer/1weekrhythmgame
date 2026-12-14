// The four "syllable" buttons. On-screen order is left, down, up, right.
// `semis` is the pitch (in semitones) each button adds to a singer's base note,
// so every button also has its own "voice".

export const KEYS = ['L', 'D', 'U', 'R'];

export const KEY_INFO = {
  L: { name: 'left',  color: '#ff5fa2', dark: '#8f1d55', angle: Math.PI,      semis: 0,  hint: 'D / ←' },
  D: { name: 'down',  color: '#38d6ff', dark: '#0d6a8a', angle: Math.PI / 2,  semis: -5, hint: 'F / ↓' },
  U: { name: 'up',    color: '#ffd23f', dark: '#8f6a00', angle: -Math.PI / 2, semis: 7,  hint: 'J / ↑' },
  R: { name: 'right', color: '#5dff8f', dark: '#14823a', angle: 0,            semis: 3,  hint: 'K / →' },
};

export const KEYMAP = {
  ArrowLeft: 'L', KeyD: 'L',
  ArrowDown: 'D', KeyF: 'D',
  ArrowUp: 'U', KeyJ: 'U',
  ArrowRight: 'R', KeyK: 'R',
};
