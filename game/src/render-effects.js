// Polar Curl — two-tone magnetic arcs, granite stones, bristle brush trail,
// sweeper with broom, real ejection streaks and crisp impact shockwaves/shards.
import { RINK, POLARITY, TEAMS, clamp } from './config.js';
import { magnetPairForce } from './physics.js';

// Exactly two arc hues: amber for attraction, cyan for repulsion.
const ARC_ATTRACT = { edge: '#ff9f3c', core: '#ffe19a', glow: 'rgba(255,159,60,0.55)' };
const ARC_REPEL = { edge: '#2ee1d5', core: '#c8fff9', glow: 'rgba(46,225,213,0.55)' };

function bezierPoint(x0, y0, cx, cy, x1, y1, t) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

export function drawPolarityHalos(ctx, stones, clock) {
  for (const s of stones) {
    if (!s.active) continue;
    const p = POLARITY[s.polarity];
    const pulse = 0.5 + 0.5 * Math.sin(clock * 3 + s.delivery);
    ctx.save();
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.2 + pulse * 0.14;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, RINK.stoneR + 7 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.35 + pulse * 0.2;
    ctx.setLineDash([4, 5]);
    ctx.lineDashOffset = -clock * 16 * s.polarity;
    ctx.beginPath();
    ctx.arc(s.x, s.y, RINK.stoneR + 13 + pulse * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Crisp magnetic field arcs in two colors: amber = attract, cyan = repel.
 * Arrowheads point inward for attraction and outward for repulsion.
 */
export function drawMagnetArcs(ctx, stones, clock) {
  const active = stones.filter((s) => s.active);
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      const f = magnetPairForce(a, b);
      if (f.strength <= 0.01) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < RINK.stoneR * 2 + 4) continue;
      const t = clamp(f.strength / 38, 0.16, 1);
      const bow = (f.attract ? 1 : -1) * Math.min(dist * 0.22, 85);
      const cx = (a.x + b.x) * 0.5 - (dy / dist) * bow;
      const cy = (a.y + b.y) * 0.5 + (dx / dist) * bow;
      const pal = f.attract ? ARC_ATTRACT : ARC_REPEL;

      ctx.save();
      ctx.lineCap = 'round';
      // Tight halo in the same hue, then a sharp bright core.
      ctx.strokeStyle = pal.glow;
      ctx.globalAlpha = 0.3 + 0.25 * t;
      ctx.lineWidth = 7 + 5 * t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = pal.edge;
      ctx.globalAlpha = 0.75 + 0.25 * t;
      ctx.lineWidth = 3.2 + 1.8 * t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = pal.core;
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 1.2 + 0.8 * t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      // Two chevrons per end travelling along the curve, in the same two-color family.
      for (const end of [0, 1]) {
        for (let k = 0; k < 2; k++) {
          const travel = ((clock * 0.55 + k * 0.5 + i * 0.11) % 1 + 1) % 1;
          const u = end === 0 ? 0.18 + travel * 0.24 : 0.82 - travel * 0.24;
          const p = bezierPoint(a.x, a.y, cx, cy, b.x, b.y, u);
          const p2 = bezierPoint(a.x, a.y, cx, cy, b.x, b.y, clamp(u + (end === 0 ? 0.02 : -0.02), 0, 1));
          const dir = f.attract ? (end === 0 ? 1 : -1) : (end === 0 ? -1 : 1);
          const ang = Math.atan2(p2.y - p.y, p2.x - p.x) + (dir === 1 ? 0 : Math.PI);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.fillStyle = pal.edge;
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          ctx.moveTo(9 + 3 * t, 0);
          ctx.lineTo(-5, -5.5 - 1.5 * t);
          ctx.lineTo(-5, 5.5 + 1.5 * t);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = pal.core;
          ctx.beginPath();
          ctx.moveTo(6 + 2 * t, 0);
          ctx.lineTo(-2, -2.8);
          ctx.lineTo(-2, 2.8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }
}

/** Broad two-lane brush track with diagonal bristle hatching — visually unlike the smooth field arcs. */
export function drawBrushTrail(ctx, marks) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < marks.length; i++) {
    const prev = marks[i - 1];
    const cur = marks[i];
    if (Math.hypot(cur.x - prev.x, cur.y - prev.y) > 70) continue;
    const alpha = clamp(1 - cur.age / 6, 0, 1);
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha * 0.42;
    ctx.strokeStyle = '#e8a24a';
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y - 12);
    ctx.lineTo(cur.x, cur.y - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y + 12);
    ctx.lineTo(cur.x, cur.y + 12);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.72;
    ctx.strokeStyle = '#fff0cc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y - 12);
    ctx.lineTo(cur.x, cur.y - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y + 12);
    ctx.lineTo(cur.x, cur.y + 12);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.globalAlpha = alpha * 0.5;
      ctx.strokeStyle = '#b66e2a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cur.x - 7, cur.y - 24);
      ctx.lineTo(cur.x + 5, cur.y - 2);
      ctx.moveTo(cur.x - 7, cur.y + 0);
      ctx.lineTo(cur.x + 5, cur.y + 22);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Sweeper standing just ahead of the stone with a curling broom sweeping the ice. */
export function drawSweeper(ctx, stone, clock) {
  if (!stone || !stone.active || !stone.moving) return;
  const sway = Math.sin(clock * 9) * 7;
  const bx = stone.x + 48;
  const by = stone.y + 8;
  ctx.save();
  ctx.fillStyle = 'rgba(10,30,50,0.22)';
  ctx.beginPath();
  ctx.ellipse(bx + 8, by + 4, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14263c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(bx + 6, by - 52);
  ctx.lineTo(bx - 8 + sway * 0.3, by - 4);
  ctx.moveTo(bx + 6, by - 52);
  ctx.lineTo(bx + 22 - sway * 0.3, by - 4);
  ctx.stroke();
  ctx.fillStyle = '#c8343c';
  ctx.beginPath();
  ctx.roundRect(bx - 7, by - 92, 27, 44, 9);
  ctx.fill();
  ctx.strokeStyle = '#f5d38a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f0c9a8';
  ctx.beginPath();
  ctx.arc(bx + 7, by - 104, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a324e';
  ctx.beginPath();
  ctx.arc(bx + 7, by - 109, 12, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bx - 5, by - 110, 24, 4);
  const headX = stone.x + 24 + sway;
  const headY = stone.y + 14;
  ctx.strokeStyle = '#8b5a2b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(bx - 2, by - 70);
  ctx.lineTo(headX, headY - 8);
  ctx.stroke();
  ctx.fillStyle = '#d79b4b';
  ctx.strokeStyle = '#7a4d1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(headX - 14, headY - 11, 28, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#fff0c8';
  ctx.lineWidth = 1.5;
  for (let i = -10; i <= 10; i += 5) {
    ctx.beginPath();
    ctx.moveTo(headX + i, headY - 9);
    ctx.lineTo(headX + i + 2, headY + 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStoneBody(ctx, x, y, team, polarity, alpha, streakAngle, streakLen) {
  const pol = POLARITY[polarity];
  const r = RINK.stoneR;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(16,40,64,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 6, r * 1.02, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();

  if (streakLen > 0) {
    const grad = ctx.createLinearGradient(x, y, x - Math.cos(streakAngle) * streakLen, y - Math.sin(streakAngle) * streakLen);
    grad.addColorStop(0, team.body);
    grad.addColorStop(0.35, team.glow);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 1.45;
    ctx.globalAlpha = alpha * 0.72;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(streakAngle) * r, y - Math.sin(streakAngle) * r);
    ctx.lineTo(x - Math.cos(streakAngle) * streakLen, y - Math.sin(streakAngle) * streakLen);
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }

  const grad = ctx.createRadialGradient(x - 7, y - 8, 3, x, y, r);
  grad.addColorStop(0, team.light);
  grad.addColorStop(0.45, team.body);
  grad.addColorStop(1, team.rim);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = team.rim;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r - 4.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(9,20,34,0.86)';
  ctx.beginPath();
  ctx.arc(x, y, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pol.color;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = pol.color;
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pol.glyph, x, y + 1);
  ctx.restore();
}

function drawStone(ctx, s) {
  const speed = Math.hypot(s.vx, s.vy);
  const len = s.moving && speed > 120 ? clamp(speed * 0.58, 70, 270) : 0;
  drawStoneBody(ctx, s.x, s.y, TEAMS[s.team], s.polarity, 1, Math.atan2(s.vy, s.vx), len);
}

/** Stones that genuinely left the sheet (real 'out' events), flying past the boards. */
export function drawEjectedStones(ctx, ejected) {
  for (const e of ejected) {
    const alpha = clamp(1 - e.age / e.life, 0, 1);
    if (alpha <= 0) continue;
    const speed = Math.hypot(e.vx, e.vy);
    drawStoneBody(ctx, e.x, e.y, TEAMS[e.team], e.polarity, alpha, Math.atan2(e.vy, e.vx), clamp(speed * 0.42, 90, 210));
  }
}

export function drawShockwaves(ctx, waves) {
  ctx.save();
  for (const w of waves) {
    const t = clamp(w.age / w.life, 0, 1);
    const r = 12 + t * w.maxR;
    ctx.globalAlpha = (1 - t) * 0.9;
    // Crisp outer ring and a second inner ring.
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 5 * (1 - t) + 1.4;
    ctx.beginPath();
    ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = (1 - t) * 0.55;
    ctx.strokeStyle = '#eafaff';
    ctx.lineWidth = 2 * (1 - t) + 0.8;
    ctx.beginPath();
    ctx.arc(w.x, w.y, r * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    // Radial impact spikes on the expanding front.
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 2.2 * (1 - t) + 0.6;
    ctx.globalAlpha = (1 - t) * 0.75;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + w.seed;
      ctx.beginPath();
      ctx.moveTo(w.x + Math.cos(a) * (r - 4), w.y + Math.sin(a) * (r - 4));
      ctx.lineTo(w.x + Math.cos(a) * (r + 10 * (1 - t)), w.y + Math.sin(a) * (r + 10 * (1 - t)));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    const alpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.globalAlpha = alpha;
    if (p.kind === 'shard') {
      // Sharp triangular ice/granite splinter with a bright edge.
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.len, 0);
      ctx.lineTo(-p.len * 0.45, -p.width);
      ctx.lineTo(-p.len * 0.45, p.width);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawStones(ctx, state, options = {}) {
  const stones = state.stones.filter((s) => s.active);
  for (const s of stones) drawStone(ctx, s);
  if (options.transient !== false) drawEjectedStones(ctx, state.ejected || []);
  if (options.sweeper) drawSweeper(ctx, state.activeStone, state.clock);
}

export function addImpactParticles(state, x, y, impulse) {
  const count = Math.min(42, Math.floor(impulse / 10));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + state.rng() * 0.35;
    const v = 110 + state.rng() * 250;
    const isShard = i % 3 !== 0;
    state.particles.push({
      kind: isShard ? 'shard' : 'spark',
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      rot: a,
      vrot: (state.rng() - 0.5) * 12,
      len: 8 + state.rng() * 10,
      width: 2.4 + state.rng() * 2.6,
      age: 0,
      life: 0.45 + state.rng() * 0.5,
      size: 2 + state.rng() * 3.2,
      color: isShard ? (i % 5 === 0 ? '#ffe39a' : '#eafaff') : '#ffffff',
    });
  }
  state.shake = Math.min(4, impulse / 100);
  state.shockwaves.push({ x, y, age: 0, life: 0.7, maxR: 88 + Math.min(78, impulse / 6), color: '#ffcf72', seed: state.rng() * 6.28 });
  state.shockwaves.push({ x, y, age: 0.04, life: 0.55, maxR: 64 + Math.min(58, impulse / 8), color: '#7fe9ff', seed: state.rng() * 6.28 });
}

export function addSweepSparks(state, x, y) {
  for (let i = 0; i < 2; i++) {
    state.particles.push({
      kind: 'spark',
      x: x - 10 + state.rng() * 20,
      y: y - 14 + state.rng() * 28,
      vx: -40 + state.rng() * 80,
      vy: -30 - state.rng() * 60,
      age: 0,
      life: 0.3 + state.rng() * 0.25,
      size: 1.5 + state.rng() * 2.5,
      color: i === 0 ? '#fff3cf' : '#ffb74d',
    });
  }
}

export function addEjectedStone(state, e) {
  state.ejected.push({
    x: e.x,
    y: e.y,
    vx: e.vx,
    vy: e.vy,
    team: e.team,
    polarity: e.polarity,
    age: 0,
    life: 1.8,
  });
}

export function updateEffects(state, dt) {
  for (const m of state.brushMarks) m.age += dt;
  state.brushMarks = state.brushMarks.filter((m) => m.age < 6);
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 90 * dt;
    if (p.rot !== undefined) p.rot += (p.vrot || 0) * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const w of state.shockwaves) w.age += dt;
  state.shockwaves = state.shockwaves.filter((w) => w.age < w.life);
  for (const e of state.ejected || []) {
    e.age += dt;
    e.x += e.vx * dt * 0.95;
    e.y += e.vy * dt * 0.95;
    e.vx *= Math.max(0, 1 - dt * 2.2);
    e.vy *= Math.max(0, 1 - dt * 2.2);
  }
  state.ejected = (state.ejected || []).filter((e) => e.age < e.life);
  state.shake *= Math.max(0, 1 - dt * 9);
}
