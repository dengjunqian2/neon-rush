// Neon Rush — the circuits: six tracks, each a closed Catmull-Rom loop
// with its own theme, plus the theme palette the renderer uses.
// Track 0 is the v2 circuit verbatim (same control points, same boost
// pads, same oil slicks), so the default race, play-test and soaks run
// exactly as they did. The other five are new layouts, all inside the
// 1280x800 view with no self-intersections and corners gentle enough
// for the AI racing line.
export const THEMES = {
  night: { bg: '#07070d', grass: '#0a0d0a', asphalt: '#17171f', edgeInner: '#19d3ff', edgeOuter: '#ff2d95', rain: false },
  dusk: { bg: '#0d0716', grass: '#0d0a12', asphalt: '#1a1626', edgeInner: '#b26bff', edgeOuter: '#ff7a3d', rain: false },
  sunset: { bg: '#160b06', grass: '#120c08', asphalt: '#201510', edgeInner: '#ffc828', edgeOuter: '#ff5a3d', rain: false },
  rain: { bg: '#05080f', grass: '#070b10', asphalt: '#12161f', edgeInner: '#4dd2ff', edgeOuter: '#7d9bff', rain: true },
  neon: { bg: '#04100a', grass: '#081009', asphalt: '#101a14', edgeInner: '#2dff7d', edgeOuter: '#19d3ff', rain: false },
  storm: { bg: '#0a0a12', grass: '#0a0c12', asphalt: '#16161f', edgeInner: '#ff2d95', edgeOuter: '#19d3ff', rain: true },
};

// Boost pads and oil slicks share the v2 fractions on every track: two
// pads in sequence on the long straight, then one on each straight and
// one at each corner exit; slicks sit off the racing line.
const PAD_FRACTIONS = [0.02, 0.06, 0.25, 0.5, 0.67, 0.83];
const OIL_DEFS = [
  { f: 0.13, side: 28 },
  { f: 0.35, side: -28 },
  { f: 0.57, side: 28 },
  { f: 0.75, side: -28 },
  { f: 0.9, side: 26 },
];

export const TRACKS = [
  {
    id: 0,
    name: 'Harbor Lights Circuit',
    desc: 'The original night circuit — hairpin, S-curve, long straight.',
    theme: 'night',
    weather: 'Clear',
    control: [
      [280, 640], [920, 640],
      [1080, 600], [1140, 470], [1120, 330],
      [1050, 200], [900, 150],
      [760, 120], [620, 235], [480, 130], [340, 225],
      [230, 170], [140, 220],
      [120, 330], [150, 440], [240, 480],
      [180, 560], [225, 605],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 1,
    name: 'Velocity Oval',
    desc: 'A fast dusk oval — flat out, all the way round.',
    theme: 'dusk',
    weather: 'Dusk',
    control: [
      [320, 220], [640, 160], [960, 220], [1100, 400],
      [960, 590], [640, 650], [320, 590], [180, 400],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 2,
    name: 'Neon Streets',
    desc: 'A twisty sunset street course through the city blocks.',
    theme: 'sunset',
    weather: 'Sunset',
    control: [
      [280, 620], [900, 620],
      [1060, 520], [1000, 380], [840, 330],
      [900, 200], [700, 150], [520, 220], [380, 140], [220, 200],
      [160, 360], [220, 500],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 3,
    name: 'Summit Hairpins',
    desc: 'A rain-soaked mountain climb with two hairpins.',
    theme: 'rain',
    weather: 'Light rain',
    control: [
      [300, 620], [900, 620],
      [1080, 540], [1100, 380], [980, 300],
      [900, 180], [720, 150], [600, 260], [480, 150], [320, 190],
      [200, 300], [160, 450], [240, 560],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 4,
    name: 'Coastline Sweep',
    desc: 'A neon coastal sweeper with a tight chicane.',
    theme: 'neon',
    weather: 'Clear',
    control: [
      [300, 600], [800, 600],
      [1050, 520], [1120, 360], [1000, 220],
      [760, 160], [560, 180], [420, 300], [560, 380], [420, 460],
      [260, 420], [180, 520],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 5,
    name: 'Dune Ring',
    desc: 'A storm-lit desert ring — long straights, late braking.',
    theme: 'storm',
    weather: 'Storm',
    control: [
      [340, 640], [880, 640],
      [1080, 560], [1120, 400], [1020, 240],
      [800, 150], [560, 150], [380, 220], [240, 300],
      [180, 430], [260, 560],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
];
