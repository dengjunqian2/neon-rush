// Neon Rush — 36 medals and 36 feats: one champion medal per circuit,
// time-trial and drift medals, championship, elimination and cup
// medals, and career medals; plus a feat list (finish every circuit,
// speed and drift milestones, career totals, weather wins). Medals and
// feats are stored in localStorage (with an in-memory fallback) and
// shown on the title, medal-wall and results screens.
import { TRACKS } from './tracks.js';

export const MEDALS = [
  { id: 'win-track-0', name: 'Harbor Lights Champion', desc: 'Win a Grand Prix on Harbor Lights Circuit.' },
  { id: 'win-track-1', name: 'Velocity Oval Champion', desc: 'Win a Grand Prix on Velocity Oval.' },
  { id: 'win-track-2', name: 'Neon Streets Champion', desc: 'Win a Grand Prix on Neon Streets.' },
  { id: 'win-track-3', name: 'Summit Hairpins Champion', desc: 'Win a Grand Prix on Summit Hairpins.' },
  { id: 'win-track-4', name: 'Coastline Sweep Champion', desc: 'Win a Grand Prix on Coastline Sweep.' },
  { id: 'win-track-5', name: 'Dune Ring Champion', desc: 'Win a Grand Prix on Dune Ring.' },
  { id: 'win-track-6', name: 'Aurora Ridge Champion', desc: 'Win a Grand Prix on Aurora Ridge.' },
  { id: 'win-track-7', name: 'Metro Loop Champion', desc: 'Win a Grand Prix on Metro Loop.' },
  { id: 'win-track-8', name: 'Thunder Bay Champion', desc: 'Win a Grand Prix on Thunder Bay.' },
  { id: 'win-track-9', name: 'Canyon Run Champion', desc: 'Win a Grand Prix on Canyon Run.' },
  { id: 'win-track-10', name: 'Glacier Pass Champion', desc: 'Win a Grand Prix on Glacier Pass.' },
  { id: 'win-track-11', name: 'Ember Valley Champion', desc: 'Win a Grand Prix on Ember Valley.' },
  { id: 'time-gold', name: 'Time Trial Gold', desc: 'Finish a Time Trial in 30 seconds or less.' },
  { id: 'time-silver', name: 'Time Trial Silver', desc: 'Finish a Time Trial in 35 seconds or less.' },
  { id: 'time-bronze', name: 'Time Trial Bronze', desc: 'Finish a Time Trial in 45 seconds or less.' },
  { id: 'drift-gold', name: 'Drift King Gold', desc: 'Score 2500 or more in Drift King.' },
  { id: 'drift-silver', name: 'Drift King Silver', desc: 'Score 1500 or more in Drift King.' },
  { id: 'drift-bronze', name: 'Drift King Bronze', desc: 'Score 800 or more in Drift King.' },
  { id: 'champ-win', name: 'Champion', desc: 'Win a Championship.' },
  { id: 'elim-win', name: 'Last Car Standing', desc: 'Survive an Elimination race.' },
  { id: 'cup-neon', name: 'Neon Cup Champion', desc: 'Win the Neon Cup.' },
  { id: 'cup-storm', name: 'Storm Cup Champion', desc: 'Win the Storm Cup.' },
  { id: 'cup-apex', name: 'Apex Cup Champion', desc: 'Win the Apex Cup.' },
  { id: 'first-win', name: 'First Win', desc: 'Win your first race.' },
  { id: 'boost-5', name: 'Boost Hoarder', desc: 'Hit 5 boost pads in one race.' },
  { id: 'drift-10', name: 'Drift Master', desc: 'Drift 10 times in one race.' },
  { id: 'clean-win', name: 'Clean Win', desc: 'Win a race without spinning once.' },
  { id: 'wins-3', name: 'Triple Winner', desc: 'Win 3 races in total.' },
  { id: 'wins-5', name: 'Five-Time Winner', desc: 'Win 5 races in total.' },
  { id: 'bestlap-9', name: 'Sub-9 Lap', desc: 'Drive a lap under 9 seconds.' },
  { id: 'bestlap-85', name: 'Sub-8.5 Lap', desc: 'Drive a lap under 8.5 seconds.' },
  { id: 'bestlap-8', name: 'Sub-8 Lap', desc: 'Drive a lap under 8 seconds.' },
  { id: 'races-5', name: 'Regular', desc: 'Finish 5 races in total.' },
  { id: 'races-10', name: 'Veteran', desc: 'Finish 10 races in total.' },
  { id: 'races-25', name: 'Iron Driver', desc: 'Finish 25 races in total.' },
  { id: 'podium-3', name: 'Podium Regular', desc: 'Finish on the podium 3 times in total.' },
];

