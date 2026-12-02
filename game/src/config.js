// Neon Rush — every tuning number in one place.
export const VIEW = { width: 1280, height: 800 };

export const TRACK = {
  width: 110,
  halfWidth: 55,
  gates: 12,
  laps: 3,
  samplesPerSegment: 30,
};

export const CAR = {
  length: 34,
  width: 20,
  accel: 430,
  brake: 640,
  reverseTop: 170,
  topSpeed: 520,
  offroadTop: 200,
  drag: 0.32,
  offroadDrag: 1.15,
  steerLow: 3.15,
  steerHigh: 1.65,
  grip: 8,
  driftGrip: 10,
};

export const BOOST = {
  duration: 1.2,
  topMultiplier: 1.45,
  accel: 520,
  padHalfLength: 38,
  padHalfWidth: 48,
  cooldown: 2,
};

export const DRIFT = {
  minSpeed: 160,
  slideFactor: 0.55,
  driftGrip: 10,
  burst: 55,
  minTimeForBurst: 0.4,
  meterFillSeconds: 4,
};

export const SPIN = {
  duration: 0.5,
  speedKeep: 0.55,
  spinRate: 11,
};

export const OIL = { radius: 26, cooldown: 2 };

export const AI = {
  // Fractions of the player's top speed: one fast, one medium, one slow.
  paces: [0.94, 0.88, 0.82],
  lookaheadBase: 70,
  lookaheadSpeed: 0.22,
  // Rubber-banding: a trailing AI gains pace, a leading AI loses a little,
  // capped, so races stay within about 2 seconds.
  rubberBehindBonus: 0.07,
  rubberAheadPenalty: 0.05,
  rubberRange: 800,
  // Human-like mistakes: every so often an AI overshoots a corner.
  mistakeEveryMin: 11,
  mistakeEveryMax: 19,
  mistakeDuration: 1.2,
};

export const RACE = {
  countdownSeconds: 3,
  graceAfterAiFinish: 30,
  resultsDelay: 1.0,
};

export const COLORS = {
  player: '#19d3ff',
  rivals: ['#ff2d95', '#ffb020', '#7dff2d'],
  rivalNames: ['NOVA', 'AMBER', 'VOLT'],
  asphalt: '#17171f',
  asphaltEdge: '#101016',
  edgeInner: '#19d3ff',
  edgeOuter: '#ff2d95',
  grass: '#0a0d0a',
};

export const SHOT_SEED = 7;
