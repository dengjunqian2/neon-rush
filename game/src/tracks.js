// Neon Rush — the circuits: twelve tracks, each a closed Catmull-Rom
// loop with its own theme, plus the theme palette the renderer uses.
// Track 0 is the v2 circuit verbatim (same control points, same boost
// pads, same oil slicks), so the default race, play-test and soaks run
// exactly as they did. The other eleven are new layouts, all inside
// the 1280x800 view with no self-intersections and corners gentle
// enough for the AI racing line. Four weathers across the twelve:
// Clear, Light rain, Storm and Fog.
export const THEMES = {
  night: { bg: '#07070d', grass: '#0a0d0a', asphalt: '#17171f', edgeInner: '#19d3ff', edgeOuter: '#ff2d95' },
  dusk: { bg: '#0d0716', grass: '#0d0a12', asphalt: '#1a1626', edgeInner: '#b26bff', edgeOuter: '#ff7a3d' },
  sunset: { bg: '#160b06', grass: '#120c08', asphalt: '#201510', edgeInner: '#ffc828', edgeOuter: '#ff5a3d' },
  rain: { bg: '#05080f', grass: '#070b10', asphalt: '#12161f', edgeInner: '#4dd2ff', edgeOuter: '#7d9bff' },
  neon: { bg: '#04100a', grass: '#081009', asphalt: '#101a14', edgeInner: '#2dff7d', edgeOuter: '#19d3ff' },
  storm: { bg: '#0a0a12', grass: '#0a0c12', asphalt: '#16161f', edgeInner: '#ff2d95', edgeOuter: '#19d3ff' },
  dawn: { bg: '#170d0a', grass: '#100a08', asphalt: '#221410', edgeInner: '#ff9a5c', edgeOuter: '#ffc828' },
  aurora: { bg: '#04101a', grass: '#061014', asphalt: '#0e1a22', edgeInner: '#2dffc8', edgeOuter: '#b26bff' },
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
    weather: 'Clear',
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
    weather: 'Clear',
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
  {
    id: 6,
    name: 'Aurora Ridge',
    desc: 'A foggy dawn ridge — switchbacks over the mountain.',
    theme: 'dawn',
    weather: 'Fog',
    control: [
      [300, 620], [900, 620],
      [1060, 540], [1000, 420], [880, 380],
      [960, 260], [820, 180], [680, 260], [560, 170],
      [400, 220], [280, 300], [180, 420], [260, 540],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 7,
    name: 'Metro Loop',
    desc: 'A neon city loop — tight 90-degree corners, one chicane.',
    theme: 'neon',
    weather: 'Clear',
    control: [
      [240, 180], [1040, 180], [1080, 300], [960, 340],
      [1040, 480], [1040, 620], [240, 620], [200, 480],
      [320, 440], [200, 320],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 8,
    name: 'Thunder Bay',
    desc: 'A storm coast — the long straight, then the wet esses.',
    theme: 'storm',
    weather: 'Storm',
    control: [
      [280, 640], [920, 640],
      [1100, 560], [1120, 400], [1000, 260],
      [800, 180], [560, 200], [380, 140], [220, 220],
      [160, 380], [220, 540],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 9,
    name: 'Canyon Run',
    desc: 'A sunset canyon — S-curves between the rock walls.',
    theme: 'sunset',
    weather: 'Clear',
    control: [
      [300, 600], [800, 600],
      [1020, 520], [1080, 380], [940, 300],
      [1000, 180], [800, 140], [640, 240], [480, 140],
      [320, 200], [200, 340], [180, 480], [260, 560],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 10,
    name: 'Glacier Pass',
    desc: 'A foggy aurora pass — big icy sweepers, no place to hide.',
    theme: 'aurora',
    weather: 'Fog',
    control: [
      [300, 180], [980, 180],
      [1140, 400], [980, 620], [640, 680],
      [300, 620], [140, 400],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
  {
    id: 11,
    name: 'Ember Valley',
    desc: 'A rainy dusk valley — two hairpins and a late-braking zone.',
    theme: 'dusk',
    weather: 'Light rain',
    control: [
      [280, 620], [900, 620],
      [1080, 540], [1020, 400], [880, 340],
      [940, 220], [760, 160], [620, 260], [460, 160],
      [300, 200], [180, 320], [160, 460], [240, 560],
    ],
    pads: PAD_FRACTIONS,
    oils: OIL_DEFS,
  },
];
