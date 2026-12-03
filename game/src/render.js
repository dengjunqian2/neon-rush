// Neon Rush — all drawing: track, gates, pads, slicks, cars, particles,
// smoke, tyre marks, speed lines, minimap, HUD, and the title, countdown,
// pause and results screens.
import { TRACK, VIEW } from './config.js';
import { CLASSES, GARAGE, PARTS, ownedParts, partBonuses } from './garage.js';
import { MEDALS, featCount, loadMedals, medalCount } from './medals.js';
import { CUPS, MODES } from './modes.js';
import { makeRng } from './random.js';
import { boostPads, currentTheme, currentTrackId, currentWeather, gates, oilSlicks, startPoint, trackBounds, trackLength, trackSamples } from './track.js';
import { TRACKS } from './tracks.js';

function fmt(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function ord(n) {
  return ['1st', '2nd', '3rd', '4th'][n - 1] || `${n}th`;
}

// Static scenery, drawn once per frame from fixed data.
const speckleRng = makeRng(99);
const SPECKLES = [];
for (let i = 0; i < 320; i += 1) {
  SPECKLES.push({ x: speckleRng() * VIEW.width, y: speckleRng() * VIEW.height, r: 0.6 + speckleRng() * 1.4 });
}
const GRANDSTANDS = [
  { x: 380, y: 60, w: 220, h: 34 },
  { x: 760, y: 700, w: 260, h: 34 },
  { x: 90, y: 560, w: 30, h: 150 },
];
const TREES = [
  [60, 90], [1230, 120], [1240, 700], [70, 720], [640, 60], [60, 420], [1220, 420],
];
const FLOODS = [
  [150, 170], [1130, 170], [150, 620], [1130, 620],
];

// The track path is rebuilt per circuit and cached by track id, so
// switching tracks re-paths the road without re-sampling.
const trackPaths = new Map();
function getTrackPath() {
  let p = trackPaths.get(currentTrackId);
  if (!p) {
    p = new Path2D();
    trackSamples.forEach((pt, i) => {
      if (i === 0) p.moveTo(pt[0], pt[1]);
      else p.lineTo(pt[0], pt[1]);
    });
    p.closePath();
    trackPaths.set(currentTrackId, p);
  }
  return p;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTrack(ctx, game) {
  const trackPath = getTrackPath();
  // Outer glow, then inner edge, then asphalt — all from the theme.
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = currentTheme.glow;
  ctx.lineWidth = TRACK.width + 10;
  ctx.stroke(trackPath);
  ctx.strokeStyle = currentTheme.edgeInner;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = TRACK.width + 2;
  ctx.stroke(trackPath);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = currentTheme.asphalt;
  ctx.lineWidth = TRACK.width - 4;
  ctx.stroke(trackPath);
  // Centre dashes.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 24]);
  ctx.stroke(trackPath);
  ctx.setLineDash([]);
  ctx.restore();

  // Tyre-mark arcs darkening the corners (persist through a lap).
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const m of game.marks) {
    ctx.globalAlpha = Math.min(0.5, m.life / 25) * 0.7;
    ctx.beginPath();
    ctx.moveTo(m.x - Math.cos(m.angle) * 8, m.y - Math.sin(m.angle) * 8);
    ctx.lineTo(m.x + Math.cos(m.angle) * 8, m.y + Math.sin(m.angle) * 8);
    ctx.stroke();
  }
  ctx.restore();

  // Checkpoint gates: faint lines, the next one gold.
  const next = game.player ? game.player.nextGate : 1;
  for (const g of gates) {
    const nx = -Math.sin(g.angle);
    const ny = Math.cos(g.angle);
    ctx.save();
    ctx.strokeStyle = g.index === next ? 'rgba(255,200,40,0.8)' : 'rgba(255,255,255,0.10)';
    ctx.lineWidth = g.index === next ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(g.x - nx * 52, g.y - ny * 52);
    ctx.lineTo(g.x + nx * 52, g.y + ny * 52);
    ctx.stroke();
    ctx.restore();
  }

  // Boost pads: glowing chevron strips.
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 5);
  for (const pad of boostPads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    ctx.fillStyle = `rgba(25,211,255,${0.25 * pulse})`;
    roundRect(ctx, -38, -48, 76, 96, 8);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,200,40,${0.9 * pulse})`;
    ctx.lineWidth = 4;
    for (let k = -1; k <= 1; k += 1) {
      ctx.beginPath();
      ctx.moveTo(-14 + k * 20, -30);
      ctx.lineTo(10 + k * 20, 0);
      ctx.lineTo(-14 + k * 20, 30);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Oil slicks: dark patches with a purple sheen.
  for (const slick of oilSlicks) {
    ctx.save();
    ctx.translate(slick.x, slick.y);
    ctx.fillStyle = 'rgba(8,6,16,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 18, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,80,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 13, 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Start/finish gantry: a chequered band across the track.
  ctx.save();
  ctx.translate(startPoint.x, startPoint.y);
  ctx.rotate(startPoint.angle);
  const sq = 11;
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 10; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f5f5' : '#111111';
      ctx.fillRect(-sq, -55 + c * sq, sq * 2, sq);
    }
  }
  ctx.restore();
}

function drawCar(ctx, car, game) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Headlight cones sweep with steering: they lean with the slide.
  const sweep = Math.max(-0.22, Math.min(0.22, car.slide / 300));
  ctx.save();
  ctx.rotate(sweep);
  const glow = ctx.createLinearGradient(18, 0, 120, 0);
  glow.addColorStop(0, 'rgba(255,240,170,0.20)');
  glow.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(16, -7);
  ctx.lineTo(120, -34);
  ctx.lineTo(120, 34);
  ctx.lineTo(16, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Boost exhaust flames.
  if (car.boostTimer > 0) {
    const fl = 16 + Math.random() * 10;
    ctx.fillStyle = 'rgba(255,170,30,0.9)';
    ctx.beginPath();
    ctx.moveTo(-17, -7);
    ctx.lineTo(-17 - fl, 0);
    ctx.lineTo(-17, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,150,0.9)';
    ctx.beginPath();
    ctx.moveTo(-17, -4);
    ctx.lineTo(-17 - fl * 0.6, 0);
    ctx.lineTo(-17, 4);
    ctx.closePath();
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = car.color;
  roundRect(ctx, -17, -10, 34, 20, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Rear wing.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-19, -12, 5, 24);
  // Canopy.
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.ellipse(2, 0, 9, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.number), -6, 0);
  ctx.restore();
}

function drawMinimap(ctx, game) {
  const x0 = 1030;
  const y0 = 16;
  const w = 234;
  const h = 132;
  ctx.save();
  ctx.fillStyle = 'rgba(5,5,12,0.72)';
  roundRect(ctx, x0, y0, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const b = trackBounds;
  const scale = Math.min((w - 24) / (b.maxX - b.minX), (h - 24) / (b.maxY - b.minY));
  const ox = x0 + 12 + ((w - 24) - (b.maxX - b.minX) * scale) / 2;
  const oy = y0 + 12 + ((h - 24) - (b.maxY - b.minY) * scale) / 2;
  const mx = (x) => ox + (x - b.minX) * scale;
  const my = (y) => oy + (y - b.minY) * scale;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  trackSamples.forEach((p, i) => {
    if (i === 0) ctx.moveTo(mx(p[0]), my(p[1]));
    else ctx.lineTo(mx(p[0]), my(p[1]));
  });
  ctx.closePath();
  ctx.stroke();
  // Next gate highlighted gold.
  const next = game.player ? gates[game.player.nextGate % gates.length] : gates[1];
  if (next) {
    ctx.fillStyle = '#ffc828';
    ctx.beginPath();
    ctx.arc(mx(next.x), my(next.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const car of game.cars) {
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(mx(car.x), my(car.y), car.isPlayer ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud(ctx, game) {
  const p = game.player;
  if (!p) return;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Lap + position, big, top-left. Drift and elimination have no lap
  // total, so they show the current lap only.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'left';
  const lapTotal = game.mode === 'elim' || game.mode === 'drift' ? null : TRACK.laps;
  ctx.fillText(lapTotal ? `LAP ${Math.min(p.lap, lapTotal)}/${lapTotal}` : `LAP ${p.lap}`, 24, 52);
  const pos = game.debug ? game.debug.position() : 4;
  ctx.fillStyle = p.color;
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(ord(pos), 24, 104);
  // Timer + best lap.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(fmt(game.raceTime), 24, 140);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '16px sans-serif';
  ctx.fillText(`BEST ${fmt(game.bestLap)}`, 24, 164);
  // Mode status: drift score + clock, or the elimination countdown.
  if (game.mode === 'drift') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`DRIFT ${Math.round(p.driftScore)}`, 24, 196);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '16px sans-serif';
    ctx.fillText(`TIME ${Math.max(0, Math.ceil(game.driftTimer))}s`, 24, 218);
  } else if (game.mode === 'elim') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '16px sans-serif';
    ctx.fillText(`NEXT ELIMINATION ${Math.max(0, Math.ceil(game.elimTimer))}s`, 24, 196);
  }
  // Speed, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(String(Math.round(Math.abs(p.speed) * 0.36)), 1256, 748);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '16px sans-serif';
  ctx.fillText('km/h', 1256, 772);
  // Boost meter, bottom-centre.
  const bw = 220;
  const bx = (VIEW.width - bw) / 2;
  const by = 756;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, bx, by, bw, 14, 7);
  ctx.fill();
  ctx.fillStyle = p.boostMeter >= 1 ? '#ffc828' : '#19d3ff';
  if (p.boostMeter > 0.01) {
    roundRect(ctx, bx, by, bw * p.boostMeter, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BOOST', VIEW.width / 2, by - 6);
  // Mute state, bottom-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '13px sans-serif';
  ctx.fillText(game.muted ? 'MUTED (M)' : 'SOUND ON (M)', 1256, 700);
  // Toasts.
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px sans-serif';
  game.toasts.forEach((t, i) => {
    ctx.globalAlpha = Math.min(1, t.t);
    ctx.fillStyle = '#ffc828';
    ctx.fillText(t.text, VIEW.width / 2, 190 + i * 34);
  });
  ctx.globalAlpha = 1;
  // Banner (FINAL LAP / SPIN!).
  if (game.banner) {
    ctx.globalAlpha = Math.min(1, game.bannerT);
    ctx.fillStyle = game.banner === 'SPIN!' ? '#ff4040' : '#ffc828';
    ctx.font = 'bold 58px sans-serif';
    ctx.fillText(game.banner, VIEW.width / 2, 300);
    ctx.globalAlpha = 1;
  }
  // Wrong way.
  if (game.wrongWay) {
    ctx.fillStyle = '#ff4040';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('WRONG WAY!', VIEW.width / 2, 250);
  }
  ctx.restore();
}

function drawSpeedLines(ctx, game) {
  const p = game.player;
  if (!p || Math.abs(p.speed) < 420) return;
  const intensity = Math.min(1, (Math.abs(p.speed) - 420) / 300);
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.35 * intensity})`;
  ctx.lineWidth = 2;
  const rng = makeRng(1234 + game.frame);
  for (let i = 0; i < 12; i += 1) {
    const edge = rng();
    let x;
    let y;
    if (edge < 0.5) {
      x = rng() * VIEW.width;
      y = rng() < 0.5 ? rng() * 70 : VIEW.height - rng() * 70;
    } else {
      x = rng() < 0.5 ? rng() * 70 : VIEW.width - rng() * 70;
      y = rng() * VIEW.height;
    }
    const len = 30 + rng() * 50;
    const a = Math.atan2(y - VIEW.height / 2, x - VIEW.width / 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  // Screen-edge glow while boosting.
  if (p.boostTimer > 0) {
    const g = ctx.createRadialGradient(640, 400, 320, 640, 400, 640);
    g.addColorStop(0, 'rgba(255,170,30,0)');
    g.addColorStop(1, 'rgba(255,170,30,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,10,0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const grad = ctx.createLinearGradient(320, 0, 960, 0);
  grad.addColorStop(0, '#19d3ff');
  grad.addColorStop(1, '#ff2d95');
  ctx.fillStyle = grad;
  ctx.font = 'bold 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEON RUSH', VIEW.width / 2, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('18 circuits · 5 modes · 18 cars · 36 medals · 36 feats · 24 parts · 3 cups · 4 weathers', VIEW.width / 2, 156);
  // Track grid: all eighteen circuits on screen, the selected one gold.
  // Arrow keys move between rows; LEFT/RIGHT cycles the track.
  const cols = [240, 640, 1040];
  TRACKS.forEach((t, i) => {
    const x = cols[i % 3];
    const y = 208 + Math.floor(i / 3) * 32;
    const selected = game.sel.track === i;
    ctx.font = selected ? 'bold 18px sans-serif' : '17px sans-serif';
    ctx.fillStyle = selected ? '#ffc828' : 'rgba(255,255,255,0.55)';
    ctx.fillText(`${selected ? '▶ ' : ''}${t.name} (${t.weather})`, x, y);
  });
  // Selection rows: mode / cup / car. Arrow keys move between rows and
  // cycle the values; the active row is gold.
  const mode = MODES[game.sel.mode];
  const cup = CUPS[game.sel.cup];
  const car = GARAGE[game.sel.car];
  const isChamp = mode.id === 'champ';
  const rows = [
    { text: `MODE   ◀  ${mode.name} — ${mode.desc}  ▶`, dim: false },
    { text: isChamp ? `CUP   ◀  ${cup.name} — ${cup.desc}  ▶` : `CUP   ${cup.name} — Championship only`, dim: !isChamp },
    { text: `CAR   ◀  ${car.name} · ${car.class} · ${car.desc}  ▶`, dim: false },
  ];
  rows.forEach((row, i) => {
    const active = game.sel.row === i + 1;
    ctx.font = active ? 'bold 24px sans-serif' : '20px sans-serif';
    ctx.fillStyle = row.dim ? 'rgba(255,255,255,0.35)' : active ? '#ffc828' : 'rgba(255,255,255,0.6)';
    ctx.fillText(row.text, VIEW.width / 2, 408 + i * 44);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '18px sans-serif';
  ctx.fillText('↑ ↓ choose row      ← → change      ENTER start      G garage      B medal wall', VIEW.width / 2, 578);
  ctx.fillText('UP / W accelerate    DOWN / S brake    LEFT / RIGHT steer    SPACE drift', VIEW.width / 2, 610);
  ctx.fillText('Boost pads give a 1.2 s speed boost — oil slicks spin you out. P pause, M mute.', VIEW.width / 2, 642);
  ctx.fillText(`Medals ${medalCount()} / 36      Feats ${featCount()} / 36      Best lap: ${fmt(game.bestLap)}`, VIEW.width / 2, 684);
  const pulse = 0.55 + 0.45 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffc828';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('ENTER or CLICK to start', VIEW.width / 2, 740);
  ctx.restore();
}

// The garage: eighteen cars in four classes, and the 24-part bench — one
// part owned per medal earned, every owned part fitted.
function drawGarage(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,10,0.94)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc828';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('GARAGE', VIEW.width / 2, 88);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('18 cars in 4 classes · 24 parts — one part per medal earned, every owned part fitted', VIEW.width / 2, 126);
  const blocks = [
    { x: 40, y: 155 },
    { x: 660, y: 155 },
    { x: 40, y: 400 },
    { x: 660, y: 400 },
  ];
  CLASSES.forEach((cls, ci) => {
    const b = blocks[ci];
    const cars = GARAGE.filter((c) => c.class === cls);
    ctx.fillStyle = '#19d3ff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${cls} CLASS`, b.x + 10, b.y + 30);
    cars.forEach((car, i) => {
      const y = b.y + 62 + i * 44;
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.arc(b.x + 24, y - 6, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(car.name, b.x + 44, y);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '16px sans-serif';
      ctx.fillText(`${car.topSpeed} top · ${car.accel} acc · ${car.grip} grip — ${car.desc}`, b.x + 150, y);
    });
  });
  const owned = ownedParts();
  const bonuses = partBonuses();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`PARTS — ${owned.length} / 24 fitted`, VIEW.width / 2, 668);
  PARTS.forEach((p, i) => {
    const x = 116 + i * 46;
    const y = 690;
    ctx.fillStyle = i < owned.length ? '#ffc828' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, x, y, 34, 34, 6);
    ctx.fill();
    if (i < owned.length) {
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('✓', x + 17, y + 23);
    }
  });
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Fitted bonus: +${bonuses.topSpeed} top speed · +${bonuses.grip.toFixed(2)} grip · +${bonuses.accel} acceleration`, VIEW.width / 2, 752);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '16px sans-serif';
  ctx.fillText('Press any key to go back', VIEW.width / 2, 784);
  ctx.restore();
}

// The medal wall: all 36 medals in a grid, earned ones gold; feats
// counted underneath.
function drawMedals(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,10,0.94)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc828';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('MEDAL WALL', VIEW.width / 2, 88);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Medals ${medalCount()} / 36 · Feats ${featCount()} / 36`, VIEW.width / 2, 126);
  const earnedSet = new Set(Object.keys(loadMedals()));
  const trunc = (text, maxW) => {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 0 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  };
  MEDALS.forEach((m, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 40 + col * 205;
    const y = 158 + row * 96;
    const earned = earnedSet.has(m.id);
    ctx.fillStyle = earned ? 'rgba(255,200,40,0.16)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x, y, 195, 86, 8);
    ctx.fill();
    ctx.strokeStyle = earned ? '#ffc828' : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = earned ? 2 : 1;
    ctx.stroke();
    ctx.fillStyle = earned ? '#ffc828' : 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(trunc(earned ? '★ ' + m.name : m.name, 183), x + 97, y + 36);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '11px sans-serif';
    ctx.fillText(trunc(m.desc, 183), x + 97, y + 58);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '16px sans-serif';
  ctx.fillText('Press any key to go back', VIEW.width / 2, 770);
  ctx.restore();
}

function drawCountdown(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  const n = Math.ceil(game.countdownT);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 150px sans-serif';
  ctx.fillText(n > 0 ? String(n) : 'GO!', VIEW.width / 2, 420);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Hold still… GO on green', VIEW.width / 2, 480);
  const track = TRACKS[game.sel.track];
  const mode = MODES[game.sel.mode];
  ctx.fillText(`${track.name} · ${mode.name}`, VIEW.width / 2, 520);
  ctx.restore();
}

function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,10,0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, 400);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Press P to resume', VIEW.width / 2, 450);
  ctx.restore();
}

function drawResults(ctx, game) {
  const r = game.results;
  if (!r) return;
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,10,0.85)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc828';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('RESULTS', VIEW.width / 2, 140);
  const pos = r.order.indexOf(game.player) + 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`You finished ${ord(pos)} — ${fmt(r.totalTime)}`, VIEW.width / 2, 190);
  let y = 240;
  // Mode headline: drift score, or the championship standings.
  if (r.mode === 'drift') {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`Drift score ${Math.round(r.driftScore)}`, VIEW.width / 2, y);
    y += 40;
  } else if (r.champStandings) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`Championship — round ${r.champRound} of ${r.champRounds}`, VIEW.width / 2, y);
    y += 36;
    r.champStandings.forEach((s) => {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '20px sans-serif';
      ctx.fillText(`${s.name} — ${s.pts} pts`, VIEW.width / 2, y);
      y += 30;
    });
    y += 6;
  }
  ctx.font = '22px sans-serif';
  r.order.forEach((car, i) => {
    ctx.fillStyle = car.color;
    let label;
    if (r.mode === 'drift') label = `${Math.round(car.driftScore)} pts`;
    else if (car.eliminated) label = 'eliminated';
    else if (car.finished) label = fmt(car.finishTime);
    else label = 'racing';
    ctx.fillText(`${ord(i + 1)}   ${car.name}   ${label}`, VIEW.width / 2, y + i * 36);
  });
  y += r.order.length * 36 + 16;
  // Medal earned this race, if any.
  if (r.earnedMedal) {
    ctx.fillStyle = '#ffc828';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`MEDAL EARNED: ${r.earnedMedal.name}`, VIEW.width / 2, y);
    y += 38;
  }
  // Feat unlocked this race, if any.
  if (r.earnedFeat) {
    ctx.fillStyle = '#19d3ff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`FEAT UNLOCKED: ${r.earnedFeat.name}`, VIEW.width / 2, y);
    y += 38;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '20px sans-serif';
  ctx.fillText(
    `Best lap ${fmt(r.bestLap)}    Boosts ${r.boosts}    Drifts ${r.drifts}    Spins ${r.spins}`,
    VIEW.width / 2,
    y,
  );
  y += 52;
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#19d3ff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press R to race again — instant restart', VIEW.width / 2, y);
  ctx.restore();
}

