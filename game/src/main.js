// Neon Rush — the game object: title, countdown, race, pause and results
// states, the loop, lap and position tracking, wrong-way detection, the
// timer and best lap, drift and boost meters, particles, tyre marks and
// smoke, and the start and restart paths.
import { AI, CAR, RACE, SHOT_SEED, TRACK } from './config.js';
import { SoundBank } from './audio.js';
import { aiControl, autopilotControl, makeCar, separateCars, stepCar } from './cars.js';
import { GARAGE, partBonuses } from './garage.js';
import { Input } from './input.js';
import { checkFeats, checkMedals } from './medals.js';
import { CUPS, MODES } from './modes.js';
import { makeRng } from './random.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { START_S, boostPads, currentTrackId, gates, loadTrack, nearestOnTrack, oilSlicks, pointAt, trackLength } from './track.js';
import { TRACKS } from './tracks.js';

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
    shotState: null,
    autoplay: false,
    minimapDots: 0,
    frame: 0,
    debug: null,
    // v3: title-screen selection (row 0 track, 1 mode, 2 car), the
    // active mode, championship state, mode timers, earned medal.
    // v4: row 2 is the cup (Championship only), row 3 is the car;
    // maxSpeed feeds the speed feats, earnedFeat the results screen.
    sel: { row: 0, track: 0, mode: 0, cup: 0, car: 0 },
    mode: 'race',
    champ: null,
    champNext: false,
    champDone: false,
    driftTimer: 0,
    elimTimer: 0,
    elimCounter: 0,
    earnedMedal: null,
    earnedFeat: null,
    maxSpeed: 0,
  };

  function modeDef() {
    return MODES.find((m) => m.id === game.mode) || MODES[0];
  }

  function lapsToWin() {
    return modeDef().laps;
  }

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
    car.driftScore = 0;
    car.eliminated = false;
    car.elimOrder = 0;
    car.mistakeTimer = 0;
    car.targetSpeed = 0;
  }

  function resetRace() {
    game.mode = MODES[game.sel.mode].id;
    const modeDef = MODES[game.sel.mode];
    game.cars = [];
    // Grid from the garage: the player's pick plus the next three cars
    // after it. Time Trial is solo; the other modes run four cars.
    // The player's car gets the fitted parts bonus (one part owned per
    // medal earned, capped); the AI runs stock cars.
    const bonuses = partBonuses();
    const playerDef = {
      ...GARAGE[game.sel.car],
      topSpeed: GARAGE[game.sel.car].topSpeed + bonuses.topSpeed,
      accel: GARAGE[game.sel.car].accel + bonuses.accel,
      grip: GARAGE[game.sel.car].grip + bonuses.grip,
    };
    const rivals = [];
    for (let i = 1; i <= 3; i += 1) rivals.push(GARAGE[(game.sel.car + i) % GARAGE.length]);
    // Paces by speed rank: the fastest rival car gets the lowest pace,
    // so the field's target speeds cluster (~450-460) and the race stays
    // close no matter which car the player picks. Without this, the
    // fastest car with the fastest pace (COMET 560 x 0.94 = 526) would
    // outrun the default pick (BOLT 520) on every straight.
    const paceById = new Map();
    [...rivals].sort((a, b) => b.topSpeed - a.topSpeed)
      .forEach((r, i) => paceById.set(r.id, AI.paces[2 - i]));
    const grid = [{ ...playerDef, name: 'YOU', isPlayer: true, stats: playerDef }];
    rivals.forEach((r, i) => grid.push({ ...r, aiPace: paceById.get(r.id), aiIndex: i, stats: r }));
    const racers = modeDef.id === 'time' ? grid.slice(0, 1) : grid.slice(0, modeDef.cars);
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
    const order = racers.length === 1 ? [0] : [1, 2, 0, 3];
    for (let i = 0; i < racers.length; i += 1) {
      const def = racers[order[i]];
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
    game.bestLap = null;
    game.earnedMedal = null;
    game.earnedFeat = null;
    game.maxSpeed = 0;
    game.driftTimer = modeDef.duration || 0;
    game.elimTimer = modeDef.interval || 0;
    game.elimCounter = 0;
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
    game.lastPos = racers.length;
    game.rng = makeRng(SHOT_SEED);
  }

  // Cycle the title-screen selection on the active row (0 track,
  // 1 mode, 2 cup, 3 car). Switching track reloads it and re-places
  // the grid so the title backdrop shows the chosen circuit.
  function cycleSel(dir) {
    if (game.sel.row === 0) {
      game.sel.track = (game.sel.track + dir + TRACKS.length) % TRACKS.length;
      loadTrack(TRACKS[game.sel.track]);
      resetRace();
    } else if (game.sel.row === 1) {
      game.sel.mode = (game.sel.mode + dir + MODES.length) % MODES.length;
    } else if (game.sel.row === 2) {
      game.sel.cup = (game.sel.cup + dir + CUPS.length) % CUPS.length;
    } else {
      game.sel.car = (game.sel.car + dir + GARAGE.length) % GARAGE.length;
      resetRace();
    }
    sound.click();
  }

  function startCountdown() {
    const def = MODES[game.sel.mode];
    game.mode = def.id;
    if (def.id === 'champ') {
      const cup = CUPS[game.sel.cup];
      if (game.champ && game.champNext) {
        // Next round of the championship, on the next circuit.
        game.champ.round += 1;
        game.champNext = false;
        const tid = game.champ.tracks[game.champ.round];
        game.sel.track = tid;
        loadTrack(TRACKS[tid]);
      } else if (game.champ && game.champDone) {
        // Championship over — start a fresh one.
        game.champ = null;
        game.champDone = false;
      }
      if (!game.champ) {
        game.champ = { round: 0, tracks: cup.tracks, points: {}, cupId: cup.id };
        const tid = cup.tracks[0];
        game.sel.track = tid;
        loadTrack(TRACKS[tid]);
      }
    } else {
      game.champ = null;
      game.champDone = false;
      game.champNext = false;
      if (currentTrackId !== game.sel.track) loadTrack(TRACKS[game.sel.track]);
    }
    resetRace();
    game.state = 'countdown';
    game.countdownT = RACE.countdownSeconds;
    game.lastCount = 4;
    sound.click();
  }

  function showResults() {
    const def = modeDef();
    let order;
    if (game.mode === 'drift') {
      // Drift King ranks by drift score, not by finishing.
      order = [...game.cars].sort((a, b) => b.driftScore - a.driftScore);
    } else if (game.mode === 'elim') {
      // Survivors by progress, then the eliminated in reverse order of
      // elimination (last out ranks highest of the eliminated).
      const alive = game.cars.filter((c) => !c.eliminated).sort((a, b) => b.progress - a.progress);
      const dead = game.cars.filter((c) => c.eliminated).sort((a, b) => (b.elimOrder || 0) - (a.elimOrder || 0));
      order = [...alive, ...dead];
    } else {
      const finished = game.cars.filter((c) => c.finished).sort((a, b) => a.finishTime - b.finishTime);
      const racing = game.cars.filter((c) => !c.finished).sort((a, b) => b.progress - a.progress);
      order = [...finished, ...racing];
    }
    const playerPos = order.indexOf(game.player) + 1;
    const totalTime = game.player.finished ? game.player.finishTime : game.raceTime;
    // Championship points and rounds.
    let champWon = false;
    let champStandings = null;
    if (game.mode === 'champ' && game.champ) {
      for (let i = 0; i < order.length; i += 1) {
        const pts = def.points[i] || 0;
        game.champ.points[order[i].name] = (game.champ.points[order[i].name] || 0) + pts;
      }
      champStandings = Object.entries(game.champ.points)
        .map(([name, pts]) => ({ name, pts }))
        .sort((a, b) => b.pts - a.pts);
      if (game.champ.round < game.champ.tracks.length - 1) {
        game.champNext = true;
      } else {
        game.champDone = true;
        champWon = champStandings.length > 0 && champStandings[0].name === game.player.name;
      }
    }
    const outcome = {
      mode: game.mode,
      trackId: currentTrackId,
      playerPos,
      totalTime,
      driftScore: game.player.driftScore,
      boosts: game.player.boosts,
      drifts: game.player.drifts,
      spins: game.player.spins,
      bestLap: game.bestLap,
      champWon,
      cupId: game.champ ? game.champ.cupId : null,
      finished: game.player.finished,
      maxSpeed: game.maxSpeed,
    };
    const earned = checkMedals(outcome);
    const feats = checkFeats(outcome);
    game.earnedMedal = earned.length > 0 ? earned[0] : null;
    game.earnedFeat = feats.length > 0 ? feats[0] : null;
    game.results = {
      order,
      totalTime,
      bestLap: game.bestLap,
      boosts: game.player.boosts,
      drifts: game.player.drifts,
      spins: game.player.spins,
      mode: game.mode,
      driftScore: game.player.driftScore,
      champStandings,
      champRound: game.champ ? game.champ.round + 1 : 0,
      champRounds: game.champ ? game.champ.tracks.length : 0,
      earnedMedal: game.earnedMedal,
      earnedFeat: game.earnedFeat,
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
          if (car.lap === lapsToWin()) {
            game.banner = 'FINAL LAP';
            game.bannerT = 2.2;
            game.finalLapShown = true;
            sound.finalLapSting();
          }
        }
        if (car.lapsDone >= lapsToWin()) {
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

    // Mode timers: elimination drops the last car on the clock, drift
    // ends when the time runs out.
    if (game.mode === 'elim') {
      game.elimTimer -= dt;
      if (game.elimTimer <= 0) {
        game.elimTimer = modeDef().interval;
        const racing = game.cars.filter((c) => !c.eliminated && !c.finished).sort((a, b) => a.progress - b.progress);
        if (racing.length > 1) {
          const last = racing[0];
          last.eliminated = true;
          last.elimOrder = (game.elimCounter += 1);
          game.toasts.push({ text: `${last.name} eliminated!`, t: 1.6 });
          if (last.isPlayer) {
            showResults();
            return;
          }
          const alive = game.cars.filter((c) => !c.eliminated);
          if (alive.length === 1 && alive[0].isPlayer) {
            game.player.finished = true;
            game.player.finishTime = game.raceTime;
            if (game.resultsTimer <= 0) game.resultsTimer = RACE.resultsDelay;
          }
        }
      }
    } else if (game.mode === 'drift') {
      game.driftTimer -= dt;
      if (game.driftTimer <= 0 && game.resultsTimer <= 0) {
        game.player.finished = true;
        game.player.finishTime = modeDef().duration;
        game.resultsTimer = RACE.resultsDelay;
      }
    }

    // Player.
    const p = game.player;
    const ctl = game.autoplay
      ? autopilotControl(p, dt, { rng: game.rng, time: game.time, playerProgress: p.progress })
      : playerControl();
    const effects = fx();
    stepCar(p, ctl, dt, effects);
    if (Math.abs(p.speed) > game.maxSpeed) game.maxSpeed = Math.abs(p.speed);

    // AI rivals (eliminated cars sit out).
    for (const car of game.cars) {
      if (car.isPlayer || car.finished || car.eliminated) continue;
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
    const playerTop = p.stats ? p.stats.topSpeed : CAR.topSpeed;
    sound.setEngine(
      clamp(Math.abs(p.speed) / playerTop, 0, 1.4),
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
      if (input.wasPressed('ArrowUp')) {
        game.sel.row = (game.sel.row + 3) % 4;
        sound.click();
      } else if (input.wasPressed('ArrowDown')) {
        game.sel.row = (game.sel.row + 1) % 4;
        sound.click();
      } else if (input.wasPressed('ArrowLeft')) {
        cycleSel(-1);
      } else if (input.wasPressed('ArrowRight')) {
        cycleSel(1);
      } else if (input.wasPressed('KeyG')) {
        game.state = 'garage';
        sound.click();
      } else if (input.wasPressed('KeyB')) {
        game.state = 'medals';
        sound.click();
      } else if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
        startCountdown();
      }
    } else if (game.state === 'garage' || game.state === 'medals') {
      // Any key or click goes back to the title screen.
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('Escape') || input.clicked
        || input.wasPressed('KeyG') || input.wasPressed('KeyB')) {
        game.state = 'title';
        sound.click();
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
    trackId: () => currentTrackId,
    mode: () => game.mode,
    trackLength: () => trackLength,
    boostPadS: (i) => boostPads[i].s,
    oilSlickS: (i) => oilSlicks[i].s,
    gateS: (i) => gates[i].s,
  };

  game.start = () => {
    const params = new URLSearchParams(window.location.search);
    // ?track=N and ?mode=id pick the circuit and mode before the first
    // reset, so staged screenshots can use any track/mode combination.
    const trackParam = Number(params.get('track'));
    if (Number.isFinite(trackParam) && TRACKS[trackParam]) {
      game.sel.track = trackParam;
      loadTrack(TRACKS[trackParam]);
    }
    const modeParam = params.get('mode');
    const modeIdx = MODES.findIndex((m) => m.id === modeParam);
    if (modeIdx >= 0) game.sel.mode = modeIdx;
    resetRace();
    const shot = params.get('shot');
    const seed = Number(params.get('seed'));
    if (Number.isFinite(seed)) game.rng = makeRng(seed);
    game.autoplay = params.get('autoplay') === '1';
    if (shot) {
      game.shotName = shot;
      stageShot(shot, game, { placeCar, resetRace, formatTime, ordinal });
      game.frozen = true;
      // A staged scene may ask for its own screen (title, garage or
      // medals); otherwise it is a race or results frame as staged.
      game.state = game.shotState || (game.results ? 'results' : 'race');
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
