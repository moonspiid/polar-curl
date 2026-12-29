import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreEnd } from '../game/src/scoring.js';
import { RINK } from '../game/src/config.js';

const stone = (team, dx, dy, id) => ({ id, team, x: RINK.houseX + dx, y: RINK.centerY + dy, active: true });

test('the team with the shot stone scores every stone closer than the rival best', () => {
  const stones = [
    stone('cinder', 25, 0, 'a'),
    stone('cinder', 60, 10, 'b'),
    stone('north', 90, 0, 'c'),
    stone('north', 140, 20, 'd'),
  ];
  const result = scoreEnd(stones);
  assert.equal(result.winner, 'cinder');
  assert.equal(result.points, 2);
});

test('a blank end gives no points when no stone rests in the house', () => {
  const stones = [stone('cinder', 400, 0, 'a')];
  const result = scoreEnd(stones);
  assert.equal(result.winner, null);
  assert.equal(result.points, 0);
});

test('stones outside the house are ignored even if closer than nothing else', () => {
  const stones = [stone('cinder', 260, 0, 'a'), stone('north', 100, 0, 'b')];
  const result = scoreEnd(stones);
  assert.equal(result.winner, 'north');
  assert.equal(result.points, 1);
});
