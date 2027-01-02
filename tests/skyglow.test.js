import test from 'node:test';
import assert from 'node:assert/strict';
import { skyGlow } from '../js/skyglow.js';

test('dusk fades out through the evening', () => {
  assert.deepEqual(skyGlow(18), { kind: 'dusk', strength: 1 });
  assert.equal(skyGlow(19.5).kind, 'dusk');
  assert.ok(Math.abs(skyGlow(19.5).strength - 0.5) < 1e-9);
  assert.equal(skyGlow(21).kind, null);
});

test('dawn grows towards morning', () => {
  assert.deepEqual(skyGlow(4), { kind: 'dawn', strength: 0 });
  assert.ok(skyGlow(6.5).strength > skyGlow(5).strength);
  assert.equal(skyGlow(7).kind, null);
});

test('deep night and the day have no glow; hours wrap round', () => {
  for (const h of [0, 2, 12, 23.9]) assert.equal(skyGlow(h).strength, 0, String(h));
  assert.equal(skyGlow(42).kind, 'dusk');   // 42 = 18:00 the next day
});
