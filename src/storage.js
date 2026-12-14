// Settings and best scores, kept only in this browser's localStorage. Nothing is sent anywhere.
const KEY = 'say-it-back:v1';
const DEFAULTS = { settings: { inputOffsetMs: 0, volume: 0.8 }, best: {} };

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const d = raw ? JSON.parse(raw) : {};
    return {
      settings: { ...DEFAULTS.settings, ...(d.settings || {}) },
      best: { ...(d.best || {}) },
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* private mode etc. */ }
}

/** Stores a result if it's a new best. Only full, real (non-autoplay) clears count. */
export function recordResult(data, res) {
  if (res.failed || res.autoplay || !res.full) return false;
  const prev = data.best[res.songId];
  if (prev && prev.score >= res.score) return false;
  data.best[res.songId] = { score: res.score, grade: res.grade, pct: res.pct };
  save(data);
  return true;
}
