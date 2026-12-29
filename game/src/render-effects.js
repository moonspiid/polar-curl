// Polar Curl — magnetic field arcs, granite stones, brush trail and impact particles.
import { RINK, POLARITY, TEAMS, clamp } from './config.js';
import { magnetPairForce } from './physics.js';

function bezierPoint(x0, y0, cx, cy, x1, y1, t) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

export function drawMagnetArcs(ctx, stones, clock) {
  const active = stones.filter((s) => s.active);
  for (const s of active) {
    const p = POLARITY[s.polarity];
    const pulse = 0.5 + 0.5 * Math.sin(clock * 3 + s.delivery);
    ctx.save();
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.16 + pulse * 0.12;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, RINK.stoneR + 8 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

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
      const t = clamp(f.strength / 38, 0.12, 1);
      const color = f.attract ? POLARITY[1] : POLARITY[-1];
      const bow = (f.attract ? 1 : -1) * Math.min(dist * 0.24, 95);
      const cx = (a.x + b.x) * 0.5 - (dy / dist) * bow;
      const cy = (a.y + b.y) * 0.5 + (dx / dist) * bow;

      ctx.save();
      ctx.lineCap = 'round';
      // Wide luminous halo so the arcs read instantly even in a thumbnail.
      ctx.shadowColor = color.glow;
      ctx.shadowBlur = 16 + 10 * t;
      ctx.strokeStyle = color.glow;
      ctx.globalAlpha = 0.22 + 0.28 * t;
      ctx.lineWidth = 9 + 8 * t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      ctx.shadowBlur = 8;
      ctx.strokeStyle = color.color;
      ctx.globalAlpha = 0.55 + 0.4 * t;
      ctx.lineWidth = 2.4 + 3.6 * t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      // Animated directional chevrons: inward for attraction, outward for repulsion.
      ctx.shadowBlur = 6;
      ctx.fillStyle = color.color;
      ctx.globalAlpha = 0.9;
      for (let k = 0; k < 3; k++) {
        const u = ((clock * (f.attract ? 0.55 : -0.55) + k / 3 + i * 0.17) % 1 + 1) % 1;
        const p = bezierPoint(a.x, a.y, cx, cy, b.x, b.y, u);
        const p2 = bezierPoint(a.x, a.y, cx, cy, b.x, b.y, clamp(u + 0.02, 0, 1));
        const ang = Math.atan2(p2.y - p.y, p2.x - p.x) + (f.attract ? 0 : Math.PI);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(6 + 3 * t, 0);
        ctx.lineTo(-5, -4.5 - 2 * t);
        ctx.lineTo(-5, 4.5 + 2 * t);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }
}

function drawStone(ctx, s, clock) {
  const team = TEAMS[s.team];
  const pol = POLARITY[s.polarity];
  const r = RINK.stoneR;
  ctx.save();
  ctx.fillStyle = 'rgba(16,40,64,0.28)';
  ctx.beginPath();
  ctx.ellipse(s.x + 4, s.y + 6, r * 1.02, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();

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

  // Granite handle ring and polarity core.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r - 4.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowColor = pol.glow;
  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(9,20,34,0.82)';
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

  // Moving-stone speed gleam.
  if (s.moving) {
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > 40) {
      const a = Math.atan2(s.vy, s.vx);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x - Math.cos(a) * (r + 5), s.y - Math.sin(a) * (r + 5));
      ctx.lineTo(s.x - Math.cos(a) * (r + 26), s.y - Math.sin(a) * (r + 26));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBrushTrail(ctx, marks) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < marks.length; i++) {
    const prev = marks[i - 1];
    const cur = marks[i];
    const dist = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    if (dist > 80) continue;
    const alpha = clamp(1 - cur.age / 5.5, 0, 1);
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha * 0.36;
    ctx.strokeStyle = '#ffb74d';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y - 8);
    ctx.lineTo(cur.x, cur.y - 8);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.7;
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y - 8);
    ctx.lineTo(cur.x, cur.y - 8);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y + 9);
    ctx.lineTo(cur.x, cur.y + 9);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawShockwaves(ctx, waves) {
  ctx.save();
  for (const w of waves) {
    const t = clamp(w.age / w.life, 0, 1);
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 8 * (1 - t) + 1.5;
    ctx.shadowColor = w.color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 12 + t * w.maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = (1 - t) * 0.28;
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 8 + t * w.maxR * 0.6, 0, Math.PI * 2);
    ctx.fill();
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

export function drawStones(ctx, state) {
  const stones = state.stones.filter((s) => s.active);
  for (const s of stones) drawStone(ctx, s, state.clock);
}

export function addImpactParticles(state, x, y, impulse) {
  const count = Math.min(24, Math.floor(impulse / 22));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + state.rng() * 0.4;
    const v = 70 + state.rng() * 190;
    state.particles.push({
      x,
      y,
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
  state.brushMarks = state.brushMarks.filter((m) => m.age < 5.5);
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
