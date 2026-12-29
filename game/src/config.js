// Polar Curl — rink geometry, teams, magnet tuning and shot weights.
export const VIEW = { width: 1280, height: 720 };

export const RINK = {
  left: 92,
  right: 1192,
  top: 152,
  bottom: 568,
  centerY: 360,
  houseX: 1000,
  houseR: 185,
  rings: [185, 125, 65, 24],
  hogX: 740,
  backLine: 1185,
  hackX: 180,
  launchX: 180,
  stoneR: 22,
};

export const PHYSICS = {
  friction: 54,
  sweepFriction: 28,
  sweepPush: 10,
  curlGain: 6.2,
  sweepCurl: 0.42,
  spinDecay: 0.12,
  magnetK: 520000,
  magnetRange: 370,
  magnetRef: 120,
  restitution: 0.88,
  stopSpeed: 6,
  dt: 1 / 120,
};

export const TEAMS = {
  cinder: {
    name: 'CINDER',
    short: 'CIN',
    body: '#c8343c',
    rim: '#7c1620',
    light: '#ff9a7d',
    glow: '#ff6b52',
  },
  north: {
    name: 'NORTH',
    short: 'NOR',
    body: '#2269c9',
    rim: '#103a7a',
    light: '#8fe0ff',
    glow: '#4db8ff',
  },
};

export const POLARITY = {
  1: { name: 'ATTRACT', glyph: '+', color: '#ffc552', glow: '#ff9e2c' },
  '-1': { name: 'REPEL', glyph: '−', color: '#5ef2e6', glow: '#18c9c2' },
};

export const WEIGHTS = [
  { id: 'guard', label: 'GUARD', speed: 235, key: '1', hint: 'short guard' },
  { id: 'draw', label: 'DRAW', speed: 315, key: '2', hint: 'button' },
  { id: 'firm', label: 'FIRM', speed: 385, key: '3', hint: 'deep draw' },
  { id: 'takeout', label: 'TAKEOUT', speed: 485, key: '4', hint: 'hit & clear' },
];

export const SHOT_CALLS = [
  { id: 'draw', label: 'DRAW' },
  { id: 'guard', label: 'GUARD' },
  { id: 'takeout', label: 'TAKEOUT' },
  { id: 'freeze', label: 'FREEZE' },
];

export const ENDS = 6;
export const STONES_PER_TEAM = 8;

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
