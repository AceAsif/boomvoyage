import test from 'node:test';
import assert from 'node:assert/strict';
import { soundWord, createCaptionLine } from '../js/captions.js';
import { LIFE_SOUNDS } from '../js/lifesound.js';

test('each firework sound has a word', () => {
  assert.equal(soundWord('burst', { size: 1 }), 'boom');
  assert.equal(soundWord('burst', { size: 1.6 }), 'big boom');
  assert.equal(soundWord('launch', { whistle: true }), 'whistle');
  assert.equal(soundWord('launch', {}), 'whoosh');
  assert.equal(soundWord('crackle'), 'crackle');
  assert.equal(soundWord('nothing'), null);
});

test('every life sound has a word', () => {
  for (const kind of LIFE_SOUNDS) assert.ok(soundWord(kind), kind);
});

test('the line counts repeats and forgets old sounds', () => {
  const line = createCaptionLine(1500);
  line.add('boom', 0);
  line.add('crackle', 100);
  line.add('boom', 200);
  line.add(null, 250);
  assert.equal(line.text(300), 'boom ×2 · crackle');
  assert.equal(line.text(1650), 'boom ×2');     // crackle was 1550 ms ago
  assert.equal(line.text(1800), '');
  line.add('boom', 5000);
  assert.equal(line.text(5000), 'boom');        // a new count, not ×3
});
