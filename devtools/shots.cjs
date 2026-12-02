// Neon Rush screenshot capture (written for this build). Loads each staged
// scene from shots.json (?shot=NAME&seed=7) and saves a 1280x800 JPEG.
const { chromium } = require('/home/hatch/workspace/pwtest2/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');

const OUT = '/home/hatch/workspace/more-bounties/racing-game-rebuild/screenshots';
const SHOTS = JSON.parse(fs.readFileSync('/home/hatch/workspace/more-bounties/racing-game-rebuild/shots.json', 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e)));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  for (const s of SHOTS) {
    await page.goto('http://localhost:8081/index.html' + s.query, { waitUntil: 'load' });
    await sleep(1500);
    const target = path.join(OUT, s.name);
    await page.screenshot({ path: target, type: 'jpeg', quality: 88 });
    const st = fs.statSync(target);
    console.log(s.name, st.size, 'bytes', st.size <= 262144 ? 'OK (<256KiB)' : 'TOO BIG');
  }
  await browser.close();
  console.log('done');
})().catch((e) => {
  console.error('SHOT CRASH:', e);
  process.exit(1);
});
