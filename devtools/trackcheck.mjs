// Neon Rush track geometry check (written for the v4 build, kept for v5). Verifies
// every circuit in tracks.js: the closed Catmull-Rom loop stays inside
// the 1280x800 view (with room for the 110 px road), its length is in
// the 2,200-3,000 px band, it does not cross itself, and it counts the
// sharp corners (turns over 30 degrees at a control point).
// Usage: node devtools/trackcheck.mjs
import { TRACKS } from '../game/src/tracks.js';

const SAMPLES_PER_SEGMENT = 30;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildSamples(control) {
  const pts = [];
  const n = control.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = control[(i - 1 + n) % n];
    const p1 = control[i];
    const p2 = control[(i + 1) % n];
    const p3 = control[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_SEGMENT; k += 1) {
      pts.push(catmullRom(p0, p1, p2, p3, k / SAMPLES_PER_SEGMENT));
    }
  }
  return pts;
}

// Segment intersection (proper crossing only; shared endpoints ignored).
function segmentsCross(a, b, c, d) {
  const d1 = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]);
  const d2 = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]);
  const d3 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d4 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

let failed = 0;
for (const t of TRACKS) {
  const pts = buildSamples(t.control);
  let length = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    length += Math.hypot(b[0] - a[0], b[1] - a[1]);
    minX = Math.min(minX, a[0]);
    minY = Math.min(minY, a[1]);
    maxX = Math.max(maxX, a[0]);
    maxY = Math.max(maxY, a[1]);
  }
  // Self-intersection: check non-adjacent sample segments (skip
  // neighbours and near-neighbours, which share the spline's curve).
  let crossings = 0;
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 8; j < n; j += 1) {
      if (i === 0 && j > n - 8) continue;
      if (segmentsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) crossings += 1;
    }
  }
  // Corners: turn angle at each control point over 30 degrees.
  let corners = 0;
  const c = t.control;
  for (let i = 0; i < c.length; i += 1) {
    const a = c[(i - 1 + c.length) % c.length];
    const b = c[i];
    const d = c[(i + 1) % c.length];
    const v1 = [b[0] - a[0], b[1] - a[1]];
    const v2 = [d[0] - b[0], d[1] - b[1]];
    const dot = v1[0] * v2[0] + v1[1] * v2[1];
    const m = Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1;
    const ang = (Math.acos(Math.max(-1, Math.min(1, dot / m))) * 180) / Math.PI;
    if (ang > 30) corners += 1;
  }
  const boundsOk = minX >= 55 && minY >= 55 && maxX <= 1225 && maxY <= 745;
  const lenOk = length >= 2200 && length <= 3000;
  const ok = boundsOk && lenOk && crossings === 0;
  if (!ok) failed += 1;
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  #${t.id} ${t.name}: length ${Math.round(length)}px (${lenOk ? 'ok' : 'OUT OF BAND'}), ` +
    `bounds x[${Math.round(minX)}..${Math.round(maxX)}] y[${Math.round(minY)}..${Math.round(maxY)}] (${boundsOk ? 'ok' : 'OUT'}), ` +
    `crossings ${crossings}, corners ${corners}`,
  );
}
console.log(failed === 0 ? `\n${TRACKS.length}/${TRACKS.length} tracks OK` : `\n${failed} track(s) FAILED`);
if (failed > 0) process.exitCode = 1;
