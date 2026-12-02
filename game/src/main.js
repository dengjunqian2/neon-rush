// Neon Rush — the game object: title, countdown, race, pause and results
// states, the loop, lap and position tracking, wrong-way detection, the
// timer and best lap, drift and boost meters, particles, tyre marks and
// smoke, and the start and restart paths.
import { AI, BOOST, CAR, COLORS, DRIFT, RACE, SHOT_SEED, TRACK, VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { aiControl, autopilotControl, makeCar, separateCars, stepCar } from './cars.js';
import { Input } from './input.js';
import { makeRng } from './random.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { START_S, boostPads, gates, nearestOnTrack, oilSlicks, pointAt, trackLength } from './track.js';

const LAP_MS = 1000;

export function formatTime(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th'][n - 1] || `${n}th`;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = new Input();
  input.attach(canvas);
  const sound = new SoundBank();
  input.onFirstGesture = () => {
    if (sound.ensure()) sound.resume();
  };

  const game = {
    canvas,
    ctx,
    input,
    sound,
    state: 'title',
    rng: makeRng(SHOT_SEED),
    time: 0,
    raceTime: 0,
    countdownT: 0,
    lastCount: 4,
    cars: [],
    player: null,
    bestLap: null,
    lapStartTime: 0,
    toasts: [],
    banner: null,
    bannerT: 0,
    smoke: [],
    marks: [],
    wrongWay: false,
    wrongWayTime: 0,
    finalLapShown: false,
    graceTimer: 0,
    resultsTimer: 0,
    results: null,
    pausedFrom: 'race',
    muted: false,
    frozen: false,
    shotName: null,
    autoplay: false,
    minimapDots: 0,
    frame: 0,
    debug: null,
  };

  // ---- race setup -------------------------------------------------------
  function placeCar(car, s, lateral) {
    const p = pointAt(s);
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    car.x = p.x + nx * lateral;
    car.y = p.y + ny * lateral;
    car.angle = p.angle;
    car.speed = 0;
    car.slide = 0;
    car.s = ((s % trackLength) + trackLength) % trackLength;
    car.prevS = car.s;
    car.lap = 1;
    car.lapsDone = 0;
    car.startS = car.s;
    car.gridSlot = 0;
    car.nextGate = 1;
    car.progress = 0;
    car.finished = false;
    car.finishTime = 0;
    car.drifting = false;
    car.driftTime = 0;
    car.boostMeter = 0;
    car.boostTimer = 0;
    car.padCooldown = 0;
    car.spinTimer = 0;
    car.oilCooldown = 0;
    car.offTrack = false;
    car.boosts = 0;
    car.drifts = 0;
    car.spins = 0;
    car.wallHits = 0;
    car.mistakeTimer = 0;
    car.targetSpeed = 0;
  }

  function resetRace() {
    game.cars = [];
    const grid = [
      { name: 'YOU', color: COLORS.player, number: 1, isPlayer: true },
      { name: 'NOVA', color: COLORS.rivals[0], number: 2, aiPace: AI.paces[0], aiIndex: 0 },
      { name: 'AMBER', color: COLORS.rivals[1], number: 3, aiPace: AI.paces[1], aiIndex: 1 },
      { name: 'VOLT', color: COLORS.rivals[2], number: 4, aiPace: AI.paces[2], aiIndex: 2 },
    ];
    // Staggered grid just behind the start line, spaced so the cars do
    // not overlap at spawn: two columns, 30 px apart along the track and
    // 52 px apart sideways. Fast AI on pole, player in the second row.
    const slots = [
      { s: START_S - 40, lat: -26 },
      { s: START_S - 70, lat: 26 },
      { s: START_S - 100, lat: -26 },
      { s: START_S - 130, lat: 26 },
    ];
    // Grid order: fast AI on pole, then player, then the other two.
    const order = [1, 2, 0, 3];
    for (let i = 0; i < 4; i += 1) {
      const def = grid[order[i]];
      const car = makeCar(def);
      placeCar(car, slots[i].s, slots[i].lat);
      car.gridSlot = i;
      game.cars.push(car);
    }
    // Keep array order player-first for the HUD; grid is by start slot.
    game.cars.sort((a, b) => (a.isPlayer ? -1 : b.isPlayer ? 1 : 0));
    game.player = game.cars[0];
    game.raceTime = 0;
    game.lapStartTime = 0;
    game.toasts = [];
    game.banner = null;
    game.bannerT = 0;
    game.smoke = [];
    game.marks = [];
    game.wrongWay = false;
    game.wrongWayTime = 0;
    game.finalLapShown = false;
    game.graceTimer = 0;
    game.resultsTimer = 0;
    game.results = null;
    game.lastPos = 3;
    game.rng = makeRng(SHOT_SEED);
  }

  function startCountdown() {
    resetRace();
    game.state = 'countdown';
    game.countdownT = RACE.countdownSeconds;
    game.lastCount = 4;
    sound.click();
  }

  function showResults() {
    const finished = game.cars.filter((c) => c.finished).sort((a, b) => a.finishTime - b.finishTime);
    const racing = game.cars.filter((c) => !c.finished).sort((a, b) => b.progress - a.progress);
    const order = [...finished, ...racing];
    game.results = {
      order,
      totalTime: game.player.finished ? game.player.finishTime : game.raceTime,
      bestLap: game.bestLap,
      boosts: game.player.boosts,
      drifts: game.player.drifts,
      spins: game.player.spins,
    };
    game.state = 'results';
    sound.fanfare();
  }

  // ---- progress, gates, laps --------------------------------------------
  function crossedGates(car, oldS, newS) {
    // Only gates within 200 px ahead of the car can be crossed in one
    // frame (a car covers at most ~40 px per frame); anything further is
    // a nearest-point snap between two close legs of the track, not a
    // gate, and must not advance the lap count. Distances are modular,
    // so the start line (gate 0) and the loop wrap are handled alike.
    const crossed = [];
    const fwd = (newS - oldS + trackLength) % trackLength;
    if (fwd > 200) return crossed;
    for (let i = 0; i < TRACK.gates; i += 1) {
      const gs = gates[i].s;
      const d = (gs - oldS + trackLength) % trackLength;
      if (d > 0 && d <= fwd) crossed.push(i);
    }
    return crossed;
  }

  function updateProgress(car, dt) {
    const oldS = car.s;
    const near = nearestOnTrack(car.x, car.y, car.s);
    // Snap filter: a car covers at most ~40 px per frame, so a jump of
    // 150 px or more in either direction is the nearest point snapping
    // between two close legs of the track. Keep the old s this frame;
    // the next frame's hint pulls it back to the right leg.
    const fwd = (near.s - oldS + trackLength) % trackLength;
    if (fwd > 150 && fwd < trackLength - 150) return;
    car.prevS = oldS;
    car.s = near.s;
    // Progress accumulates the small forward step each frame, so it is
    // continuous across the line: a car that has crossed the line is
    // ahead of one that has not, even though its raw s wrapped back to
    // near zero. (Deriving it from s alone breaks past halfway round
    // the lap, where a signed offset would read a mid-lap car as being
    // behind the start.)
    const step = (car.s - oldS + trackLength) % trackLength;
    car.progress += step > trackLength / 2 ? step - trackLength : step;
    if (car.finished) return;
    for (const g of crossedGates(car, oldS, car.s)) {
      if (g === car.nextGate) {
        car.nextGate += 1;
      } else if (g === 0 && car.nextGate === TRACK.gates) {
        // Crossed the line with every gate passed: a lap is done.
        const lapTime = game.raceTime - game.lapStartTime;
        game.lapStartTime = game.raceTime;
        if (game.bestLap === null || lapTime < game.bestLap) game.bestLap = lapTime;
        car.lapsDone += 1;
        car.lap = car.lapsDone + 1;
        car.nextGate = 1;
        if (car.isPlayer) {
          sound.lapChime();
          if (car.lap === TRACK.laps) {
            game.banner = 'FINAL LAP';
            game.bannerT = 2.2;
            game.finalLapShown = true;
            sound.finalLapSting();
          }
        }
        if (car.lapsDone >= TRACK.laps) {
          car.finished = true;
          car.finishTime = game.raceTime;
          if (car.isPlayer) {
            game.resultsTimer = RACE.resultsDelay;
          } else if (game.graceTimer <= 0) {
            game.graceTimer = RACE.graceAfterAiFinish;
          }
        }
      }
      // A gate passed out of order does not count.
    }
    // Wrong-way: driving against the checkpoint order for over a second.
    if (car.isPlayer) {
      const movedBack = oldS - car.s;
      if (movedBack > 2 && Math.abs(car.speed) > 50 && !(car.s < 150 && oldS > trackLength - 150)) {
        game.wrongWayTime += dt;
      } else if (car.s > oldS) {
        game.wrongWayTime = Math.max(0, game.wrongWayTime - dt * 2);
      }
      game.wrongWay = game.wrongWayTime > 1;
    }
  }

  function playerPosition() {
    const ranked = [...game.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (Math.abs(a.progress - b.progress) < 1) return a.gridSlot - b.gridSlot;
      return b.progress - a.progress;
    });
    return ranked.indexOf(game.player) + 1;
  }

  // ---- per-frame update ---------------------------------------------------
  function fx() {
    return {
      smoke: (car) => {
        if (game.smoke.length > 220) return;
        const bx = car.x - Math.cos(car.angle) * 16;
        const by = car.y - Math.sin(car.angle) * 16;
        game.smoke.push({
          x: bx, y: by,
          vx: -Math.cos(car.angle) * 30 + (game.rng() - 0.5) * 40,
          vy: -Math.sin(car.angle) * 30 + (game.rng() - 0.5) * 40,
          life: 0.7, maxLife: 0.7, size: 7 + game.rng() * 6,
        });
        if (game.marks.length < 500) {
          game.marks.push({ x: bx, y: by, angle: car.angle, life: 25 });
        }
      },
      driftBurst: () => {},
      wall: (car) => {
        if (car.isPlayer) sound.thud();
      },
      boost: (car) => {
        if (car.isPlayer) game.toasts.push({ text: 'BOOST!', t: 0.9 });
      },
      spin: (car) => {
        if (car.isPlayer) {
          sound.spinWhistle();
          game.banner = 'SPIN!';
          game.bannerT = 0.9;
        }
      },
    };
  }

  function playerControl() {
    return {
      up: input.down('ArrowUp') || input.down('KeyW'),
      down: input.down('ArrowDown') || input.down('KeyS'),
      left: input.down('ArrowLeft') || input.down('KeyA'),
      right: input.down('ArrowRight') || input.down('KeyD'),
      drift: input.down('Space'),
    };
  }

  function update(dt) {
    game.time += dt;
    game.frame += 1;
    if (game.state === 'countdown') {
      const prev = game.countdownT;
      game.countdownT -= dt;
      const count = Math.ceil(game.countdownT);
      if (count !== game.lastCount && count > 0) {
        game.lastCount = count;
        sound.beep(440);
      }
      if (prev > 0 && game.countdownT <= 0) {
        game.state = 'race';
        game.raceTime = 0;
        game.lapStartTime = 0;
        sound.goBeep();
      }
      return;
    }
    if (game.state !== 'race') return;
    game.raceTime += dt;

    // Player.
    const p = game.player;
    const ctl = game.autoplay
      ? autopilotControl(p, dt, { rng: game.rng, time: game.time, playerProgress: p.progress })
      : playerControl();
    const effects = fx();
    stepCar(p, ctl, dt, effects);

    // AI rivals.
    for (const car of game.cars) {
      if (car.isPlayer || car.finished) continue;
      const actl = aiControl(car, dt, { rng: game.rng, playerProgress: p.progress, time: game.time });
      stepCar(car, actl, dt, effects);
    }
    // Finished AI cars keep rolling slowly to the line.
    for (const car of game.cars) {
      if (!car.isPlayer && car.finished) {
        stepCar(car, { up: car.speed < 200, down: false, left: false, right: false, drift: false }, dt, effects);
      }
    }

    // Car-to-car contact.
    for (let i = 0; i < game.cars.length; i += 1) {
      for (let j = i + 1; j < game.cars.length; j += 1) {
        separateCars(game.cars[i], game.cars[j]);
      }
    }

    for (const car of game.cars) updateProgress(car, dt);

    // Position-change toast.
    const pos = playerPosition();
    if (pos < game.lastPos) {
      const passed = game.cars
        .filter((c) => !c.isPlayer && c.progress < p.progress && !c.finished)
        .sort((a, b) => b.progress - a.progress)[0];
      game.toasts.push({ text: `P${pos} — overtook ${passed ? passed.name : 'rival'}!`, t: 1.6 });
    }
    game.lastPos = pos;

    // Particles.
    for (const s of game.smoke) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
    }
    game.smoke = game.smoke.filter((s) => s.life > 0);
    for (const m of game.marks) m.life -= dt;
    game.marks = game.marks.filter((m) => m.life > 0);
    for (const t of game.toasts) t.t -= dt;
    game.toasts = game.toasts.filter((t) => t.t > 0);
    if (game.bannerT > 0) {
      game.bannerT -= dt;
      if (game.bannerT <= 0) game.banner = null;
    }

    // Engine + crowd sound follows the player.
    const nearStart = p.s < 220 || p.s > trackLength - 220;
    sound.setEngine(
      clamp(Math.abs(p.speed) / CAR.topSpeed, 0, 1.4),
      p.boostTimer > 0,
      p.drifting,
      nearStart,
    );

    // Finish flow.
    if (game.resultsTimer > 0) {
      game.resultsTimer -= dt;
      if (game.resultsTimer <= 0) showResults();
    } else if (game.graceTimer > 0 && !p.finished) {
      game.graceTimer -= dt;
      if (game.graceTimer <= 0) showResults();
    }
  }

  // ---- input routing ------------------------------------------------------
  function handleKeys() {
    if (input.wasPressed('KeyM')) {
      game.muted = !game.muted;
      sound.setMuted(game.muted);
    }
    if (game.state === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
        startCountdown();
      }
    } else if (game.state === 'countdown') {
      // Input during the countdown is ignored: no false start.
    } else if (game.state === 'race') {
      if (input.wasPressed('KeyP')) {
        game.pausedFrom = 'race';
        game.state = 'paused';
        sound.setEngine(0, false, false, false);
      }
    } else if (game.state === 'paused') {
      if (input.wasPressed('KeyP') || input.wasPressed('Enter')) {
        game.state = 'race';
      }
    } else if (game.state === 'results') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.clicked) {
        startCountdown();
      }
    }
    if (input.wasPressed('KeyR') && (game.state === 'race' || game.state === 'paused')) {
      startCountdown();
    }
  }

  // ---- main loop ----------------------------------------------------------
  let last = 0;
  function frame(now) {
    const dt = clamp((now - last) / LAP_MS, 0, 0.05);
    last = now;
    handleKeys();
    if (!game.frozen) update(dt);
    game.minimapDots = game.cars.length;
    draw(game);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  // ---- debug hooks for the play-test --------------------------------------
  game.debug = {
    placeCar,
    resetRace,
    startCountdown,
    // Teleport the player to arc length s (lateral offset in px), with an
    // optional lap / nextGate override, for targeted play-test checks.
    teleportPlayer(s, opts = {}) {
      const p = game.player;
      placeCar(p, s, opts.lateral || 0);
      if (opts.lap) {
        p.lapsDone = opts.lap - 1;
        p.lap = opts.lap;
      }
      if (opts.nextGate) p.nextGate = opts.nextGate;
      // Measure from the start line after a teleport, so progress reads
      // as (laps done) * length + s along the lap.
      p.startS = 0;
      p.progress = p.lapsDone * trackLength + p.s;
      game.lapStartTime = game.raceTime - 30;
      game.lastPos = playerPosition();
    },
    position: () => playerPosition(),
    state: () => game.state,
    trackLength: () => trackLength,
    boostPadS: (i) => boostPads[i].s,
    oilSlickS: (i) => oilSlicks[i].s,
    gateS: (i) => gates[i].s,
  };

  game.start = () => {
    resetRace();
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = Number(params.get('seed'));
    if (Number.isFinite(seed)) game.rng = makeRng(seed);
    game.autoplay = params.get('autoplay') === '1';
    if (shot) {
      game.shotName = shot;
      stageShot(shot, game, { placeCar, resetRace, formatTime, ordinal });
      game.frozen = true;
      game.state = game.results ? 'results' : 'race';
    }
    requestAnimationFrame((now) => {
      last = now;
      requestAnimationFrame(frame);
    });
  };

  return game;
}

// Boot: the page holds one canvas and one module script.
const canvas = document.getElementById('game');
if (canvas) {
  const game = createGame(canvas);
  window.__game = game;
  game.start();
}
