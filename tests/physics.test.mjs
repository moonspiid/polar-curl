import test from 'node:test';
import assert from 'node:assert/strict';
import { createStone, stepStones, magnetPairForce } from '../game/src/physics.js';
import { RINK } from '../game/src/config.js';

test('a draw weight stone released from the hack comes to rest inside the house', () => {
  const stones = [createStone('a', 0, 'cinder', 1, 180, RINK.centerY, 315, 0, -0.9)];
  for (let i = 0; i < 120 * 8; i++) stepStones(stones, 1 / 120, null);
  assert.equal(stones[0].active, true);
  assert.ok(stones[0].x > RINK.houseX - RINK.houseR, `stone stopped short at x=${stones[0].x}`);
  assert.ok(stones[0].x < RINK.backLine, `stone went past back line at x=${stones[0].x}`);
  assert.ok(Math.abs(stones[0].y - RINK.centerY) > 2, 'curl should bend the line');
});

test('opposite polarities attract and equal polarities repel', () => {
  const attract = magnetPairForce({ x: 400, y: 360, polarity: 1 }, { x: 540, y: 360, polarity: -1 });
  const repel = magnetPairForce({ x: 400, y: 360, polarity: 1 }, { x: 540, y: 360, polarity: 1 });
  assert.ok(attract.fx > 0, 'opposite poles should pull the left stone rightward');
  assert.ok(repel.fx < 0, 'same poles should push the left stone leftward');
});

test('magnet force fades with distance and vanishes beyond its range', () => {
  const near = magnetPairForce({ x: 400, y: 360, polarity: 1 }, { x: 500, y: 360, polarity: -1 });
  const far = magnetPairForce({ x: 400, y: 360, polarity: 1 }, { x: 600, y: 360, polarity: -1 });
  const out = magnetPairForce({ x: 400, y: 360, polarity: 1 }, { x: 800, y: 360, polarity: -1 });
  assert.ok(near.fx > far.fx && far.fx > 0);
  assert.equal(out.fx, 0);
});

test('a heavy takeout removes a stationary stone and records the impact', () => {
  const target = createStone('target', 0, 'north', -1, RINK.houseX, RINK.centerY, 0, 0, 0);
  const shooter = createStone('shooter', 1, 'cinder', 1, RINK.houseX - 220, RINK.centerY, 480, 0, 0);
  const stones = [target, shooter];
  const events = [];
  for (let i = 0; i < 120 * 4; i++) stepStones(stones, 1 / 120, events);
  assert.ok(events.some((e) => e.type === 'impact'), 'an impact event should be emitted');
  assert.equal(target.active, false, 'the target should be taken out');
});

test('a struck resting stone is set in motion by the collision', () => {
  const target = createStone('target', 0, 'north', 1, RINK.houseX, RINK.centerY, 0, 0, 0);
  target.moving = false;
  const shooter = createStone('shooter', 1, 'cinder', -1, RINK.houseX - 180, RINK.centerY, 480, 0, 0);
  const stones = [target, shooter];
  let moved = false;
  for (let i = 0; i < 120 * 2; i++) {
    stepStones(stones, 1 / 120, null);
    if (target.x > RINK.houseX + 2) moved = true;
  }
  assert.equal(moved, true, 'the resting target must move after being struck');
});

test('sweeping lowers friction and straightens the curl', () => {
  const plain = [createStone('a', 0, 'cinder', 1, 180, RINK.centerY, 330, 0, -1)];
  const swept = [createStone('a', 0, 'cinder', 1, 180, RINK.centerY, 330, 0, -1)];
  for (let i = 0; i < 120 * 3; i++) {
    stepStones(plain, 1 / 120, null);
    stepStones(swept, 1 / 120, null, { sweeping: true });
  }
  assert.ok(swept[0].x > plain[0].x, 'sweeping should carry the stone further');
  assert.ok(Math.abs(swept[0].y - RINK.centerY) < Math.abs(plain[0].y - RINK.centerY), 'sweeping should reduce curl');
});
