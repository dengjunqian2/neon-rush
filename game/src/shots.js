// Neon Rush — the four staged screenshot scenes, each building a real
// playable state at a chosen moment. ?shot=NAME&seed=7 freezes the game
// in the staged state (render only, no simulation), so the frame is
// deterministic and exactly what the game looks like at that moment.
import { boostPads, gates, oilSlicks, trackLength } from './track.js';

// The next gate a car at arc length s is about to cross: the first gate
// ahead of it. Gate 0 is the start line, so when it is the next gate
// ahead the car is waiting to complete the lap (nextGate 12).
function gateFor(s) {
  let bestIdx = 1;
  let bestD = Infinity;
  for (const g of gates) {
    const d = (g.s - s + trackLength) % trackLength;
    if (d > 0 && d < bestD) {
      bestD = d;
      bestIdx = g.index;
    }
  }
  return bestIdx === 0 ? 12 : bestIdx;
}

function setLap(car, lap, s) {
  car.lap = lap;
  car.lapsDone = lap - 1;
  car.startS = 0;
  car.nextGate = gateFor(s);
  car.progress = (lap - 1) * trackLength + s;
}

// Place a car at arc length s with a lateral offset, facing along the track.
function at(game, helpers, car, s, lateral, speed) {
  helpers.placeCar(car, s, lateral);
  car.speed = speed;
  car.progress = (car.lap - 1) * trackLength + car.s;
}

/**
 * Stage the named scene on `game` (cover, boost, danger or finish).
 * helpers come from main.js: placeCar, resetRace, formatTime, ordinal.
 */
export function stageShot(name, game, helpers) {
  const L = trackLength;
  helpers.resetRace();
  const [player, nova, amber, volt] = game.cars;
  if (name === 'boost') {
    // Player on a boost pad at a corner exit, flames and speed lines,
    // boost meter full, 1st place, lap 2/3, an AI car close behind.
    // Laps run ~9 s, so lap 2 at ~19 s with a best lap of 8.9 s.
    game.raceTime = 19.2;
    game.bestLap = 8.9;
    game.lapStartTime = 10.3;
    at(game, helpers, player, boostPads[3].s, 0, 700);
    setLap(player, 2, player.s);
    player.boostTimer = 1.0;
    player.boostMeter = 1;
    at(game, helpers, nova, 0.535 * L, 10, 640);
    setLap(nova, 2, nova.s);
    at(game, helpers, amber, 0.5 * L, -14, 600);
    setLap(amber, 2, amber.s);
    at(game, helpers, volt, 0.47 * L, 12, 560);
    setLap(volt, 2, volt.s);
    return;
  }
  if (name === 'danger') {
    // Player spinning on an oil slick at a corner, SPIN! banner, an AI
    // car overtaking, position dropping to 3rd, lap 3/3, timer 0:26.8.
    game.raceTime = 26.8;
    game.bestLap = 8.6;
    game.lapStartTime = 18.2;
    game.banner = 'SPIN!';
    game.bannerT = 0.9;
    at(game, helpers, player, oilSlicks[2].s, 28, 180);
    setLap(player, 3, player.s);
    player.spinTimer = 0.45;
    player.spinDir = 1;
    player.angle += 0.9;
    player.spins = 1;
    at(game, helpers, nova, 0.67 * L, -8, 520);
    setLap(nova, 3, nova.s);
    at(game, helpers, amber, 0.655 * L, -20, 500);
    setLap(amber, 3, amber.s);
    at(game, helpers, volt, 0.59 * L, 16, 470);
    setLap(volt, 3, volt.s);
    return;
  }
  if (name === 'finish') {
    // Results screen: player finished 1st, total 0:26.4, best lap 0:08.5,
    // 5 boosts, 9 drifts, 1 spin, the four cars in finishing order, and
    // the Neon Streets champion medal (this shot runs on track 2).
    game.raceTime = 26.4;
    game.bestLap = 8.5;
    at(game, helpers, player, 0.02 * L, -20, 0);
    at(game, helpers, nova, 0.015 * L, 20, 0);
    at(game, helpers, amber, 0.01 * L, -20, 0);
    at(game, helpers, volt, 0.005 * L, 20, 0);
    // Set the finish flags AFTER placing the cars: placeCar resets them.
    for (const car of game.cars) {
      car.finished = true;
      car.lap = 4;
      car.lapsDone = 3;
      car.nextGate = 1;
    }
    player.finishTime = 26.4;
    nova.finishTime = 27.9;
    amber.finishTime = 29.2;
    volt.finishTime = 31.5;
    player.boosts = 5;
    player.drifts = 9;
    player.spins = 1;
    game.earnedMedal = { id: 'win-track-2', name: 'Neon Streets Champion', desc: 'Win a Grand Prix on Neon Streets.' };
    game.results = {
      order: [player, nova, amber, volt],
      totalTime: 26.4,
      bestLap: 8.5,
      boosts: 5,
      drifts: 9,
      spins: 1,
      mode: 'race',
      driftScore: 0,
      champStandings: null,
      champRound: 0,
      champRounds: 0,
      earnedMedal: game.earnedMedal,
    };
    return;
  }
  // Default: cover. Mid-race on the main straight, player in 2nd, lap 2/3,
  // all four cars visible in a pack, a boost pad ahead, timer 0:17.5,
  // best lap 0:08.8, minimap showing the pack.
  game.raceTime = 17.5;
  game.bestLap = 8.8;
  game.lapStartTime = 8.7;
  at(game, helpers, nova, 0.058 * L, -18, 420);
  setLap(nova, 2, nova.s);
  at(game, helpers, player, 0.042 * L, 16, 400);
  setLap(player, 2, player.s);
  player.boostMeter = 0.6;
  at(game, helpers, amber, 0.036 * L, -22, 390);
  setLap(amber, 2, amber.s);
  at(game, helpers, volt, 0.028 * L, 20, 370);
  setLap(volt, 2, volt.s);
  // A little tyre smoke behind the pack for life.
  for (let i = 0; i < 3; i += 1) {
    game.smoke.push({
      x: player.x - 30 - i * 14,
      y: player.y + 12 + i * 4,
      vx: -20, vy: 6, life: 0.5, maxLife: 0.7, size: 9,
    });
  }
}
