// Neon Rush play-test (written for this build). Drives the real game in
// headless Chromium and checks every item in the spec's Testing section.
const { chromium } = require('/home/hatch/workspace/pwtest2/node_modules/playwright-core');

const BASE = 'http://localhost:8081/index.html';
const results = [];
const errors = [];
const failedRequests = [];
const externalRequests = [];

function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(page, fn, timeoutMs, label) {
  const start = Date.now();
  for (;;) {
    if (await page.evaluate(fn)) return true;
    if (Date.now() - start > timeoutMs) throw new Error(`timeout waiting for ${label}`);
    await sleep(120);
  }
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => failedRequests.push(r.url()));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('http://localhost:8081') && !u.startsWith('data:')) externalRequests.push(u);
  });

  await page.goto(BASE, { waitUntil: 'load' });
  await sleep(600);

  const g = (fn, arg) => page.evaluate(fn, arg);
  const L = await g(() => window.__game.debug.trackLength());

  // 1. Title shows on load.
  check('title shows on load', (await g(() => window.__game.state)) === 'title');

  // 2. ENTER starts the countdown.
  await page.keyboard.press('Enter');
  await sleep(300);
  check('ENTER starts countdown', (await g(() => window.__game.state)) === 'countdown');

  // 3. Countdown runs and cars hold still before GO.
  const x0 = await g(() => window.__game.player.x);
  const y0 = await g(() => window.__game.player.y);
  await page.keyboard.down('ArrowUp');
  await sleep(1000);
  await page.keyboard.up('ArrowUp');
  const x1 = await g(() => window.__game.player.x);
  const y1 = await g(() => window.__game.player.y);
  const heldStill = Math.hypot(x1 - x0, y1 - y0) < 1;
  check('cars hold still during countdown', heldStill, `moved ${Math.hypot(x1 - x0, y1 - y0).toFixed(2)}px`);
  await waitFor(page, () => window.__game.state === 'race', 5000, 'GO');
  check('countdown reaches GO / race', true);

  // 4. UP accelerates and the car moves (wrap-aware: s wraps at the line).
  const s0 = await g(() => window.__game.player.s);
  await page.keyboard.down('ArrowUp');
  await sleep(1200);
  const speed = await g(() => window.__game.player.speed);
  const s1 = await g(() => window.__game.player.s);
  const moved = (s1 - s0 + L) % L;
  check('UP accelerates and car moves', speed > 100 && moved > 100, `speed ${speed.toFixed(0)}, moved ${moved.toFixed(0)}px`);

  // 5. Steering turns the car.
  const a0 = await g(() => window.__game.player.angle);
  await page.keyboard.down('ArrowLeft');
  await sleep(800);
  await page.keyboard.up('ArrowLeft');
  const a1 = await g(() => window.__game.player.angle);
  check('steering turns the car', Math.abs(a1 - a0) > 0.15, `angle ${a0.toFixed(2)} -> ${a1.toFixed(2)}`);
  await page.keyboard.up('ArrowUp');

  // 6. SPACE drifts with smoke (from a straight, polling during the hold).
  await g((L2) => window.__game.debug.teleportPlayer(0.02 * L2, { lateral: 0 }), L);
  await page.keyboard.down('ArrowUp');
  await sleep(1200);
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('Space');
  let driftSeen = false;
  let smokeSeen = 0;
  for (let i = 0; i < 10; i += 1) {
    await sleep(100);
    const snap = await g(() => ({ d: window.__game.player.drifting, s: window.__game.smoke.length }));
    if (snap.d) driftSeen = true;
    smokeSeen = Math.max(smokeSeen, snap.s);
    if (driftSeen && smokeSeen > 0) break;
  }
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('ArrowUp');
  check('SPACE drifts with smoke', driftSeen && smokeSeen > 0, `drifting seen=${driftSeen}, smoke=${smokeSeen}`);

  // 7. A boost pad raises speed.
  const padS = await g(() => window.__game.debug.boostPadS(0));
  await g((s) => window.__game.debug.teleportPlayer(s, { lateral: 0 }), padS - 150);
  await page.keyboard.down('ArrowUp');
  let maxSpeed = 0;
  let boosts = 0;
  for (let i = 0; i < 16; i += 1) {
    await sleep(120);
    const sp = await g(() => window.__game.player.speed);
    maxSpeed = Math.max(maxSpeed, sp);
    boosts = await g(() => window.__game.player.boosts);
    if (boosts > 0 && sp > 560) break;
  }
  await page.keyboard.up('ArrowUp');
  check('boost pad raises speed', maxSpeed > 560 && boosts >= 1, `max speed ${maxSpeed.toFixed(0)}, boosts ${boosts}`);

  // 8. An oil slick spins the car.
  const oilS = await g(() => window.__game.debug.oilSlickS(0));
  await g((s) => window.__game.debug.teleportPlayer(s, { lateral: 28 }), oilS - 120);
  await page.keyboard.down('ArrowUp');
  let spun = false;
  for (let i = 0; i < 20; i += 1) {
    await sleep(120);
    spun = await g(() => window.__game.player.spins > 0 || window.__game.player.spinTimer > 0);
    if (spun) break;
  }
  await page.keyboard.up('ArrowUp');
  check('oil slick spins the car', spun);

  // 9. Gates advance in order and the lap counts at the line.
  const gate2 = await g(() => window.__game.debug.gateS(2));
  await g((s) => window.__game.debug.teleportPlayer(s, { nextGate: 2 }), gate2 - 40);
  await page.keyboard.down('ArrowUp');
  await sleep(1200);
  await page.keyboard.up('ArrowUp');
  const nextGate = await g(() => window.__game.player.nextGate);
  check('gate advances in order', nextGate >= 3, `nextGate=${nextGate} (crossed gates 2 and 3 in 1.2s)`);
  // Lap: teleport to just before the line on lap 3 with all gates passed.
  await g((L2) => window.__game.debug.teleportPlayer(L2 - 60, { lap: 3, nextGate: 12 }), L);
  await page.keyboard.down('ArrowUp');
  await waitFor(page, () => window.__game.state === 'results', 8000, 'results screen');
  await page.keyboard.up('ArrowUp');
  check('results screen appears after 3 laps', true);
  const orderLen = await g(() => window.__game.results.order.length);
  const total = await g(() => window.__game.results.totalTime);
  check('results show finishing order of 4', orderLen === 4, `order=${orderLen}, total=${total.toFixed(1)}s`);

  // 10. Position updates as AI cars are passed: restart, then mid-track
  // puts the player first (AI are still near the line), just past the
  // line puts the player last. Wait until the AI have had a full second
  // of racing before the second teleport: with per-car acceleration
  // (v3 garage) the slowest AI is still under 100 px at 0.7 s, which
  // made the old timing knife-edge.
  await page.keyboard.press('KeyR');
  await waitFor(page, () => window.__game.state === 'race', 6000, 'race after R');
  await g((L2) => window.__game.debug.teleportPlayer(0.5 * L2, { lateral: 0 }), L);
  await sleep(300);
  const posMid = await g(() => window.__game.debug.position());
  await waitFor(page, () => window.__game.raceTime >= 1.2, 6000, 'raceTime 1.2s');
  await g((L2) => window.__game.debug.teleportPlayer(100, { lateral: 0 }), L);
  await sleep(300);
  const posBack = await g(() => window.__game.debug.position());
  check('position updates when passing AI', posMid === 1 && posBack >= 3, `mid-track P${posMid}, back P${posBack}`);

  // 11. Minimap draws four dots.
  const dots = await g(() => window.__game.minimapDots);
  check('minimap draws four dots', dots === 4, `dots=${dots}`);

  // 12. R restarts instantly with a clean state.
  await page.keyboard.press('KeyR');
  await sleep(400);
  const st = await g(() => window.__game.state);
  const lap = await g(() => window.__game.player.lap);
  const rt = await g(() => window.__game.raceTime);
  check('R restarts instantly with clean state', (st === 'countdown' || st === 'race') && lap === 1 && rt < 1, `state=${st}, lap=${lap}, t=${rt.toFixed(2)}`);

  // 13. P pauses and resumes.
  await waitFor(page, () => window.__game.state === 'race', 6000, 'race for pause test');
  await page.keyboard.press('KeyP');
  await sleep(300);
  const paused = (await g(() => window.__game.state)) === 'paused';
  await page.keyboard.press('KeyP');
  await sleep(300);
  const resumed = (await g(() => window.__game.state)) === 'race';
  check('P pauses and resumes', paused && resumed, `paused=${paused}, resumed=${resumed}`);

  // 14. No errors, no failed or external requests.
  check('no console/page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  check('no failed requests', failedRequests.length === 0, failedRequests.join(', '));
  check('no external requests', externalRequests.length === 0, externalRequests.join(', '));

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error('PLAY-TEST CRASH:', e);
  process.exit(1);
});