export const FEATS = [
  { id: 'finish-0', name: 'Harbor Lights Finisher', desc: 'Finish a race on Harbor Lights Circuit.' },
  { id: 'finish-1', name: 'Velocity Oval Finisher', desc: 'Finish a race on Velocity Oval.' },
  { id: 'finish-2', name: 'Neon Streets Finisher', desc: 'Finish a race on Neon Streets.' },
  { id: 'finish-3', name: 'Summit Hairpins Finisher', desc: 'Finish a race on Summit Hairpins.' },
  { id: 'finish-4', name: 'Coastline Sweep Finisher', desc: 'Finish a race on Coastline Sweep.' },
  { id: 'finish-5', name: 'Dune Ring Finisher', desc: 'Finish a race on Dune Ring.' },
  { id: 'finish-6', name: 'Aurora Ridge Finisher', desc: 'Finish a race on Aurora Ridge.' },
  { id: 'finish-7', name: 'Metro Loop Finisher', desc: 'Finish a race on Metro Loop.' },
  { id: 'finish-8', name: 'Thunder Bay Finisher', desc: 'Finish a race on Thunder Bay.' },
  { id: 'finish-9', name: 'Canyon Run Finisher', desc: 'Finish a race on Canyon Run.' },
  { id: 'finish-10', name: 'Glacier Pass Finisher', desc: 'Finish a race on Glacier Pass.' },
  { id: 'finish-11', name: 'Ember Valley Finisher', desc: 'Finish a race on Ember Valley.' },
  { id: 'speed-600', name: '600 Club', desc: 'Reach 600 px/s in a race.' },
  { id: 'speed-700', name: '700 Club', desc: 'Reach 700 px/s in a race.' },
  { id: 'speed-800', name: '800 Club', desc: 'Reach 800 px/s in a race.' },
  { id: 'drift-1000', name: 'Drift 1000', desc: 'Score 1000 in Drift King.' },
  { id: 'drift-2000', name: 'Drift 2000', desc: 'Score 2000 in Drift King.' },
  { id: 'drift-3000', name: 'Drift 3000', desc: 'Score 3000 in Drift King.' },
  { id: 'drifts-15', name: 'Drift Streak 15', desc: 'Drift 15 times in one race.' },
  { id: 'drifts-20', name: 'Drift Streak 20', desc: 'Drift 20 times in one race.' },
  { id: 'boosts-8', name: 'Boost Chain 8', desc: 'Hit 8 boost pads in one race.' },
  { id: 'boosts-10', name: 'Boost Chain 10', desc: 'Hit 10 boost pads in one race.' },
  { id: 'lap-88', name: 'Sub-8.8 Lap', desc: 'Drive a lap under 8.8 seconds.' },
  { id: 'lap-85', name: 'Sub-8.5 Lap II', desc: 'Drive a lap under 8.5 seconds.' },
  { id: 'lap-82', name: 'Sub-8.2 Lap', desc: 'Drive a lap under 8.2 seconds.' },
  { id: 'races-15', name: '15 Races', desc: 'Finish 15 races in total.' },
  { id: 'races-20', name: '20 Races', desc: 'Finish 20 races in total.' },
  { id: 'races-25f', name: '25 Races', desc: 'Finish 25 races in total.' },
  { id: 'wins-5f', name: '5 Wins', desc: 'Win 5 races in total.' },
  { id: 'wins-8', name: '8 Wins', desc: 'Win 8 races in total.' },
  { id: 'wins-10', name: '10 Wins', desc: 'Win 10 races in total.' },
  { id: 'podium-5', name: '5 Podiums', desc: 'Finish on the podium 5 times in total.' },
  { id: 'podium-10', name: '10 Podiums', desc: 'Finish on the podium 10 times in total.' },
  { id: 'clean-3', name: 'Triple Clean', desc: 'Win 3 races without spinning once.' },
  { id: 'rain-win', name: 'Rain Master', desc: 'Win a race in the rain or a storm.' },
  { id: 'night-win', name: 'Night Owl', desc: 'Win a race on a night circuit.' },
];

