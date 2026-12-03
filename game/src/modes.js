// Neon Rush — the race modes: one Grand Prix, a championship, a solo
// time trial, an elimination race and a drift contest. Each mode is
// data plus a few rules; the game object in main.js runs them.
export const MODES = [
  {
    id: 'race',
    name: 'Grand Prix',
    desc: '3 laps, 4 cars, first across the line wins.',
    laps: 3,
    cars: 4,
  },
  {
    id: 'champ',
    name: 'Championship',
    desc: '3 rounds, 3 circuits. Points 10-6-4-2 — most points wins.',
    laps: 3,
    cars: 4,
    rounds: [0, 2, 4],
    points: [10, 6, 4, 2],
  },
  {
    id: 'time',
    name: 'Time Trial',
    desc: 'Solo. 3 laps against the clock — beat the medal times.',
    laps: 3,
    cars: 1,
    medals: { gold: 30, silver: 35, bronze: 45 },
  },
  {
    id: 'elim',
    name: 'Elimination',
    desc: 'Last car is eliminated every 25 seconds. Survive to the end.',
    laps: 99,
    cars: 4,
    interval: 25,
  },
  {
    id: 'drift',
    name: 'Drift King',
    desc: '120 seconds. Drift to score — highest score wins.',
    laps: 99,
    cars: 4,
    duration: 120,
    medals: { gold: 2500, silver: 1500, bronze: 800 },
  },
];
