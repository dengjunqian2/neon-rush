// Neon Rush — the four staged screenshot scenes, each building a real
// playable state at a chosen moment. ?shot=NAME&seed=7 freezes the game
// in the staged state (render only, no simulation), so the frame is
// deterministic and exactly what the game looks like at that moment.
// The four scenes prove the content volume at a glance: the track
// grid (all 18 circuits), the medal wall (36 medals), the garage
// (18 cars in 4 classes, 24 parts), and a wet race on Harbor Storm.
import { unlockForShot } from './medals.js';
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
 * Stage the named scene on `game` (tracks, medals, garage or rain).
 * helpers come from main.js: placeCar, resetRace, formatTime, ordinal.
 * A scene may set game.shotState to pick its screen (title, garage or
 * medals); otherwise main.js shows the race (or results) frame.
 */
export function stageShot(name, game, helpers) {
  const L = trackLength;
  helpers.resetRace();
  const [player, nova, amber, volt] = game.cars;
  if (name === 'tracks') {
    // Title screen: the grid shows all 18 circuits at once, the
    // selected one (Forest Rally, from ?track=12) highlighted gold, and
    // the subtitle counts the full content. The circuit behind is the
    // selected track's grid.
    game.shotState = 'title';
    return;
  }
  if (name === 'medals') {
    // Medal wall: 14 medals pre-earned so the gold cells are scattered
    // across the 6x6 grid (6 circuit champions, time/drift golds, the
    // championship, first win, boost/drift/clean career medals).
    unlockForShot([
      'win-track-0', 'win-track-1', 'win-track-2', 'win-track-3', 'win-track-4', 'win-track-5',
      'time-gold', 'time-silver', 'drift-gold', 'champ-win', 'first-win', 'boost-5', 'drift-10', 'clean-win',
    ]);
    game.shotState = 'medals';
    return;
  }
  if (name === 'garage') {
    // Garage: 12 medals pre-earned, so 12 of the 24 parts show fitted
    // and the bonus line reads +20 top speed, +0.45 grip, +24 accel.
    unlockForShot([
      'win-track-0', 'win-track-1', 'win-track-2', 'win-track-3', 'win-track-4', 'win-track-5',
      'time-gold', 'time-silver', 'drift-gold', 'champ-win', 'first-win', 'boost-5',
    ]);
    game.shotState = 'garage';
    return;
  }
  // Default: rain. Mid-race on Harbor Storm in the storm, player in 2nd,
  // lap 2/3, rain streaks over the whole view, the dry line visible as
  // the pack holds the centre of the road, boost pad ahead, timer
  // 0:17.5, best lap 0:08.8, minimap showing the pack.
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
