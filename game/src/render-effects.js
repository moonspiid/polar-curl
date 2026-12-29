// Polar Curl — neutral field arcs with directional arrows, granite stones,
// bristle brush trail, sweeper with broom, ejection streaks and impact bursts.
import { RINK, POLARITY, TEAMS, clamp } from './config.js';
import { magnetPairForce } from './physics.js';

const ARC_CORE = '#eef6ff';
const ARC_GLOW = '#9dc7ff';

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
    ctx.globalAlpha = 0.16 + pulse * 0.1;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, RINK.stoneR + 7 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Field arcs use a single ice-white/lavender tone (orange and cyan belong to the poles).
 * Attraction = chevrons pointing inward from both ends; repulsion = chevrons pointing outward.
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
      const t = clamp(f.strength / 38, 0.14, 1);
      const bow = (f.attract ? 1 : -1) * Math.min(dist * 0.22, 85);
      const cx = (a.x + b.x) * 0.5 - (dy / dist) * bow;
      const cy = (a.y + b.y) * 0.5 + (dx / dist) * bow;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.shadowColor = ARC_GLOW;
      ctx.shadowBlur = 14 + 8 * t;
      ctx.strokeStyle = ARC_GLOW;
      ctx.globalAlpha = 0.2 + 0.22 * t;
      ctx.lineWidth = 9 + 7 * t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      ctx.shadowBlur = 5;
      ctx.strokeStyle = ARC_CORE;
      ctx.globalAlpha = 0.72 + 0.24 * t;
      ctx.lineWidth = 2.2 + 2.8 * t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      // Four bold arrowheads. Attraction points toward the other stone at both ends;
      // repulsion points away from the other stone at both ends.
      ctx.shadowBlur = 3;
      ctx.shadowColor = '#3b6ea8';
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
          ctx.fillStyle = '#2c5f9e';
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.moveTo(9 + 3 * t, 0);
          ctx.lineTo(-5, -5.5 - 1.5 * t);
          ctx.lineTo(-5, 5.5 + 1.5 * t);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = ARC_CORE;
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          ctx.moveTo(7 + 2 * t, 0);
          ctx.lineTo(-3, -3.5);
          ctx.lineTo(-3, 3.5);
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
  // Shadow.
  ctx.fillStyle = 'rgba(10,30,50,0.22)';
  ctx.beginPath();
  ctx.ellipse(bx + 8, by + 4, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and torso (dark navy club jacket).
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
  // Head with warm cap.
  ctx.fillStyle = '#f0c9a8';
  ctx.beginPath();
  ctx.arc(bx + 7, by - 104, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a324e';
  ctx.beginPath();
  ctx.arc(bx + 7, by - 109, 12, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bx - 5, by - 110, 24, 4);
  // Broom: shaft + golden bristle head touching the ice.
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

function drawStone(ctx, s, clock, halos) {
  const team = TEAMS[s.team];
  const pol = POLARITY[s.polarity];
  const r = RINK.stoneR;
  ctx.save();
  ctx.fillStyle = 'rgba(16,40,64,0.28)';
  ctx.beginPath();
  ctx.ellipse(s.x + 4, s.y + 6, r * 1.02, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();

  // Long motion streak behind fast stones, especially ejected take-outs.
  const speed = Math.hypot(s.vx, s.vy);
  if (s.moving && speed > 120) {
    const a = Math.atan2(s.vy, s.vx);
    const len = clamp(speed * 0.58, 70, 270);
    const grad = ctx.createLinearGradient(s.x, s.y, s.x - Math.cos(a) * len, s.y - Math.sin(a) * len);
    grad.addColorStop(0, team.body);
    grad.addColorStop(0.35, team.glow);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 1.45;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(s.x - Math.cos(a) * r, s.y - Math.sin(a) * r);
    ctx.lineTo(s.x - Math.cos(a) * len, s.y - Math.sin(a) * len);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const grad = ctx.createRadialGradient(s.x - 7, s.y - 8, 3, s.x, s.y, r);
  grad.addColorStop(0, team.light);
  grad.addColorStop(0.45, team.body);
  grad.addColorStop(1, team.rim);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = team.rim;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r - 4.5, 0, Math.PI * 2);
  ctx.stroke();

  if (halos) {
    ctx.shadowColor = pol.glow;
    ctx.shadowBlur = 8;
  }
  ctx.fillStyle = 'rgba(9,20,34,0.86)';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pol.color;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = pol.color;
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pol.glyph, s.x, s.y + 1);
  ctx.restore();
}

export function drawShockwaves(ctx, waves) {
  ctx.save();
  for (const w of waves) {
    const t = clamp(w.age / w.life, 0, 1);
    ctx.globalAlpha = (1 - t) * 0.8;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 7 * (1 - t) + 1.5;
    ctx.shadowColor = w.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 12 + t * w.maxR, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    const alpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawStones(ctx, state, options = {}) {
  const stones = state.stones.filter((s) => s.active);
  for (const s of stones) drawStone(ctx, s, state.clock, options.halos !== false);
  if (options.sweeper) drawSweeper(ctx, state.activeStone, state.clock);
}

export function addImpactParticles(state, x, y, impulse) {
  const count = Math.min(24, Math.floor(impulse / 22));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + state.rng() * 0.4;
    const v = 70 + state.rng() * 190;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      age: 0,
      life: 0.35 + state.rng() * 0.4,
      size: 2 + state.rng() * 3.5,
      color: i % 3 === 0 ? '#ffe39a' : '#ffffff',
    });
  }
  state.shake = Math.min(9, impulse / 60);
  state.shockwaves.push({ x, y, age: 0, life: 0.65, maxR: 78 + Math.min(70, impulse / 7), color: '#ffd98a' });
}

export function addSweepSparks(state, x, y) {
  for (let i = 0; i < 2; i++) {
    state.particles.push({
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

export function updateEffects(state, dt) {
  for (const m of state.brushMarks) m.age += dt;
  state.brushMarks = state.brushMarks.filter((m) => m.age < 6);
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 90 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const w of state.shockwaves) w.age += dt;
  state.shockwaves = state.shockwaves.filter((w) => w.age < w.life);
  state.shake *= Math.max(0, 1 - dt * 9);
}
