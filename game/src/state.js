// Polar Curl — match state, delivery order and deterministic turn flow.
import { ENDS, STONES_PER_TEAM, WEIGHTS, RINK, mulberry32 } from './config.js';
import { createStone, stepStones } from './physics.js';
import { scoreEnd } from './scoring.js';

export function createMatch(seed = 20261229) {
  const state = {
    seed,
    rng: mulberry32(seed),
    end: 1,
    endTotal: ENDS,
    hammer: 'cinder',
    scores: { cinder: 0, north: 0 },
    lineScore: { cinder: [], north: [] },
    stones: [],
    deliveryIndex: 0,
    phase: 'aim', // aim -> delivery -> settle -> end -> match
    playerTeam: 'cinder',
    weightIndex: 1,
    polarity: 1,
    curlSign: -1,
    aimX: RINK.houseX,
    aimY: RINK.centerY,
    activeStone: null,
    sweeping: false,
    pointer: { x: RINK.houseX, y: RINK.centerY },
    camera: { zoom: 1, cx: 640, cy: 360 },
    banner: { title: 'POLAR CURL', sub: 'MAGNETIC BONSPIEL', until: 2.2 },
    effects: [],
    particles: [],
    shockwaves: [],
    ejected: [],
    brushMarks: [],
    settlementTimer: 0,
    clock: 0,
    shake: 0,
    stats: { takeouts: 0, impacts: 0, magnetWins: 0 },
    lastEnd: null,
    muted: false,
    aiThinking: false,
    predictedPath: null,
    presentation: { cleanFinal: false, sweeper: false, showReady: false },
    ui: { mute: { x: 280, y: 9, w: 118, h: 42 } },
  };
  return state;
}

export function throwOrder(hammer) {
  const other = hammer === 'cinder' ? 'north' : 'cinder';
  const order = [];
  for (let i = 0; i < STONES_PER_TEAM * 2; i++) order.push(i % 2 === 0 ? other : hammer);
  return order;
}

export function currentTeam(state) {
  return throwOrder(state.hammer)[state.deliveryIndex] ?? null;
}

export function createDelivery(state, options = {}) {
  const team = options.team ?? currentTeam(state);
  const weight = WEIGHTS[options.weightIndex ?? state.weightIndex];
  const polarity = options.polarity ?? state.polarity;
  const curlSign = options.curlSign ?? state.curlSign;
  const aimX = options.aimX ?? state.aimX;
  const aimY = options.aimY ?? state.aimY;
  const angle = Math.atan2(aimY - RINK.centerY, Math.max(120, aimX - RINK.launchX));
  const speed = weight.speed;
  const spin = curlSign * (0.75 + state.rng() * 0.35);
  const stone = createStone(
    `e${state.end}-d${state.deliveryIndex}`,
    state.deliveryIndex,
    team,
    polarity,
    RINK.launchX,
    RINK.centerY,
    Math.cos(angle) * speed,
    Math.sin(angle) * speed,
    spin,
  );
  return { stone, weight, polarity, curlSign, angle };
}

export function launchStone(state, delivery) {
  state.stones.push(delivery.stone);
  state.activeStone = delivery.stone;
  state.phase = 'delivery';
  state.sweeping = false;
  state.settlementTimer = 0;
}

export function simulateDelivery(state, delivery, maxSeconds = 14) {
  const clone = state.stones.map((s) => ({ ...s, brush: [] }));
  const stone = { ...delivery.stone, brush: [] };
  clone.push(stone);
  const events = [];
  const path = [{ x: stone.x, y: stone.y }];
  const steps = Math.ceil(maxSeconds / (1 / 60));
  for (let i = 0; i < steps; i++) {
    const done = stepStones(clone, 1 / 60, events, null);
    if (i % 6 === 0 && stone.active) path.push({ x: stone.x, y: stone.y });
    if (done || !stone.active) break;
  }
  return { stones: clone, events, stone, path };
}

export function finishDelivery(state) {
  state.activeStone = null;
  state.sweeping = false;
  state.deliveryIndex++;
  if (state.deliveryIndex >= STONES_PER_TEAM * 2) {
    const result = scoreEnd(state.stones);
    state.lastEnd = result;
    if (result.winner) {
      state.scores[result.winner] += result.points;
      state.hammer = result.winner === 'cinder' ? 'north' : 'cinder';
    }
    state.lineScore.cinder.push(result.winner === 'cinder' ? result.points : 0);
    state.lineScore.north.push(result.winner === 'north' ? result.points : 0);
    state.phase = 'end';
    state.banner = {
      title: result.winner ? `${result.winner.toUpperCase()} +${result.points}` : 'BLANK END',
      sub: result.winner ? 'HAMMER TO ' + state.hammer.toUpperCase() : 'HAMMER HOLDS',
      until: state.clock + 3.4,
    };
  } else {
    state.phase = 'aim';
  }
}

export function advanceEnd(state) {
  if (state.end >= state.endTotal) {
    state.phase = 'match';
    const won = state.scores.cinder > state.scores.north ? 'CINDER' : state.scores.north > state.scores.cinder ? 'NORTH' : 'DRAW';
    state.banner = { title: `${won} WINS`, sub: `${state.scores.cinder} — ${state.scores.north}`, until: 99999 };
    return;
  }
  state.end++;
  state.deliveryIndex = 0;
  state.stones = [];
  state.brushMarks = [];
  state.particles = [];
  state.effects = [];
  state.phase = 'aim';
  state.banner = { title: `END ${state.end} / ${state.endTotal}`, sub: `HAMMER: ${state.hammer.toUpperCase()}`, until: state.clock + 1.8 };
}
