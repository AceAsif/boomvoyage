import test from 'node:test';
import assert from 'node:assert/strict';
import { padActions } from '../js/gamepad.js';

const pad = (...down) => Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 }));

test('a press acts once, however long it is held', () => {
  const prev = new Set();
  assert.deepEqual(padActions(pad(0), prev), ['shell']);
  assert.deepEqual(padActions(pad(0), prev), []);
  assert.deepEqual(padActions(pad(), prev), []);
  assert.deepEqual(padActions(pad(0), prev), ['shell']);
});

test('each mapped button has its action; others do nothing', () => {
  assert.deepEqual(padActions(pad(1, 2, 3, 9), new Set()), ['big', 'left', 'right', 'launch']);
  assert.deepEqual(padActions(pad(4, 5, 12), new Set()), []);
});

test('an analogue trigger counts when pushed past half way', () => {
  const b = pad();
  b[1] = { pressed: false, value: 0.8 };
  assert.deepEqual(padActions(b, new Set()), ['big']);
});
