import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLink, buildShareLink, slugify } from '../js/link.js';
import fs from 'node:fs';

test('slugify makes safe ids from theme names', () => {
  assert.equal(slugify('Ember & Jade'), 'ember-jade');
  assert.equal(slugify('Harbour Blue'), 'harbour-blue');
  assert.equal(slugify('  Southern  Gold! '), 'southern-gold');
});

test('an empty or missing query gives all defaults', () => {
  const none = { scene: null, seed: null, theme: null, ambient: false, debug: false, grand: false, voyage: null, voice: null, clock: null };
  assert.deepEqual(parseLink(''), none);
  assert.deepEqual(parseLink(), none);
  assert.deepEqual(parseLink('?'), none);
  assert.deepEqual(parseLink('?utm_source=mail&x=1'), none);
});

test('a full share link is read correctly', () => {
  assert.deepEqual(
    parseLink('?scene=sydney&seed=3735928559&theme=ember-jade'),
    { scene: 'sydney', seed: 3735928559, theme: 'ember-jade', ambient: false, debug: false, grand: false, voyage: null, voice: null, clock: null },
  );
});

test('the leading ? is optional and the order does not matter', () => {
  assert.deepEqual(parseLink('theme=waratah&seed=7&scene=sydney'), parseLink('?scene=sydney&seed=7&theme=waratah'));
});

test('ids are lower-cased and trimmed', () => {
  const p = parseLink('?scene=%20Sydney%20&theme=Harbour-Blue');
  assert.equal(p.scene, 'sydney');
  assert.equal(p.theme, 'harbour-blue');
});

test('seed accepts 0 and the largest 32-bit number, and nothing else', () => {
  assert.equal(parseLink('?seed=0').seed, 0);
  assert.equal(parseLink('?seed=4294967295').seed, 4294967295);
  for (const bad of ['4294967296', '-1', '1.5', 'abc', '', '12345678901', '1e3', '0x10', '+5']) {
    assert.equal(parseLink(`?seed=${encodeURIComponent(bad)}`).seed, null, `seed=${bad}`);
  }
});

test('odd scene and theme values are ignored, not trusted', () => {
  for (const bad of ['', '../etc', '<script>', 'a b', 'x'.repeat(41), '-lead']) {
    const p = parseLink(`?scene=${encodeURIComponent(bad)}&theme=${encodeURIComponent(bad)}`);
    assert.equal(p.scene, null, `scene=${bad}`);
    assert.equal(p.theme, null, `theme=${bad}`);
  }
});

test('ambient: on for 1, true, yes, on and a bare flag; off for 0, false, no, off and when missing', () => {
  for (const on of ['?ambient=1', '?ambient=true', '?ambient=YES', '?ambient=on', '?ambient', '?ambient=']) {
    assert.equal(parseLink(on).ambient, true, on);
  }
  for (const off of ['?ambient=0', '?ambient=false', '?ambient=no', '?ambient=OFF', '?scene=sydney']) {
    assert.equal(parseLink(off).ambient, false, off);
  }
});

test('buildShareLink makes a link that parseLink reads back', () => {
  const link = buildShareLink('https://example.github.io/boomvoyage/', { scene: 'sydney', seed: 123456, theme: 'waratah' });
  assert.equal(link, 'https://example.github.io/boomvoyage/?scene=sydney&seed=123456&theme=waratah');
  assert.deepEqual(parseLink(new URL(link).search), { scene: 'sydney', seed: 123456, theme: 'waratah', ambient: false, debug: false, grand: false, voyage: null, voice: null, clock: null });
});

test('buildShareLink drops the old query string and hash, and keeps the folder', () => {
  const link = buildShareLink('http://localhost:8123/app/index.html?ambient=1&seed=9#top', { scene: 'sydney', seed: 5, theme: 'jacaranda' });
  assert.equal(link, 'http://localhost:8123/app/index.html?scene=sydney&seed=5&theme=jacaranda');
});

test('buildShareLink keeps a seed with the top bit set as a positive number', () => {
  const link = buildShareLink('http://x.test/', { scene: 'sydney', seed: -1, theme: null });
  assert.equal(new URL(link).searchParams.get('seed'), '4294967295');
  assert.equal(new URL(link).searchParams.has('theme'), false);
});

test('debug is an on/off option like ambient', () => {
  assert.equal(parseLink('?debug=1').debug, true);
  assert.equal(parseLink('?debug').debug, true);
  assert.equal(parseLink('?debug=0').debug, false);
  assert.equal(parseLink('?ambient=1').debug, false);
  assert.deepEqual(parseLink('?ambient=1&debug=1'), { scene: null, seed: null, theme: null, ambient: true, debug: true, grand: false, voyage: null, voice: null, clock: null });
});

test('a midnight show link says grand=1 and opens as the grand show', () => {
  const link = buildShareLink('https://example.com/', { scene: 'sydney', seed: 9, theme: 'waratah', grand: true });
  assert.equal(new URL(link).searchParams.get('grand'), '1');
  assert.equal(parseLink(new URL(link).search).grand, true);
  assert.equal(new URL(buildShareLink('https://example.com/', { scene: 'sydney', seed: 9 })).searchParams.has('grand'), false);
  const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.match(main, /grand: link\.grand/, 'the opened link keeps grand for its first show');
  assert.match(main, /grand: !!midnight \|\| !!shared\?\.grand \}\);/, 'the first show is built grand');
});

test('before the first show, Copy link copies a plain ?scene= link', () => {
  assert.equal(buildShareLink('https://example.com/?x=1', { scene: 'tokyo' }), 'https://example.com/?scene=tokyo');
  const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  const share = main.slice(main.indexOf('async function shareLink('), main.indexOf('// ---------- postcard'));
  assert.ok(!/if \(!lastShow\) return/.test(share), 'Copy link is silent before the first show');
  assert.match(share, /lastShow \?\? \{ scene: scene\.id \}/);
});

import { embedCode } from '../js/link.js';

test('embedCode: an iframe for the place, in ambient mode, safely escaped', () => {
  const code = embedCode('https://aceasif.github.io/boomvoyage/?seed=4#x', 'paris');
  assert.equal(code, '<iframe src="https://aceasif.github.io/boomvoyage/?scene=paris&amp;ambient=1" width="800" height="450" style="border:0" allow="fullscreen; screen-wake-lock" loading="lazy" title="BoomVoyage fireworks"></iframe>');
  assert.doesNotMatch(embedCode('https://x.test/a"b/', 'tokyo'), /a"b/);
});
