// Neon Rush — the circuit: a closed loop of straights and curves with
// one hairpin (tight left end), one S-curve (wiggle along the top) and one
// long straight (the bottom, with two boost pads in sequence).
// The centre line is a closed Catmull-Rom spline through control points;
// progress is arc length along it, so gates, laps and the AI racing line
// all read off the same numbers.
import { TRACK } from './config.js';

// Clockwise from the start line, which sits on the long bottom straight.
const CONTROL = [
  [280, 640], [920, 640], // long bottom straight (start/finish here)
  [1080, 600], [1140, 470], [1120, 330], // right side, up
  [1050, 200], [900, 150], // top-right corner
  [760, 120], [620, 235], [480, 130], [340, 225], // S-curve along the top
  [230, 170], [140, 220], // into the hairpin
  [120, 330], [150, 440], [240, 480], // hairpin: tight left end
  [180, 560], [225, 605], // back to the straight
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildSamples() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let k = 0; k < TRACK.samplesPerSegment; k += 1) {
      pts.push(catmullRom(p0, p1, p2, p3, k / TRACK.samplesPerSegment));
    }
  }
  // Arc lengths and per-sample tangent angles.
  const cum = [0];
  for (let i = 1; i <= pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[pts.length];
  const angles = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    return Math.atan2(q[1] - p[1], q[0] - p[0]);
  });
  return { pts, cum, length, angles };
}

const S = buildSamples();

function wrapS(s) {
  let v = s % S.length;
  if (v < 0) v += S.length;
  return v;
}

// Position + tangent angle at arc length s (wraps around the loop).
export function pointAt(s) {
  const w = wrapS(s);
  let lo = 0;
  let hi = S.cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (S.cum[mid] <= w) lo = mid;
    else hi = mid;
  }
  const segLen = S.cum[lo + 1] - S.cum[lo] || 1;
  const f = (w - S.cum[lo]) / segLen;
  const a = S.pts[lo];
  const b = S.pts[(lo + 1) % S.pts.length];
  const x = a[0] + (b[0] - a[0]) * f;
  const y = a[1] + (b[1] - a[1]) * f;
  let angle = S.angles[lo];
  let next = S.angles[(lo + 1) % S.angles.length];
  let d = next - angle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  angle += d * f;
  return { x, y, angle };
}

// Nearest point on the centre line. hintS is the caller's last s, so the
// search starts near where the car was and only scans the whole loop
// when the car is far from its hint (after a teleport, for example).
export function nearestOnTrack(x, y, hintS = 0) {
  const n = S.pts.length;
  const safeHint = Number.isFinite(hintS) ? hintS : 0;
  const safeX = Number.isFinite(x) ? x : S.pts[0][0];
  const safeY = Number.isFinite(y) ? y : S.pts[0][1];
  const hintIdx = Math.floor((wrapS(safeHint) / S.length) * n) % n;
  let best = -1;
  let bestD2 = Infinity;
  const consider = (i) => {
    const p = S.pts[((i % n) + n) % n];
    const dx = p[0] - safeX;
    const dy = p[1] - safeY;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = ((i % n) + n) % n;
    }
  };
  for (let k = -70; k <= 70; k += 1) consider(hintIdx + k);
  if (bestD2 > 120 * 120) {
    for (let i = 0; i < n; i += 6) consider(i);
  }
  for (let k = -3; k <= 3; k += 1) consider(best + k);
  if (best < 0) best = 0;
  const p = S.pts[best];
  return {
    s: S.cum[best],
    dist: Math.sqrt(bestD2),
    x: p[0],
    y: p[1],
    angle: S.angles[best],
    index: best,
  };
}

export const trackLength = S.length;
export const trackSamples = S.pts;
export const trackBounds = (() => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of S.pts) {
    minX = Math.min(minX, p[0]);
    minY = Math.min(minY, p[1]);
    maxX = Math.max(maxX, p[0]);
    maxY = Math.max(maxY, p[1]);
  }
  return { minX, minY, maxX, maxY };
})();

// The start/finish line sits 200 px along the long bottom straight, so
// the grid slots behind it are on flat road pointing straight ahead,
// not on the curved approach where cars would start pointing off-road.
export const START_S = 200;

// 12 checkpoint gates, evenly spaced by arc length from the start line.
// Gate 0 is the start/finish line; passing the others in order is what
// counts a lap.
export const gates = [];
for (let i = 0; i < TRACK.gates; i += 1) {
  const s = (START_S + (i / TRACK.gates) * S.length) % S.length;
  const p = pointAt(s);
  gates.push({ index: i, s, x: p.x, y: p.y, angle: p.angle });
}

// 6 boost pads, as fractions of a lap past the start line: two in
// sequence on the long bottom straight, then one on the right straight,
// one at the top corner exit, one after the S-curve and one at the
// hairpin exit.
const PAD_FRACTIONS = [0.02, 0.06, 0.25, 0.5, 0.67, 0.83];
export const boostPads = PAD_FRACTIONS.map((f) => {
  const s = (START_S + f * S.length) % S.length;
  const p = pointAt(s);
  return { s, x: p.x, y: p.y, angle: p.angle };
});

// 5 oil slicks, placed off the racing line (offset sideways from the
// centre line) so they are visible and avoidable.
const OIL_DEFS = [
  { f: 0.13, side: 28 },
  { f: 0.35, side: -28 },
  { f: 0.57, side: 28 },
  { f: 0.75, side: -28 },
  { f: 0.9, side: 26 },
];
export const oilSlicks = OIL_DEFS.map((d) => {
  const s = (START_S + d.f * S.length) % S.length;
  const p = pointAt(s);
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  return { s, x: p.x + nx * d.side, y: p.y + ny * d.side };
});

export const startPoint = pointAt(START_S);

// Signed distance from the centre line: positive is left of travel.
export function signedOffset(x, y, hintS) {
  const n = nearestOnTrack(x, y, hintS);
  const dx = x - n.x;
  const dy = y - n.y;
  const nx = -Math.sin(n.angle);
  const ny = Math.cos(n.angle);
  return { offset: dx * nx + dy * ny, nearest: n };
}