const KEY = 'neon-rush-medals-v3';
const CAREER_KEY = 'neon-rush-career-v3';
const FEATS_KEY = 'neon-rush-feats-v4';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // Storage unavailable (private mode, file://) — medals still work
    // for this session through the in-memory copy below.
  }
}

let memoryMedals = null;
let memoryCareer = null;
let memoryFeats = null;

export function loadMedals() {
  if (!memoryMedals) memoryMedals = readJson(KEY, {});
  return memoryMedals;
}

export function loadCareer() {
  if (!memoryCareer) memoryCareer = readJson(CAREER_KEY, { races: 0, wins: 0, podiums: 0, cleanWins: 0 });
  if (memoryCareer.cleanWins == null) memoryCareer.cleanWins = 0;
  return memoryCareer;
}

export function loadFeats() {
  if (!memoryFeats) memoryFeats = readJson(FEATS_KEY, {});
  return memoryFeats;
}

export function medalCount() {
  return Object.keys(loadMedals()).length;
}

export function featCount() {
  return Object.keys(loadFeats()).length;
}

// Staging helper: unlock medals by id (used by the staged screenshots
// so the medal wall and garage show earned content). Not part of play.
export function unlockForShot(ids) {
  const owned = loadMedals();
  for (const id of ids) owned[id] = 1;
  writeJson(KEY, owned);
}

// Evaluate a finished race and unlock what was earned. outcome is the
// race result: { mode, trackId, playerPos, totalTime, driftScore,
// boosts, drifts, spins, bestLap, champWon, cupId, finished, maxSpeed }.
// Returns the newly unlocked medal objects, in MEDALS order.
export function checkMedals(outcome) {
  const owned = loadMedals();
  const career = loadCareer();
  career.races += 1;
  if (outcome.playerPos === 1) career.wins += 1;
  if (outcome.playerPos <= 3) career.podiums += 1;
  if (outcome.playerPos === 1 && outcome.spins === 0) career.cleanWins += 1;
  const earned = [];
  // Only medals in the 36-item list can be granted: a win on a circuit
  // with no champion medal (the six v5 circuits) stores nothing, so the
  // medal counter always matches the medal wall.
  const grant = (id) => {
    const m = MEDALS.find((x) => x.id === id);
    if (m && !owned[id]) {
      owned[id] = 1;
      earned.push(m);
    }
  };
  if (outcome.mode === 'race' && outcome.playerPos === 1) {
    grant(`win-track-${outcome.trackId}`);
  }
  if (outcome.mode === 'time' && outcome.totalTime != null) {
    if (outcome.totalTime <= 30) grant('time-gold');
    if (outcome.totalTime <= 35) grant('time-silver');
    if (outcome.totalTime <= 45) grant('time-bronze');
  }
  if (outcome.mode === 'drift' && outcome.driftScore != null) {
    if (outcome.driftScore >= 2500) grant('drift-gold');
    if (outcome.driftScore >= 1500) grant('drift-silver');
    if (outcome.driftScore >= 800) grant('drift-bronze');
  }
  if (outcome.champWon) grant('champ-win');
  if (outcome.champWon && outcome.cupId) grant(`cup-${outcome.cupId}`);
  if (outcome.mode === 'elim' && outcome.playerPos === 1) grant('elim-win');
  if (career.wins >= 1) grant('first-win');
  if (outcome.boosts >= 5) grant('boost-5');
  if (outcome.drifts >= 10) grant('drift-10');
  if (outcome.playerPos === 1 && outcome.spins === 0) grant('clean-win');
  if (career.wins >= 3) grant('wins-3');
  if (career.wins >= 5) grant('wins-5');
  if (outcome.bestLap != null && outcome.bestLap < 9) grant('bestlap-9');
  if (outcome.bestLap != null && outcome.bestLap < 8.5) grant('bestlap-85');
  if (outcome.bestLap != null && outcome.bestLap < 8) grant('bestlap-8');
  if (career.races >= 5) grant('races-5');
  if (career.races >= 10) grant('races-10');
  if (career.races >= 25) grant('races-25');
  if (career.podiums >= 3) grant('podium-3');
  writeJson(KEY, owned);
  writeJson(CAREER_KEY, career);
  return earned;
}

