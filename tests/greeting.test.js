import test from 'node:test';
import assert from 'node:assert/strict';
import { GREETINGS, greetingFrom } from '../js/greeting.js';

test('a known greeting is shown', () => {
  assert.deepEqual(greetingFrom('?greet=eid'), { key: 'eid', text: 'Eid Mubarak' });
  assert.deepEqual(greetingFrom('?scene=paris&greet=%20New-Year%20'), { key: 'new-year', text: 'Happy New Year' });
});

test('free text and unknown keys show nothing', () => {
  for (const bad of ['', '?greet=', '?greet=hello', '?greet=Eid%20Mubarak', '?greet=toString', '?greet=__proto__', '?greet=<b>x</b>']) {
    assert.equal(greetingFrom(bad), null, bad);
  }
});

test('every greeting is short plain text', () => {
  for (const text of Object.values(GREETINGS)) assert.match(text, /^[A-Za-z ]{1,24}$/);
});
