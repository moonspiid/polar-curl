// Polar Curl — main loop, turn orchestration and genuine screenshot presets.
import { PHYSICS, RINK, VIEW, ENDS, STONES_PER_TEAM, TEAMS, clamp } from './config.js';
import { stepStones } from './physics.js';
import { createMatch, currentTeam, createDelivery, launchStone, finishDelivery, advanceEnd } from './state.js';
import { chooseAIShot } from './ai.js';
import { scoreEnd } from './scoring.js';
import { drawEnvironment, drawSheetMarkings } from './render-ice.js';
import { drawMagnetArcs, drawStones, drawBrushTrail, drawParticles, drawShockwaves, addImpactParticles, addSweepSparks, updateEffects } from './render-effects.js';
import { drawTopHud, drawLineScore, drawActionBanner, drawBottomControls, drawEndOverlay } from './render-hud.js';
import { createAudio } from './audio.js';
import { installInput } from './input.js';

function render(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const shakeX = state.shake ? (Math.sin(state.clock * 91) * state.shake) : 0;
  const shakeY = state.shake ? (Math.cos(state.clock * 77) * state.shake) : 0;
  ctx.save();
  ctx.translate(VIEW.width / 2 + shakeX, 360 + shakeY);
  ctx.scale(state.camera.zoom, state.camera.zoom);
  ctx.translate(-state.camera.cx, -state.camera.cy);
  drawEnvironment(ctx, state);
  drawSheetMarkings(ctx, state);
  drawBrushTrail(ctx, state.brushMarks);
  drawMagnetArcs(ctx, state.stones, state.clock);
  drawShockwaves(ctx, state.shockwaves);
  drawStones(ctx, state);
  drawParticles(ctx, state.particles);
  ctx.restore();
  drawTopHud(ctx, state);
  drawLineScore(ctx, state);
  drawActionBanner(ctx, state);
  drawEndOverlay(ctx, state);
  drawBottomControls(ctx, state);
}

function processEvents(state, events, audio) {
  let bigImpacts = 0;
  for (const e of events) {
    if (e.type === 'impact' && e.impulse > 90) {
      addImpactParticles(state, e.x, e.y, e.impulse);
      audio.impact(e.impulse);
      state.stats.impacts++;
      if (e.impulse > 150) bigImpacts++;
    }
  }
  if (bigImpacts >= 2) {
    state.banner = { title: 'DOUBLE TAKEOUT!', sub: 'MAGNETIC COLLISION', until: state.clock + 2.6 };
  } else if (bigImpacts === 1) {
    state.banner = { title: 'TAKEOUT!', sub: 'STONE CLEARED', until: state.clock + 2.0 };
  }
}

export function runScriptedDelivery(state, opts, cfg = {}) {
  const delivery = createDelivery(state, opts);
  state.stones.push(delivery.stone);
  state.activeStone = delivery.stone;
  const events = [];
  const maxTime = cfg.maxTime ?? 14;
  const sweepFrom = cfg.sweepFrom ?? Infinity;
  const sweepTo = cfg.sweepTo ?? Infinity;
  let acc = 0;
  let impactFound = false;
  while (acc < maxTime) {
    const sweeping = acc >= sweepFrom && acc <= sweepTo;
    stepStones(state.stones, PHYSICS.dt, events, sweeping ? { sweeping: true } : null);
    if (sweeping) {
      state.brushMarks.push({ x: delivery.stone.x, y: delivery.stone.y, age: 0 });
      if (Math.floor(acc * 60) % 5 === 0) addSweepSparks(state, delivery.stone.x, delivery.stone.y);
    }
    if (cfg.stopAtImpact && events.some((e) => e.type === 'impact' && e.impulse > 130)) {
      impactFound = true;
      break;
    }
    if (state.stones.every((s) => !s.moving)) break;
    acc += PHYSICS.dt;
    state.clock += PHYSICS.dt;
  }
  for (const e of events) if (e.type === 'impact' && e.impulse > 90) addImpactParticles(state, e.x, e.y, e.impulse);
  state.activeStone = null;
  state.deliveryIndex++;
  return { delivery, events, time: acc, impactFound };
}