// Evaluate the same finished race against the feat list. Call after
// checkMedals so the career totals are already updated. Returns the
// newly unlocked feat objects, in FEATS order.
export function checkFeats(outcome) {
  const owned = loadFeats();
  const career = loadCareer();
  const track = TRACKS[outcome.trackId] || TRACKS[0];
  const earned = [];
  // Only feats in the 36-item list can be granted: finishing a race on
  // a circuit with no finisher feat (the six v5 circuits) stores
  // nothing, so the feat counter always matches the medal wall.
  const grant = (id) => {
    const f = FEATS.find((x) => x.id === id);
    if (f && !owned[id]) {
      owned[id] = 1;
      earned.push(f);
    }
  };
  if (outcome.finished) grant(`finish-${outcome.trackId}`);
  if (outcome.maxSpeed != null) {
    if (outcome.maxSpeed >= 600) grant('speed-600');
    if (outcome.maxSpeed >= 700) grant('speed-700');
    if (outcome.maxSpeed >= 800) grant('speed-800');
  }
  if (outcome.mode === 'drift' && outcome.driftScore != null) {
    if (outcome.driftScore >= 1000) grant('drift-1000');
    if (outcome.driftScore >= 2000) grant('drift-2000');
    if (outcome.driftScore >= 3000) grant('drift-3000');
  }
  if (outcome.drifts >= 15) grant('drifts-15');
  if (outcome.drifts >= 20) grant('drifts-20');
  if (outcome.boosts >= 8) grant('boosts-8');
  if (outcome.boosts >= 10) grant('boosts-10');
  if (outcome.bestLap != null) {
    if (outcome.bestLap < 8.8) grant('lap-88');
    if (outcome.bestLap < 8.5) grant('lap-85');
    if (outcome.bestLap < 8.2) grant('lap-82');
  }
  if (career.races >= 15) grant('races-15');
  if (career.races >= 20) grant('races-20');
  if (career.races >= 25) grant('races-25f');
  if (career.wins >= 5) grant('wins-5f');
  if (career.wins >= 8) grant('wins-8');
  if (career.wins >= 10) grant('wins-10');
  if (career.podiums >= 5) grant('podium-5');
  if (career.podiums >= 10) grant('podium-10');
  if (career.cleanWins >= 3) grant('clean-3');
  if (outcome.playerPos === 1 && (track.weather === 'Light rain' || track.weather === 'Storm')) grant('rain-win');
  if (outcome.playerPos === 1 && track.theme === 'night') grant('night-win');
  writeJson(FEATS_KEY, owned);
  return earned;
}
