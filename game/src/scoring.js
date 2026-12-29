// Polar Curl — house measurement and end scoring.
import { RINK } from './config.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - RINK.houseX, stone.y - RINK.centerY);
}

export function stonesInHouse(stones) {
  return stones
    .filter((s) => s.active && distanceToButton(s) <= RINK.houseR - RINK.stoneR * 0.35)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
}

export function scoreEnd(stones) {
  const inside = stonesInHouse(stones);
  if (inside.length === 0) return { winner: null, points: 0, ranking: [] };
  const winner = inside[0].team;
  let points = 0;
  for (const s of inside) {
    if (s.team !== winner) break;
    points++;
  }
  return { winner, points, ranking: inside };
}
