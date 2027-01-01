import test from 'node:test';
import assert from 'node:assert/strict';
import { dailySeed } from '../js/daily.js';

test('the whole UTC day has one seed', () => {
  const a = dailySeed(new Date('2027-01-02T00:00:00Z'));
  assert.equal(dailySeed(new Date('2027-01-02T12:34:56Z')), a);
  assert.equal(dailySeed(new Date('2027-01-02T23:59:59.999Z')), a);
  assert.ok(Number.isInteger(a) && a >= 0 && a <= 4294967295);
});

test('each day has its own seed', () => {
  const seen = new Set();
  for (let d = 0; d < 366; d++) seen.add(dailySeed(new Date(Date.UTC(2027, 0, 1 + d))));
  assert.equal(seen.size, 366);
});
