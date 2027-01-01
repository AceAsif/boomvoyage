import test from 'node:test';
import assert from 'node:assert/strict';
import { sleepMinutes } from '../js/sleep.js';

test('?sleep= takes whole minutes from 1 to 720', () => {
  assert.equal(sleepMinutes('?sleep=30'), 30);
  assert.equal(sleepMinutes('?ambient=1&sleep=1'), 1);
  assert.equal(sleepMinutes('?sleep=720'), 720);
});

test('anything else means no sleep timer', () => {
  for (const bad of ['', '?sleep', '?sleep=0', '?sleep=721', '?sleep=-5', '?sleep=1.5', '?sleep=abc', '?sleep=1e3', '?sleep=9999']) {
    assert.equal(sleepMinutes(bad), null, bad);
  }
});
