// Neon Rush soak tests (written for this build). Auto-play soaks in the
// real game: 60 seconds (at least one full lap, no errors) and 180 seconds
// (the auto-driven player completes the full 3-lap race, no errors).
// Usage: node soak.cjs 60 | node soak.cjs 180
const { chromium } = require('/home/hatch/workspace/pwtest2/node_modules/playwright-core');

const SECONDS = Number(process.argv[2] || 60);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const errors = [];
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => errors.push('failed request: ' + r.url()));

  await page.goto('http://localhost:8081/index.html?autoplay=1', { waitUntil: 'load' });
  await sleep(500);
  await page.keyboard.press('Enter');
  const start = Date.now();
  let lastLap = 1;
  let lastState = '';
  while (Date.now() - start < SECONDS * 1000) {
    await sleep(2000);
    const snap = await page.evaluate(() => ({
      state: window.__game.state,
      lap: window.__game.player.lap,
      raceTime: window.__game.raceTime,
      speed: window.__game.player.speed,
      finished: window.__game.player.finished,
    }));
    if (snap.lap !== lastLap || snap.state !== lastState) {
      console.log(`t=${((Date.now() - start) / 1000).toFixed(0)}s state=${snap.state} lap=${snap.lap} raceTime=${snap.raceTime.toFixed(1)} speed=${snap.speed.toFixed(0)}`);
      lastLap = snap.lap;
      lastState = snap.state;
    }
    if (snap.state === 'results') break;
  }
  const final = await page.evaluate(() => ({
    state: window.__game.state,
    lap: window.__game.player.lap,
    finished: window.__game.player.finished,
    raceTime: window.__game.raceTime,
    results: window.__game.results
      ? window.__game.results.order.map((c) => c.name)
      : null,
  }));
  console.log('FINAL', JSON.stringify(final));
  console.log('ERRORS', errors.length === 0 ? 'none' : errors.join(' | '));
  await browser.close();
  let ok = errors.length === 0;
  if (SECONDS <= 60) {
    ok = ok && final.lap >= 2;
    console.log(ok ? `SOAK ${SECONDS}s PASS: at least one full lap` : `SOAK ${SECONDS}s FAIL`);
  } else {
    ok = ok && final.state === 'results' && final.finished === true;
    console.log(ok ? `SOAK ${SECONDS}s PASS: full 3-lap race completed` : `SOAK ${SECONDS}s FAIL`);
  }
  if (!ok) process.exitCode = 1;
}

main().catch((e) => {
  console.error('SOAK CRASH:', e);
  process.exit(1);
});
