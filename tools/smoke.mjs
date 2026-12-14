// Browser smoke test: loads the game in headless Chromium, checks the title screen renders
// without errors, then autoplays a short slice of every stage and expects an S grade.
// Usage: node tools/smoke.mjs [screenshotDir]
// Needs Playwright with Chromium available (npm i -D playwright && npx playwright install chromium).
import { startServer } from './serve.mjs';
import { SONGS } from '../src/songs/index.js';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  const { createRequire } = await import('node:module');
  ({ chromium } = createRequire(import.meta.url)('playwright'));
}

const shotDir = process.argv[2] || null;
const port = 8000 + Math.floor(Math.random() * 900);
const server = await startServer(port);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const errors = [];
let failed = false;

async function newPage() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  return page;
}

try {
  // 1. Title screen + every menu screen renders
  const page = await newPage();
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.__sib && window.__sib.screen === 'title');
  await page.waitForTimeout(500);
  if (shotDir) await page.screenshot({ path: `${shotDir}/title.png` });
  for (const [key, name] of [['Enter', 'select'], ['Escape', 'title']]) {
    await page.keyboard.press(key);
    await page.waitForFunction((n) => window.__sib.screen === n, name);
    await page.waitForTimeout(250);
    if (shotDir) await page.screenshot({ path: `${shotDir}/${name}-nav.png` });
  }
  for (const [downs, name] of [[1, 'howto'], [2, 'calibrate'], [3, 'about']]) {
    for (let i = 0; i < downs; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForFunction((n) => window.__sib.screen === n, name);
    await page.waitForTimeout(400);
    if (shotDir) await page.screenshot({ path: `${shotDir}/${name}.png` });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__sib.screen === 'title');
  }
  await page.close();

  // 2. Autoplay the first two lines of every stage
  for (const song of SONGS) {
    const p = await newPage();
    await p.goto(`http://127.0.0.1:${port}/?autostart&autoplay&phrases=2&stage=${song.id}`);
    await p.waitForFunction(() => window.__sib && window.__sib.screen === 'play', null, { timeout: 10000 });
    const lineSec = (60 / song.bpm) * (song.countInBeats + 2 * 4 * 2 + 3);
    await p.waitForTimeout(lineSec * 1000 * 0.55);
    if (shotDir) await p.screenshot({ path: `${shotDir}/play-${song.id}.png` });
    await p.waitForFunction(() => window.__sib.screen === 'results', null, { timeout: 90000 });
    const res = await p.evaluate(() => window.__sib.results);
    if (shotDir) { await p.waitForTimeout(600); await p.screenshot({ path: `${shotDir}/results-${song.id}.png` }); }
    console.log(`${song.id}: grade ${res.grade}, ${Math.round(res.pct * 100)}%, score ${res.score}`, res.counts);
    if (res.grade !== 'S' || res.failed) { failed = true; console.error(`  expected an S grade with autoplay`); }
    await p.close();
  }

  // 3. Real input path: dispatch keyboard events on time (no autoplay) and check they're judged.
  {
    const song = SONGS[0];
    const p = await newPage();
    await p.goto(`http://127.0.0.1:${port}/?autostart&phrases=2&stage=${song.id}`);
    await p.waitForFunction(() => window.__sib && window.__sib.screen === 'play', null, { timeout: 10000 });
    await p.evaluate(() => {
      const game = window.__sib.game;
      const codes = { L: 'ArrowLeft', D: 'KeyF', U: 'ArrowUp', R: 'KeyK' };
      const tick = () => {
        // Re-aim every frame so timer drift doesn't accumulate.
        const now = game.audio.nowAt();
        for (const turn of game.turns) {
          if (turn.type !== 'player') continue;
          for (const n of turn.notes) {
            if (n.sent) continue;
            const ms = (n.time - now) * 1000;
            if (ms < 30) {
              n.sent = true;
              setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: codes[n.key], bubbles: true })), Math.max(0, ms));
            }
          }
        }
        if (window.__sib.screen === 'play') requestAnimationFrame(tick);
      };
      tick();
    });
    await p.waitForFunction(() => window.__sib.screen === 'results', null, { timeout: 90000 });
    const res = await p.evaluate(() => window.__sib.results);
    console.log(`keyboard input: grade ${res.grade}, ${Math.round(res.pct * 100)}%`, res.counts);
    if (res.counts.miss > 0 || res.pct < 0.85) { failed = true; console.error('  real key presses were not judged correctly'); }
    await p.close();
  }
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  server.close();
}

if (errors.length) {
  failed = true;
  console.error('Browser errors:\n' + errors.join('\n'));
}
console.log(failed ? 'SMOKE TEST FAILED' : 'smoke test passed');
process.exit(failed ? 1 : 0);
