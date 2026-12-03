// Neon Rush — car physics and the AI drivers.
// Physics: a scalar speed along the heading plus a lateral slide for
// drifting. AI: follow the racing line, drift the corners, aim for boost
// pads, avoid oil where they can, rubber-band to the player, and make a
// visible human-like mistake now and then (overshoot a corner, recover).
import { AI, BOOST, CAR, DRIFT, OIL, SPIN, TRACK } from './config.js';
import { boostPads, currentWeather, nearestOnTrack, oilSlicks, pointAt, trackLength } from './track.js';

export function makeCar(opts) {
  return {
    name: opts.name,
    color: opts.color,
    number: opts.number,
    isPlayer: !!opts.isPlayer,
    aiPace: opts.aiPace || 0,
    // Per-car tuning from the garage (topSpeed/accel/grip); null means
    // the global CAR values in config.js.
    stats: opts.stats || null,
    x: 0,
    y: 0,
    angle: 0,
    speed: 0,
    slide: 0,
    s: 0,
    prevS: 0,
    lap: 1,
    lapsDone: 0,
    startS: 0,
    gridSlot: 0,
    nextGate: 1,
    progress: 0,
    finished: false,
    finishTime: 0,
    drifting: false,
    driftTime: 0,
    boostMeter: 0,
    boostTimer: 0,
    padCooldown: 0,
    spinTimer: 0,
    spinDir: 1,
    oilCooldown: 0,
    wallCooldown: 0,
    offTrack: false,
    boosts: 0,
    drifts: 0,
    spins: 0,
    wallHits: 0,
    driftScore: 0,
    eliminated: false,
    // AI state.
    mistakeTimer: 0,
    mistakeIn: 6 + (opts.aiIndex || 0) * 4,
    wobblePhase: (opts.aiIndex || 0) * 2.1,
    targetSpeed: 0,
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// One physics step. ctl is {up, down, left, right, drift} (-1/0/1 steers).
// fx collects events the caller turns into sound/particles.
export function stepCar(car, ctl, dt, fx) {
  const fxOut = fx || {};
  // Per-car tuning when the garage gave this car stats, else global.
  const ST = car.stats || CAR;
  if (car.spinTimer > 0) {
    car.spinTimer -= dt;
    car.angle += car.spinDir * SPIN.spinRate * dt;
    car.speed *= Math.max(0, 1 - 1.2 * dt);
    car.slide *= Math.max(0, 1 - 4 * dt);
  } else {
    const near = nearestOnTrack(car.x, car.y, car.s);
    car.offTrack = near.dist > TRACK.halfWidth;
    // Wet weather: the racing line stays dry. On a wet circuit the car
    // keeps full grip within 25 px of the centre line and loses a fifth
    // of its grip off the line — the dry line is the fast line in the
    // rain, for the player and the AI alike.
    const wet = currentWeather === 'Light rain' || currentWeather === 'Storm';
    const grip = wet && near.dist >= 25 ? ST.grip * 0.8 : ST.grip;
    let top = car.offTrack ? CAR.offroadTop : ST.topSpeed;
    if (car.boostTimer > 0) top *= BOOST.topMultiplier;
    if (ctl.up) {
      car.speed += (ST.accel + (car.boostTimer > 0 ? BOOST.accel : 0)) * dt;
    }
    if (ctl.down) {
      if (car.speed > 20) car.speed -= CAR.brake * dt;
      else car.speed -= ST.accel * 0.6 * dt;
    }
    car.speed -= car.speed * (car.offTrack ? CAR.offroadDrag : CAR.drag) * dt;
    car.speed = clamp(car.speed, -CAR.reverseTop, top);
    const speedRatio = clamp(Math.abs(car.speed) / ST.topSpeed, 0, 1);
    const steerRate = CAR.steerLow + (CAR.steerHigh - CAR.steerLow) * speedRatio;
    const dir = car.speed >= 0 ? 1 : -1;
    const steer = (ctl.right ? 1 : 0) - (ctl.left ? 1 : 0);
    car.angle += steer * steerRate * dir * dt;
    const wasDrifting = car.drifting;
    car.drifting = !!ctl.drift && steer !== 0 && car.speed > DRIFT.minSpeed;
    if (car.drifting) {
      car.driftTime += dt;
      const target = steer * car.speed * DRIFT.slideFactor;
      car.slide += (target - car.slide) * Math.min(1, DRIFT.driftGrip * dt);
      car.boostMeter = Math.min(1, car.boostMeter + dt / DRIFT.meterFillSeconds);
      // Drift King scoring: points for speed while sliding.
      car.driftScore += Math.abs(car.speed) * dt * 0.1;
      if (fxOut.smoke) fxOut.smoke(car);
    } else {
      car.slide *= Math.max(0, 1 - grip * dt);
      if (wasDrifting && car.driftTime > DRIFT.minTimeForBurst && !car.offTrack) {
        // A clean drift exit pays a short speed burst.
        car.speed = Math.min(car.speed + DRIFT.burst, ST.topSpeed * 1.12);
        car.drifts += 1;
        if (fxOut.driftBurst) fxOut.driftBurst(car);
      }
      car.driftTime = 0;
    }
  }
  car.boostTimer = Math.max(0, car.boostTimer - dt);
  car.padCooldown = Math.max(0, car.padCooldown - dt);
  car.oilCooldown = Math.max(0, car.oilCooldown - dt);
  car.wallCooldown = Math.max(0, car.wallCooldown - dt);

  const fx0 = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const rx = -fy;
  const ry = fx0;
  car.x += (fx0 * car.speed + rx * car.slide) * dt;
  car.y += (fy * car.speed + ry * car.slide) * dt;

  // Walls: the track edge bounces the car and costs speed. The speed
  // penalty fires at most once per contact, so a car sliding along the
  // wall is not pinned to a crawl by a penalty every frame.
  const near = nearestOnTrack(car.x, car.y, car.s);
  const limit = TRACK.halfWidth + 16;
  if (near.dist > limit) {
    const over = near.dist - limit;
    const nx = (car.x - near.x) / near.dist;
    const ny = (car.y - near.y) / near.dist;
    car.x -= nx * over;
    car.y -= ny * over;
    if (car.wallCooldown <= 0 && Math.abs(car.speed) > 120) {
      car.speed *= 0.55;
      car.wallHits += 1;
      car.wallCooldown = 0.3;
      if (fxOut.wall) fxOut.wall(car);
    }
  }

  // Boost pads: a glowing chevron strip on the track.
  if (car.boostTimer <= 0 && car.padCooldown <= 0) {
    for (const pad of boostPads) {
      const dx = car.x - pad.x;
      const dy = car.y - pad.y;
      const along = dx * Math.cos(pad.angle) + dy * Math.sin(pad.angle);
      const across = -dx * Math.sin(pad.angle) + dy * Math.cos(pad.angle);
      if (Math.abs(along) < BOOST.padHalfLength && Math.abs(across) < BOOST.padHalfWidth) {
        car.boostTimer = BOOST.duration;
        car.padCooldown = BOOST.cooldown;
        car.boosts += 1;
        if (fxOut.boost) fxOut.boost(car);
        break;
      }
    }
  }

  // Oil slicks: spin the car briefly and cost speed.
  if (car.spinTimer <= 0 && car.oilCooldown <= 0) {
    for (const slick of oilSlicks) {
      const dx = car.x - slick.x;
      const dy = car.y - slick.y;
      if (dx * dx + dy * dy < OIL.radius * OIL.radius) {
        car.spinTimer = SPIN.duration;
        car.spinDir = car.slide >= 0 ? 1 : -1;
        car.speed *= SPIN.speedKeep;
        car.oilCooldown = OIL.cooldown;
        car.spins += 1;
        if (fxOut.spin) fxOut.spin(car);
        break;
      }
    }
  }
}

// Push two overlapping cars apart; a bump costs a little speed, never a spin.
export function separateCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const min = 34;
  if (d2 <= 0.01 || d2 >= min * min) return;
  const d = Math.sqrt(d2);
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  a.speed *= 0.97;
  b.speed *= 0.97;
}

// AI control: steer at a point ahead on the racing line, brake for sharp
// corners, drift through them, aim for boost pads, dodge visible oil,
// rubber-band to the player, and occasionally overshoot a corner.
export function aiControl(car, dt, ctx) {
  const { rng, playerProgress, time } = ctx;
  car.mistakeIn -= dt;
  if (car.mistakeIn <= 0) {
    car.mistakeTimer = AI.mistakeDuration;
    car.mistakeIn = AI.mistakeEveryMin + rng() * (AI.mistakeEveryMax - AI.mistakeEveryMin);
  }
  if (car.mistakeTimer > 0) car.mistakeTimer -= dt;

  // Rubber-band: trailing AI gets a pace bonus, leading AI a small penalty.
  const gap = playerProgress - car.progress;
  let pace = car.aiPace;
  if (gap > 0) pace *= 1 + Math.min(AI.rubberBehindBonus, (gap / AI.rubberRange) * AI.rubberBehindBonus);
  else pace *= 1 - Math.min(AI.rubberAheadPenalty, (-gap / AI.rubberRange) * AI.rubberAheadPenalty);
  const targetTop = (car.stats ? car.stats.topSpeed : CAR.topSpeed) * pace;

  // Aim point: further ahead at speed, nearer (and late) during a mistake.
  const look = car.mistakeTimer > 0
    ? 40
    : AI.lookaheadBase + Math.abs(car.speed) * AI.lookaheadSpeed;
  const aim = pointAt(car.s + look);
  // A small wobble keeps the line human; a mistake aims wide of the corner.
  const wobble = Math.sin(time * 0.9 + car.wobblePhase) * 8;
  const lateral = car.mistakeTimer > 0 ? 34 : wobble;
  const nx = -Math.sin(aim.angle);
  const ny = Math.cos(aim.angle);
  const tx = aim.x + nx * lateral;
  const ty = aim.y + ny * lateral;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const diff = angleDiff(want, car.angle);

  // Corner ahead? Brake early, drift through it.
  const ahead = pointAt(car.s + 240);
  const corner = Math.abs(angleDiff(ahead.angle, car.angle));
  const cornerSpeed = corner > 0.55 ? targetTop * 0.7 : targetTop;
  car.targetSpeed = cornerSpeed;

  const ctl = { up: false, down: false, left: false, right: false, drift: false };
  if (car.speed < cornerSpeed) ctl.up = true;
  else if (car.speed > cornerSpeed + 40) ctl.down = true;
  if (diff > 0.06) ctl.right = true;
  else if (diff < -0.06) ctl.left = true;
  if (corner > 0.65 && Math.abs(car.speed) > 240 && car.spinTimer <= 0) ctl.drift = true;
  return ctl;
}

// The same racing-line driver, used for the player's auto-play soak.
export function autopilotControl(car, dt, ctx) {
  const saved = car.aiPace;
  car.aiPace = 0.9;
  const ctl = aiControl(car, dt, { ...ctx, playerProgress: car.progress });
  car.aiPace = saved;
  return ctl;
}

export { trackLength };
