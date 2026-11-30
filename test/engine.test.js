import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, startGame, tick, moveBasket, STEPS, MISS_LIMIT, tickInterval } from '../src/engine.js';

const seq = (...vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

function withEgg(state, chute, step) {
  return { ...state, eggs: [{ chute, step, id: 'x' }], sinceSpawn: 0 };
}

test('catching an egg scores a point', () => {
  let s = startGame(initialState(), 'A');
  s = moveBasket(s, 2);
  s = withEgg(s, 2, STEPS - 1);
  s = tick(s, () => 0.99); // 0.99 → no spawn
  assert.equal(s.score, 1);
  assert.equal(s.eggs.length, 0);
  assert.equal(s.mode, 'playing');
});

test('missing an egg starts the hatch animation and adds a full miss', () => {
  let s = startGame(initialState(), 'A');
  s = moveBasket(s, 0);
  s = withEgg(s, 3, STEPS - 1);
  s = tick(s, () => 0.99);
  assert.equal(s.mode, 'missing');
  assert.equal(s.misses, 2);
  assert.equal(s.miss.side, 'R');
});

test('a miss while the owl watches counts half', () => {
  let s = { ...startGame(initialState(), 'A'), owl: true, owlTimer: 50 };
  s = withEgg(moveBasket(s, 0), 1, STEPS - 1);
  s = tick(s, () => 0.99);
  assert.equal(s.misses, 1);
});

test('three misses ends the game; hi score kept', () => {
  let s = { ...startGame(initialState(5), 'A'), misses: MISS_LIMIT - 2, score: 12, hi: 12 };
  s = withEgg(moveBasket(s, 0), 1, STEPS - 1);
  s = tick(s, () => 0.99);
  while (s.mode === 'missing') s = tick(s);
  assert.equal(s.mode, 'over');
  assert.equal(s.hi, 12);
});

test('reaching 200 clears misses', () => {
  let s = { ...startGame(initialState(), 'A'), score: 199, misses: 4 };
  s = withEgg(moveBasket(s, 1), 1, STEPS - 1);
  s = tick(s, () => 0.99);
  assert.equal(s.score, 200);
  assert.equal(s.misses, 0);
});

test('eggs never arrive at the bottom on the same tick (fair play)', () => {
  let s = { ...startGame(initialState(), 'B'), score: 300 };
  const rng = seq(0.1, 0.3, 0.5, 0.7, 0.9, 0.2);
  for (let i = 0; i < 600; i++) {
    const atEnd = s.eggs.filter((e) => e.step === STEPS - 1).length;
    assert.ok(atEnd <= 1, `tick ${i}: ${atEnd} eggs at chute ends`);
    s = moveBasket(s, s.eggs.find((e) => e.step === STEPS - 1)?.chute ?? s.basket);
    s = tick(s, rng);
    assert.notEqual(s.mode, 'missing', 'perfect play should never miss');
  }
  assert.ok(s.score > 300);
});

test('game gets faster as score rises', () => {
  const a = startGame(initialState(), 'A');
  assert.ok(tickInterval({ ...a, score: 300 }) < tickInterval(a));
  assert.ok(tickInterval(startGame(initialState(), 'B')) < tickInterval(a));
});
