// Polar Curl — stone motion, curling friction, sweeping and pairwise magnet forces.
import { PHYSICS, RINK, clamp } from './config.js';

let nextStoneId = 1;

export function createStone(id, delivery, team, polarity, x, y, vx, vy, spin) {
  return {
    id: id ?? `s${nextStoneId++}`,
    delivery,
    team,
    polarity,
    x,
    y,
    vx,
    vy,
    spin,
    active: true,
    moving: true,
    swept: false,
    impacts: 0,
    brush: [],
  };
}

/**
 * Pairwise magnet force on stone `a` from stone `b`.
 * Opposite poles attract (+ toward b), equal poles repel (- away from b).
 * Returns { fx, fy, strength, attract } for rendering as a big colored arc.
 */
export function magnetPairForce(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const d = Math.sqrt(d2);
  if (d > PHYSICS.magnetRange || d < 0.001) return { fx: 0, fy: 0, strength: 0, attract: a.polarity !== b.polarity };
  const scale = PHYSICS.magnetRef / Math.max(d, 34);
  const falloff = clamp((PHYSICS.magnetRange - d) / 90, 0, 1);
  const mag = (PHYSICS.magnetK / (PHYSICS.magnetRef * PHYSICS.magnetRef)) * scale * scale * falloff;
  const sign = a.polarity !== b.polarity ? 1 : -1;
  return { fx: (dx / d) * mag * sign, fy: (dy / d) * mag * sign, strength: mag, attract: sign > 0 };
}

function resolveCollision(a, b, events, dt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = RINK.stoneR * 2 - 1;
  if (dist >= minDist || dist < 0.0001) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) * 0.5 + 0.05;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const sep = rvx * nx + rvy * ny;
  if (sep > 0) return;
  const impulse = -(1 + PHYSICS.restitution) * sep * 0.5;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
  a.spin *= 0.72;
  b.spin *= 0.72;
  a.moving = true;
  b.moving = true;
  a.impacts++;
  b.impacts++;
  if (events && impulse > 45) {
    events.push({ type: 'impact', x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, impulse, a: a.id, b: b.id, dt });
  }
}

/**
 * Advance stones by dt. `sweep` may be { sweeping, targetX, targetY } or null.
 * Events are appended to `events` when provided.
 */
export function stepStones(stones, dt = PHYSICS.dt, events = null, sweep = null) {
  for (const s of stones) {
    if (!s.active || !s.moving) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed < 0.001) {
      s.vx = 0;
      s.vy = 0;
      s.moving = false;
      continue;
    }
    const sweeping = Boolean(sweep?.sweeping) && speed > 20;
    if (sweeping) s.swept = true;
    const ux = s.vx / speed;
    const uy = s.vy / speed;

    // Ice friction + optional brush warmth (lower friction, slight forward drive).
    const decel = sweeping ? PHYSICS.sweepFriction : PHYSICS.friction;
    const push = sweeping ? PHYSICS.sweepPush : 0;
    let ax = -ux * decel + ux * push;
    let ay = -uy * decel + uy * push;

    // Curl: side acceleration perpendicular to travel, strongest as the stone slows,
    // reduced by sweeping (straightens the line).
    const curlScale = clamp(speed / 300, 0.18, 1.15);
    const curl = s.spin * PHYSICS.curlGain * curlScale * (sweeping ? PHYSICS.sweepCurl : 1);
    ax += -uy * curl;
    ay += ux * curl;

    // Pairwise magnetic attraction / repulsion.
    for (const other of stones) {
      if (other === s || !other.active) continue;
      const f = magnetPairForce(s, other);
      ax += f.fx;
      ay += f.fy;
    }

    s.vx += ax * dt;
    s.vy += ay * dt;
    s.spin *= 1 - PHYSICS.spinDecay * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (sweeping) {
      s.brush.push({ x: s.x, y: s.y, age: 0 });
      if (s.brush.length > 180) s.brush.shift();
    }

    if (s.vx > -5 && Math.hypot(s.vx, s.vy) < PHYSICS.stopSpeed) {
      s.vx = 0;
      s.vy = 0;
      s.moving = false;
    }

    const r = RINK.stoneR;
    if (s.y < RINK.top + r || s.y > RINK.bottom - r || s.x > RINK.right || s.x < RINK.left) {
      s.active = false;
      s.moving = false;
      if (events) events.push({ type: 'out', x: s.x, y: s.y, vx: s.vx, vy: s.vy, team: s.team, polarity: s.polarity, id: s.id, dt });
    }
  }

  // A collision in the previous step can push a resting stone past the sheet edge.
  for (const s of stones) {
    if (!s.active || s.moving) continue;
    const r = RINK.stoneR;
    if (s.y < RINK.top + r || s.y > RINK.bottom - r || s.x > RINK.right || s.x < RINK.left) {
      s.active = false;
      if (events) events.push({ type: 'out', x: s.x, y: s.y, vx: s.vx, vy: s.vy, team: s.team, polarity: s.polarity, id: s.id, dt });
    }
  }

  for (let i = 0; i < stones.length; i++) {
    if (!stones[i].active) continue;
    for (let j = i + 1; j < stones.length; j++) {
      if (!stones[j].active) continue;
      resolveCollision(stones[i], stones[j], events, dt);
    }
  }
  return stones.every((s) => !s.moving);
}