// Rain streaks for wet circuits: seeded per frame so they shimmer
// without drifting with the game clock.
function drawRain(ctx, game) {
  const rng = makeRng(777 + game.frame);
  ctx.save();
  ctx.strokeStyle = 'rgba(180,200,255,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 60; i += 1) {
    const x = rng() * VIEW.width;
    const y = rng() * VIEW.height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 18);
    ctx.stroke();
  }
  ctx.restore();
}

// Fog banks for foggy circuits: soft drifting blobs plus a light haze
// over the whole view.
function drawFog(ctx, game) {
  const rng = makeRng(4242 + game.frame);
  ctx.save();
  ctx.fillStyle = 'rgba(200,210,225,0.10)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 8; i += 1) {
    const x = rng() * VIEW.width;
    const y = rng() * VIEW.height;
    const r = 90 + rng() * 90;
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, 'rgba(200,210,225,0.16)');
    g.addColorStop(1, 'rgba(200,210,225,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function draw(game) {
  const ctx = game.ctx;
  ctx.save();
  // Subtle camera zoom-out at top speed.
  const speedRatio = game.player ? Math.min(1, Math.abs(game.player.speed) / 750) : 0;
  const zoom = 1 - 0.035 * speedRatio;
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-VIEW.width / 2, -VIEW.height / 2);

  // Backdrop from the circuit theme: sky colour, speckle, grandstands,
  // trees.
  ctx.fillStyle = currentTheme.bg;
  ctx.fillRect(-40, -40, VIEW.width + 80, VIEW.height + 80);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (const s of SPECKLES) {
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  for (const g of GRANDSTANDS) {
    ctx.fillStyle = '#14141f';
    roundRect(ctx, g.x, g.y, g.w, g.h, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(25,211,255,0.25)';
    for (let i = 0; i < g.w / 14; i += 1) {
      ctx.fillRect(g.x + 6 + i * 14, g.y + 7, 8, 8);
    }
  }
  for (const t of TREES) {
    ctx.fillStyle = '#0e2a14';
    ctx.beginPath();
    ctx.arc(t[0], t[1], 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#123a1a';
    ctx.beginPath();
    ctx.arc(t[0] - 4, t[1] - 4, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight glows at the corners.
  for (const f of FLOODS) {
    const g = ctx.createRadialGradient(f[0], f[1], 10, f[0], f[1], 190);
    g.addColorStop(0, 'rgba(255,240,180,0.10)');
    g.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(f[0] - 190, f[1] - 190, 380, 380);
  }

  drawTrack(ctx, game);

  // Weather from the active circuit: rain streaks on wet circuits,
  // fog banks on foggy ones. (v3 checked currentTheme.weather, a field
  // that never existed, so its rain never drew — this is the fix.)
  if (currentWeather === 'Light rain' || currentWeather === 'Storm') drawRain(ctx, game);
  else if (currentWeather === 'Fog') drawFog(ctx, game);

  // Smoke puffs.
  for (const s of game.smoke) {
    ctx.fillStyle = `rgba(200,200,210,${0.4 * (s.life / s.maxLife)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * (1.6 - s.life / s.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }

  // Cars: rivals first, player on top.
  const ordered = [...game.cars].sort((a, b) => (a.isPlayer ? 1 : b.isPlayer ? -1 : 0));
  for (const car of ordered) drawCar(ctx, car, game);

  ctx.restore();

  drawSpeedLines(ctx, game);
  // The garage and medal wall are full screens of their own — the race
  // HUD and minimap stay hidden behind them, not bleeding through.
  if (game.state !== 'title' && game.state !== 'garage' && game.state !== 'medals') {
    drawMinimap(ctx, game);
    drawHud(ctx, game);
  }
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'garage') drawGarage(ctx, game);
  else if (game.state === 'medals') drawMedals(ctx, game);
  else if (game.state === 'countdown') drawCountdown(ctx, game);
  else if (game.state === 'paused') drawPause(ctx);
  else if (game.state === 'results') drawResults(ctx, game);
}