export function setupShot(state, shot) {
  state.muted = true;
  state.clock = 0;
  state.camera = { zoom: 1, cx: 640, cy: 360 };
  state.end = 3;
  state.hammer = 'cinder';

  if (shot === 1) {
    state.scores = { cinder: 2, north: 1 };
    state.lineScore = { cinder: [1, 0, 0, 0, 0, 0], north: [0, 1, 0, 0, 0, 0] };
    const script = [
      { team: 'north', weightIndex: 1, aimY: 336, polarity: 1, curlSign: -1 },
      { team: 'cinder', weightIndex: 1, aimY: 384, polarity: -1, curlSign: 1 },
      { team: 'north', weightIndex: 2, aimY: 398, polarity: -1, curlSign: 1 },
      { team: 'cinder', weightIndex: 1, aimY: 320, polarity: 1, curlSign: -1 },
      { team: 'north', weightIndex: 1, aimY: 360, polarity: 1, curlSign: 1 },
      { team: 'cinder', weightIndex: 2, aimY: 366, polarity: -1, curlSign: -1 },
    ];
    for (const opts of script) runScriptedDelivery(state, opts);
    runScriptedDelivery(
      state,
      { team: 'north', weightIndex: 1, aimY: 345, polarity: -1, curlSign: -1 },
      { sweepFrom: 1.0, sweepTo: 2.3, maxTime: 2.25 },
    );
    state.banner = { title: 'MAGNETIC DRAW', sub: 'END 3/6  ·  HAMMER: CINDER', until: 9999 };
    return;
  }

  if (shot === 2) {
    state.scores = { cinder: 2, north: 2 };
    state.lineScore = { cinder: [1, 0, 1, 0, 0, 0], north: [0, 1, 1, 0, 0, 0] };
    state.end = 4;
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 344, polarity: 1, curlSign: -1 });
    runScriptedDelivery(state, { team: 'cinder', weightIndex: 0, aimY: 430, polarity: 1, curlSign: 1 });
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 368, polarity: 1, curlSign: -1 });
    runScriptedDelivery(state, { team: 'cinder', weightIndex: 0, aimY: 300, polarity: -1, curlSign: -1 });
    const hit = runScriptedDelivery(
      state,
      { team: 'cinder', weightIndex: 3, aimY: 356, polarity: -1, curlSign: -1 },
      { stopAtImpact: true, maxTime: 6 },
    );
    const impact = hit.events.find((e) => e.type === 'impact' && e.impulse > 130);
    const cx = impact ? clamp(impact.x, 500, 900) : 900;
    const cy = impact ? clamp(impact.y, 260, 460) : 360;
    state.camera = { zoom: 1.85, cx: clamp(cx - 30, 520, 930), cy: clamp(cy + 5, 280, 430) };
    state.shockwaves.push({ x: impact ? impact.x : cx, y: impact ? impact.y : cy, age: 0.24, life: 0.75, maxR: 155, color: '#ffd98a' });
    state.banner = { title: 'DOUBLE TAKEOUT!', sub: 'OPPOSITE POLES · FULL IMPACT', until: 9999 };
    return;
  }

  if (shot === 3) {
    state.scores = { cinder: 3, north: 2 };
    state.lineScore = { cinder: [1, 0, 1, 1, 0, 0], north: [0, 1, 1, 0, 0, 0] };
    state.end = 4;
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 352, polarity: -1, curlSign: -1 });
    runScriptedDelivery(state, { team: 'cinder', weightIndex: 1, aimY: 392, polarity: 1, curlSign: 1 });
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 330, polarity: -1, curlSign: -1 });
    runScriptedDelivery(state, { team: 'cinder', weightIndex: 2, aimY: 374, polarity: 1, curlSign: -1 });
    const sweeping = runScriptedDelivery(
      state,
      { team: 'north', weightIndex: 1, aimY: 358, polarity: 1, curlSign: 1 },
      { sweepFrom: 0.35, sweepTo: 2.4, maxTime: 2.4 },
    );
    state.camera = { zoom: 1.42, cx: 760, cy: 360 };
    state.banner = { title: 'SWEEP THE ARC', sub: sweeping.delivery.polarity === 1 ? 'GOLD = ATTRACT · CYAN = REPEL' : '', until: 9999 };
    return;
  }

  // Shot 4: full six-end match played by the same physics engine, then the final scorecard.
  state.end = 1;
  state.scores = { cinder: 0, north: 0 };
  state.lineScore = { cinder: [], north: [] };
  state.stones = [];
  state.brushMarks = [];
  state.deliveryIndex = 0;
  for (let end = 1; end <= ENDS; end++) {
    state.end = end;
    state.stones = [];
    state.deliveryIndex = 0;
    for (let d = 0; d < STONES_PER_TEAM * 2; d++) {
      const hammer = state.hammer;
      const team = d % 2 === 0 ? (hammer === 'cinder' ? 'north' : 'cinder') : (hammer === 'cinder' ? 'cinder' : 'north');
      const offset = [-1, -0.5, 0, 0.5, 1][(d + end) % 5] * 33;
      const aimY = RINK.centerY + (team === 'cinder' ? offset * 0.65 : -offset * 1.2);
      const weightIndex = d % 4 === 3 ? 3 : d % 2 ? 2 : 1;
      runScriptedDelivery(state, {
        team,
        weightIndex,
        aimY,
        polarity: (d + end) % 2 === 0 ? 1 : -1,
        curlSign: d % 2 === 0 ? -1 : 1,
      }, { maxTime: 12 });
    }
    const res = scoreEnd(state.stones);
    if (res.winner) {
      state.scores[res.winner] += res.points;
      state.hammer = res.winner === 'cinder' ? 'north' : 'cinder';
    }
    state.lineScore.cinder.push(res.winner === 'cinder' ? res.points : 0);
    state.lineScore.north.push(res.winner === 'north' ? res.points : 0);
    state.lastEnd = res;
  }
  state.phase = 'match';
  state.camera = { zoom: 1, cx: 640, cy: 360 };
  state.banner = { title: 'FINAL SCORECARD', sub: 'POLAR CURL · 6 ENDS', until: 9999 };
}

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed')) || 20261229;
  const state = createMatch(seed);
  const audio = createAudio();
  const presetMode = params.has('shot');
  state.muted = presetMode;
  audio.setMuted(presetMode);

  let acc = 0;
  let deliveryElapsed = 0;
  let magnetPlayed = false;

  installInput(canvas, state, audio, () => {
    acc = 0;
    deliveryElapsed = 0;
    magnetPlayed = false;
  });

  if (params.has('shot')) {
    setupShot(state, Number(params.get('shot')) || 1);
    render(ctx, state);
    window.__POLAR_READY = true;
    return state;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.clock += dt;

    if (state.phase === 'aim' && currentTeam(state) === 'north' && !state.aiThinking) {
      state.aiThinking = true;
      setTimeout(() => {
        if (state.phase === 'aim' && currentTeam(state) === 'north') {
          const choice = chooseAIShot(state, 'north');
          const delivery = createDelivery(state, { team: 'north', ...choice });
          launchStone(state, delivery);
          acc = 0;
          deliveryElapsed = 0;
          magnetPlayed = false;
          state.banner = { title: choice.polarity === 1 ? 'AI: ATTRACT' : 'AI: REPEL', sub: 'NORTH SKIP CALLS THE SHOT', until: state.clock + 1.3 };
          audio.release(delivery.polarity);
        }
        state.aiThinking = false;
      }, 260);
    }

    if (state.phase === 'delivery') {
      deliveryElapsed += dt;
      acc += dt;
      const events = [];
      let settled = false;
      while (acc >= PHYSICS.dt && !settled) {
        acc -= PHYSICS.dt;
        settled = stepStones(state.stones, PHYSICS.dt, events, state.sweeping ? { sweeping: true } : null);
      }
      if (state.sweeping && state.activeStone?.active) {
        state.brushMarks.push({ x: state.activeStone.x, y: state.activeStone.y, age: 0 });
        if (Math.random() < 0.55) addSweepSparks(state, state.activeStone.x, state.activeStone.y);
      }
      if (!magnetPlayed && state.activeStone?.active) {
        const near = state.stones.some((s) => s !== state.activeStone && s.active && Math.hypot(s.x - state.activeStone.x, s.y - state.activeStone.y) < 220);
        if (near) {
          magnetPlayed = true;
          audio.magnet(state.activeStone.polarity === 1);
        }
      }
      processEvents(state, events, audio);
      if (settled || deliveryElapsed > 13) {
        audio.sweepStop();
        state.sweeping = false;
        finishDelivery(state);
        if (state.phase === 'end') audio.bell();
      }
    }

    updateEffects(state, dt);
    render(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__POLAR_READY = true;
  window.__POLAR_STATE = state;
  return state;
}
