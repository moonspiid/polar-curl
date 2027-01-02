// Polar Curl — main loop, turn orchestration and genuine screenshot presets.
import { PHYSICS, RINK, VIEW, ENDS, STONES_PER_TEAM, TEAMS, clamp } from './config.js';
import { stepStones } from './physics.js';
import { createMatch, currentTeam, createDelivery, launchStone, finishDelivery, advanceEnd, simulateDelivery } from './state.js';
import { chooseAIShot } from './ai.js';
import { scoreEnd } from './scoring.js';
import { drawEnvironment, drawSheetMarkings } from './render-ice.js';
import { drawPolarityHalos, drawMagnetArcs, drawStones, drawBrushTrail, drawParticles, drawShockwaves, addImpactParticles, addSweepSparks, addEjectedStone, updateEffects } from './render-effects.js';
import { drawTopHud, drawLineScore, drawActionBanner, drawBottomControls, drawEndOverlay } from './render-hud.js';
import { createAudio } from './audio.js';
import { installInput } from './input.js';

function render(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  // Full-sheet framing: the entire rink, boards and house stay inside the frame at all times.
  // Only a tiny impact shake is allowed; camera zoom/pan never crops the sheet.
  const shake = clamp(state.shake || 0, 0, 4);
  const shakeX = shake ? Math.sin(state.clock * 91) * shake : 0;
  const shakeY = shake ? Math.cos(state.clock * 77) * shake : 0;
  ctx.save();
  ctx.translate(VIEW.width / 2 + shakeX, VIEW.height / 2 + shakeY);
  ctx.translate(-VIEW.width / 2, -VIEW.height / 2);
  const clean = Boolean(state.presentation?.cleanFinal);
  drawEnvironment(ctx, state);
  drawSheetMarkings(ctx, state);
  if (!clean) {
    drawBrushTrail(ctx, state.brushMarks);
    drawPolarityHalos(ctx, state.stones, state.clock);
    drawMagnetArcs(ctx, state.stones, state.clock);
    drawShockwaves(ctx, state.shockwaves);
  }
  drawStones(ctx, state, { halos: !clean, sweeper: state.sweeping || state.presentation?.sweeper, transient: !clean });
  if (!clean) drawParticles(ctx, state.particles);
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
    } else if (e.type === 'out') {
      addEjectedStone(state, e);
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
  let impactTime = null;
  while (acc < maxTime) {
    const sweeping = acc >= sweepFrom && acc <= sweepTo;
    stepStones(state.stones, PHYSICS.dt, events, sweeping ? { sweeping: true } : null);
    if (sweeping) {
      state.brushMarks.push({ x: delivery.stone.x, y: delivery.stone.y, age: 0 });
      if (Math.floor(acc * 60) % 5 === 0) addSweepSparks(state, delivery.stone.x, delivery.stone.y);
    }
    if (cfg.stopAtImpact && impactTime === null && events.some((e) => e.type === 'impact' && e.impulse > 130)) {
      impactFound = true;
      impactTime = acc;
      if (cfg.afterImpact === undefined) break;
    }
    if (impactTime !== null && cfg.afterImpact !== undefined && acc >= impactTime + cfg.afterImpact) break;
    if (impactTime === null && state.stones.every((s) => !s.moving)) break;
    acc += PHYSICS.dt;
    state.clock += PHYSICS.dt;
  }
  for (const e of events) {
    if (e.type === 'impact' && e.impulse > 90) addImpactParticles(state, e.x, e.y, e.impulse);
    else if (e.type === 'out') addEjectedStone(state, e);
  }
  state.activeStone = null;
  state.deliveryIndex++;
  return { delivery, events, time: acc, impactFound };
}

function clearTransients(state) {
  state.ejected = [];
  state.shockwaves = [];
  state.particles = [];
  state.brushMarks = [];
  state.shake = 0;
}

