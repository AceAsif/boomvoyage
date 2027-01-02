import test from 'node:test';
import assert from 'node:assert/strict';
import { weatherFor, weatherFrom, createRain, stepRain } from '../js/weather.js';
import { scenes } from '../js/scenes/index.js';

test('the same place and day always has the same weather, all day', () => {
  assert.equal(weatherFor(new Date('2027-01-02T00:00:00Z'), 'paris'), weatherFor(new Date('2027-01-02T23:59:00Z'), 'paris'));
});

test('most nights are clear; some have rain, some fog', () => {
  const n = { clear: 0, rain: 0, fog: 0 };
  for (const s of scenes) for (let d = 0; d < 365; d++) n[weatherFor(new Date(Date.UTC(2027, 0, 1 + d)), s.id)] += 1;
  const all = 365 * scenes.length;
  assert.ok(n.clear / all > 0.6 && n.clear / all < 0.8, JSON.stringify(n));
  assert.ok(n.rain / all > 0.08 && n.fog / all > 0.08, JSON.stringify(n));
});

test('?weather= picks it by hand; anything else is ignored', () => {
  assert.equal(weatherFrom('?weather=Fog'), 'fog');
  assert.equal(weatherFrom('?weather=rain'), 'rain');
  assert.equal(weatherFrom('?weather=snow'), null);
  assert.equal(weatherFrom(''), null);
});

test('rain drops stay on the screen', () => {
  let i = 0;
  const drops = createRain(50, () => ((i++ * 0.37) % 1));
  for (let k = 0; k < 200; k++) stepRain(drops, 0.05);
  for (const d of drops) { assert.ok(d.x >= 0 && d.x <= 1); assert.ok(d.y <= 1); }
});
