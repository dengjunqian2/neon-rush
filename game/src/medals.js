// Neon Rush — 24 medals: one champion medal per circuit, time-trial
// and drift medals, a championship and an elimination medal, and ten
// career medals. Medals are stored in localStorage (with an in-memory
// fallback) and shown on the title and results screens.
export const MEDALS = [
  { id: 'win-track-0', name: 'Harbor Lights Champion', desc: 'Win a Grand Prix on Harbor Lights Circuit.' },
  { id: 'win-track-1', name: 'Velocity Oval Champion', desc: 'Win a Grand Prix on Velocity Oval.' },
  { id: 'win-track-2', name: 'Neon Streets Champion', desc: 'Win a Grand Prix on Neon Streets.' },
  { id: 'win-track-3', name: 'Summit Hairpins Champion', desc: 'Win a Grand Prix on Summit Hairpins.' },
  { id: 'win-track-4', name: 'Coastline Sweep Champion', desc: 'Win a Grand Prix on Coastline Sweep.' },
  { id: 'win-track-5', name: 'Dune Ring Champion', desc: 'Win a Grand Prix on Dune Ring.' },
  { id: 'time-gold', name: 'Time Trial Gold', desc: 'Finish a Time Trial in 30 seconds or less.' },
  { id: 'time-silver', name: 'Time Trial Silver', desc: 'Finish a Time Trial in 35 seconds or less.' },
  { id: 'time-bronze', name: 'Time Trial Bronze', desc: 'Finish a Time Trial in 45 seconds or less.' },
  { id: 'drift-gold', name: 'Drift King Gold', desc: 'Score 2500 or more in Drift King.' },
  { id: 'drift-silver', name: 'Drift King Silver', desc: 'Score 1500 or more in Drift King.' },
  { id: 'drift-bronze', name: 'Drift King Bronze', desc: 'Score 800 or more in Drift King.' },
  { id: 'champ-win', name: 'Champion', desc: 'Win a Championship.' },
  { id: 'elim-win', name: 'Last Car Standing', desc: 'Survive an Elimination race.' },
  { id: 'first-win', name: 'First Win', desc: 'Win your first race.' },
  { id: 'boost-5', name: 'Boost Hoarder', desc: 'Hit 5 boost pads in one race.' },
  { id: 'drift-10', name: 'Drift Master', desc: 'Drift 10 times in one race.' },
  { id: 'clean-win', name: 'Clean Win', desc: 'Win a race without spinning once.' },
  { id: 'wins-3', name: 'Triple Winner', desc: 'Win 3 races in total.' },
  { id: 'bestlap-9', name: 'Sub-9 Lap', desc: 'Drive a lap under 9 seconds.' },
  { id: 'bestlap-85', name: 'Sub-8.5 Lap', desc: 'Drive a lap under 8.5 seconds.' },
  { id: 'races-5', name: 'Regular', desc: 'Finish 5 races in total.' },
  { id: 'races-10', name: 'Veteran', desc: 'Finish 10 races in total.' },
  { id: 'podium-3', name: 'Podium Regular', desc: 'Finish on the podium 3 times in total.' },
];

const KEY = 'neon-rush-medals-v3';
const CAREER_KEY = 'neon-rush-career-v3';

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

export function loadMedals() {
  if (!memoryMedals) memoryMedals = readJson(KEY, {});
  return memoryMedals;
}

export function loadCareer() {
  if (!memoryCareer) memoryCareer = readJson(CAREER_KEY, { races: 0, wins: 0, podiums: 0 });
  return memoryCareer;
}

export function medalCount() {
  return Object.keys(loadMedals()).length;
}

// Evaluate a finished race and unlock what was earned. outcome is the
// race result: { mode, trackId, playerPos, totalTime, driftScore,
// boosts, drifts, spins, bestLap, champWon }. Returns the newly
// unlocked medal objects, in MEDALS order.
export function checkMedals(outcome) {
  const owned = loadMedals();
  const career = loadCareer();
  career.races += 1;
  if (outcome.playerPos === 1) career.wins += 1;
  if (outcome.playerPos <= 3) career.podiums += 1;
  const earned = [];
  const grant = (id) => {
    if (!owned[id]) {
      owned[id] = 1;
      const m = MEDALS.find((x) => x.id === id);
      if (m) earned.push(m);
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
  if (outcome.mode === 'elim' && outcome.playerPos === 1) grant('elim-win');
  if (career.wins >= 1) grant('first-win');
  if (outcome.boosts >= 5) grant('boost-5');
  if (outcome.drifts >= 10) grant('drift-10');
  if (outcome.playerPos === 1 && outcome.spins === 0) grant('clean-win');
  if (career.wins >= 3) grant('wins-3');
  if (outcome.bestLap != null && outcome.bestLap < 9) grant('bestlap-9');
  if (outcome.bestLap != null && outcome.bestLap < 8.5) grant('bestlap-85');
  if (career.races >= 5) grant('races-5');
  if (career.races >= 10) grant('races-10');
  if (career.podiums >= 3) grant('podium-3');
  writeJson(KEY, owned);
  writeJson(CAREER_KEY, career);
  return earned;
}