export function setupShot(state, shot) {
  state.muted = false;
  state.clock = 0;
  state.camera = { zoom: 1, cx: 640, cy: 360 };
  state.presentation = { cleanFinal: false, sweeper: false, showReady: false };
  state.predictedPath = null;
  state.readyStone = null;
  state.shockwaves = [];
  state.particles = [];
  state.ejected = [];
  state.brushMarks = [];

  if (shot === 1) {
    // Wide aiming view: both teams around the house, a ready stone on the hack,
    // and a predicted curved trajectory computed by the real physics engine.
    state.end = 3;
    state.hammer = 'cinder';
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
    state.phase = 'aim';
    state.deliveryIndex = 7; // cinder's turn
    state.presentation.showReady = true;
    state.readyStone = { x: RINK.launchX, y: RINK.centerY };
    state.weightIndex = 1;
    state.polarity = 1;
    state.curlSign = -1;
    state.aimY = 368;
    const predicted = simulateDelivery(state, createDelivery(state, { team: 'cinder', weightIndex: 1, aimY: 368, polarity: 1, curlSign: -1 }));
    state.predictedPath = predicted.path;
    clearTransients(state);
    state.banner = { title: 'LINE UP THE ARC', sub: 'OPPOSITES ATTRACT · SAME REPEL', until: 9999 };
    return;
  }

  if (shot === 2) {
    // Genuine double takeout: two north stones are struck and leave the sheet
    // ('out' events from the real physics engine) in opposite directions.
    state.end = 4;
    state.hammer = 'cinder';
    state.scores = { cinder: 2, north: 2 };
    state.lineScore = { cinder: [1, 0, 1, 0, 0, 0], north: [0, 1, 1, 0, 0, 0] };
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 340, polarity: 1, curlSign: -1 });
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 360, polarity: -1, curlSign: 1 });
    const hit = runScriptedDelivery(
      state,
      { team: 'cinder', weightIndex: 3, aimY: 315, polarity: 1, curlSign: 1 },
      { maxTime: 8 },
    );
    const impacts = hit.events.filter((e) => e.type === 'impact' && e.impulse > 130);
    const outs = hit.events.filter((e) => e.type === 'out' && e.team === 'north');
    state.stats.impacts += impacts.length;
    for (const e of impacts) state.stats.takeouts++;
    // Let the ejections travel visibly past the boards and the shockwaves bloom.
    for (let i = 0; i < 17; i++) updateEffects(state, 1 / 60);
    state.phase = 'delivery';
    state.camera = { zoom: 1, cx: 640, cy: 360 };
    state.banner = {
      title: 'DOUBLE TAKEOUT!',
      sub: `${outs.length} STONES EJECTED · MAGNETIC HIT`,
      until: 9999,
    };
    return;
  }

  if (shot === 3) {
    // Sweeper with broom in front of the stone; bristle track distinct from field arcs.
    state.end = 4;
    state.hammer = 'cinder';
    state.scores = { cinder: 3, north: 2 };
    state.lineScore = { cinder: [1, 0, 1, 1, 0, 0], north: [0, 1, 1, 0, 0, 0] };
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 352, polarity: -1, curlSign: -1 });
    runScriptedDelivery(state, { team: 'cinder', weightIndex: 1, aimY: 392, polarity: 1, curlSign: 1 });
    runScriptedDelivery(state, { team: 'north', weightIndex: 1, aimY: 330, polarity: -1, curlSign: -1 });
    runScriptedDelivery(state, { team: 'cinder', weightIndex: 2, aimY: 374, polarity: 1, curlSign: -1 });
    state.particles = [];
    state.brushMarks = [];
    state.shockwaves = [];
    state.ejected = [];
    const sweeping = runScriptedDelivery(
      state,
      { team: 'cinder', weightIndex: 1, aimY: 358, polarity: 1, curlSign: 1 },
      { sweepFrom: 0.35, sweepTo: 2.4, maxTime: 2.35 },
    );
    state.activeStone = sweeping.delivery.stone;
    state.phase = 'delivery';
    state.sweeping = true;
    state.presentation.sweeper = true;
    state.camera = { zoom: 1, cx: 640, cy: 360 };
    state.banner = { title: 'SWEEP THE ARC', sub: 'BRUSH LANE STRAIGHTENS THE CURL', until: 9999 };
    return;
  }

  // Shot 4: full six-end match played by the same physics engine, then a clean final scorecard.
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
      const offset = [-1, -0.5, 0, 0.5, 1][(d + end) % 5] * 34;
      const aimY = RINK.centerY + (team === 'cinder' ? offset * 0.7 : -offset * 1.2);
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
  state.presentation.cleanFinal = true;
  state.camera = { zoom: 1, cx: 640, cy: 360 };
  state.banner = null;
  clearTransients(state);
}

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed')) || 20261229;
  const state = createMatch(seed);
  const audio = createAudio();
  // Sound stays on by default; WebAudio is unlocked only on the first user gesture.
  state.muted = false;
  audio.setMuted(false);

  let acc = 0;
  let deliveryElapsed = 0;
  let magnetPlayed = false;
  let lastAimSig = '';
  let lastPredict = 0;

  installInput(canvas, state, audio, () => {
    acc = 0;
    deliveryElapsed = 0;
    magnetPlayed = false;
  });

  if (params.has('shot')) {
    setupShot(state, Number(params.get('shot')) || 1);
    render(ctx, state);
    window.__POLAR_READY = true;
    window.__POLAR_STATE = state;
    return state;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.clock += dt;

    if (state.phase === 'aim' && currentTeam(state) === state.playerTeam) {
      const sig = `${state.aimY}|${state.weightIndex}|${state.polarity}|${state.curlSign}|${state.stones.length}`;
      if (sig !== lastAimSig && now - lastPredict > 180) {
        lastAimSig = sig;
        lastPredict = now;
        state.predictedPath = simulateDelivery(state, createDelivery(state, { team: state.playerTeam })).path;
      }
    } else {
      state.predictedPath = null;
    }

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
          state.banner = { title: choice.polarity === 1 ? 'AI: PÔLE +' : 'AI: PÔLE −', sub: 'NORTH SKIP CALLS THE SHOT', until: state.clock + 1.3 };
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
      const live = state.activeStone && state.activeStone.active;
      audio.glide(live ? Math.hypot(state.activeStone.vx, state.activeStone.vy) : 0);
      if (settled || deliveryElapsed > 13) {
        audio.glideStop();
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
