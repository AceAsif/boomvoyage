import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCountdown, countdownText } from '../js/countdown.js';

test('a date and a known label', () => {
  const cd = parseCountdown('?countdown=2027-06-01&label=birthday');
  assert.equal(cd.label, 'Birthday');
  assert.equal(cd.at, new Date(2027, 5, 1).getTime());
});

test('free text labels are never shown', () => {
  assert.equal(parseCountdown('?countdown=2027-06-01&label=Rude%20words').label, 'The big day');
  assert.equal(parseCountdown('?countdown=2027-06-01&label=toString').label, 'The big day');
  assert.equal(parseCountdown('?countdown=2027-06-01').label, 'The big day');
});

test('a wrong date means no countdown', () => {
  for (const bad of ['', '?countdown=', '?countdown=2027-02-30', '?countdown=2027-13-01', '?countdown=1/6/2027', '?countdown=2027-6-1', '?countdown=tomorrow']) {
    assert.equal(parseCountdown(bad), null, bad);
  }
});

test('the line counts down, says today, then goes', () => {
  const cd = { at: 1_000_000_000_000, label: 'Wedding' };
  assert.equal(countdownText(cd, cd.at - (2 * 86400 + 3661) * 1000), 'Wedding in 2d 01:01:01');
  assert.equal(countdownText(cd, cd.at + 1000), 'Wedding is today');
  assert.equal(countdownText(cd, cd.at + 86400000), null);
});
