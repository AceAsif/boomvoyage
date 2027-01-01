import test from 'node:test';
import assert from 'node:assert/strict';
import { readWatched, addWatched, placeNote } from '../js/mystats.js';

test('counts survive a save and a read', () => {
  let c = readWatched(null);
  assert.deepEqual(c, {});
  c = addWatched(addWatched(addWatched(c, 'paris'), 'paris'), 'tokyo');
  assert.deepEqual(readWatched(JSON.stringify(c)), { paris: 2, tokyo: 1 });
});

test('broken or odd saved data counts as nothing', () => {
  for (const bad of ['', 'x', '[1,2]', '5', 'null', '{"paris":"3"}', '{"paris":-1}', '{"paris":1.5}', '{"Bad Id":2}']) {
    assert.deepEqual(readWatched(bad), {}, bad);
  }
  assert.deepEqual(readWatched('{"paris":2,"evil":"x"}'), { paris: 2 });
});

test('the menu note', () => {
  assert.equal(placeNote('France', 0), 'France');
  assert.equal(placeNote('France', 3), 'France · 3 seen');
});
