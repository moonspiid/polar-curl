// Polar Curl — tactical AI skip that searches real magnetic deliveries.
import { RINK, WEIGHTS, clamp } from './config.js';
import { createDelivery, simulateDelivery } from './state.js';
import { distanceToButton, scoreEnd } from './scoring.js';

function evaluate(state, outcome, team) {
  const rival = team === 'cinder' ? 'north' : 'cinder';
  const endResult = scoreEnd(outcome.stones);
  let score = 0;
  if (endResult.winner === team) score += 18 + endResult.points * 14;
  else if (endResult.winner === rival) score -= 18 + endResult.points * 14;

  const shooter = outcome.stone;
  if (shooter.active) {
    const d = distanceToButton(shooter);
    score += clamp((RINK.houseR - d) / 40, -2, 4);
    if (d < 55) score += 5;
    if (shooter.delivery >= 12 && d < 95) score += 4; // hammer value
  } else {
    const knocked = outcome.events.filter((e) => e.type === 'impact' && e.impulse > 120);
    score += knocked.length * 3;
  }

  // Reward pulling an opponent stone out of the button and keeping our own shot stone.
  for (const s of outcome.stones) {
    if (!s.active) continue;
    const d = distanceToButton(s);
    if (d > RINK.houseR) continue;
    const closeness = (RINK.houseR - d) / RINK.houseR;
    score += (s.team === team ? 1 : -1) * closeness * 7;
  }
  return score;
}

/** Pick the best magnetic shot by simulating candidate deliveries with real physics. */
export function chooseAIShot(state, team) {
  const targets = [RINK.centerY - 110, RINK.centerY - 55, RINK.centerY, RINK.centerY + 55, RINK.centerY + 110];
  const weights = state.deliveryIndex < 4 ? [0, 1, 2] : [1, 2, 3];
  const polarities = [1, -1];
  const curls = [-1, 1];
  let best = null;
  let bestScore = -Infinity;

  for (const weightIndex of weights) {
    for (const aimY of targets) {
      for (const polarity of polarities) {
        for (const curlSign of curls) {
          const delivery = createDelivery(state, { team, weightIndex, aimX: RINK.houseX, aimY, polarity, curlSign });
          const outcome = simulateDelivery(state, delivery, 12);
          const value = evaluate(state, outcome, team) + state.rng() * 0.8;
          if (value > bestScore) {
            bestScore = value;
            best = { weightIndex, aimX: RINK.houseX, aimY, polarity, curlSign };
          }
        }
      }
    }
  }
  return best ?? { weightIndex: 1, aimX: RINK.houseX, aimY: RINK.centerY, polarity: 1, curlSign: -1 };
}
