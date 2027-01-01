// Link options. Pure functions: no DOM, no clock.
import { parseClock } from './newyear.js';

//
//   ?scene=sydney          which harbour to open
//   ?seed=3735928559       which show to play first (the show's own seed)
//   ?theme=ember-jade      which colour theme that show used
//   ?grand=1               that show was a New Year's midnight show (one more act, longer finale)
//   ?ambient=1             start in ambient (TV) mode
//   ?voyage=1              start with voyage mode on (?voyage=0: off)
//   ?voice=0               start with the station voice off (?voice=1: on)
//   ?clock=2026-12-31T12:00:00Z   pretend it is this moment (for testing
//                          New Year's Eve mode; it changes nothing else)
//   ?debug=1               show a small frame-rate meter
//
// A "Copy link" link carries scene + seed + theme (+ grand), so the receiver's first
// show is the same show the sender saw.

// "Ember & Jade" -> "ember-jade"
export function slugify(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const ID = /^[a-z0-9][a-z0-9_-]{0,39}$/;
const SEED_MAX = 4294967295; // seeds are unsigned 32-bit numbers

function id(value) {
  if (value === null) return null;
  const v = value.trim().toLowerCase();
  return ID.test(v) ? v : null;
}

// Reads a query string such as "?scene=sydney&seed=42". Anything that is
// missing or does not look right becomes null (false for ambient and debug), so a
// broken link never breaks the page.
export function parseLink(search = '') {
  const p = new URLSearchParams(search);

  const rawSeed = p.get('seed');
  const seed = rawSeed !== null && /^\d{1,10}$/.test(rawSeed.trim()) && Number(rawSeed) <= SEED_MAX
    ? Number(rawSeed)
    : null;

  // An on/off option: "?ambient" alone also counts as on.
  const flag = (name) => p.has(name) && !['0', 'false', 'no', 'off'].includes(p.get(name).trim().toLowerCase());

  // Voyage mode has three answers: on, off, or "not said" (null), in which
  // case the visitor's saved choice is used.
  const voyage = p.has('voyage') ? flag('voyage') : null;
  // The station voice of voyage mode, the same way (see js/voice.js).
  const voice = p.has('voice') ? flag('voice') : null;

  return { scene: id(p.get('scene')), seed, theme: id(p.get('theme')), ambient: flag('ambient'), debug: flag('debug'), grand: flag('grand'), voyage, voice, clock: parseClock(p.get('clock')) };
}

// Builds the link to share. `href` is the address of the current page; any
// old query string or #hash is dropped. `show` is { scene, seed, theme, grand };
// with only { scene } (no show seen yet) the link opens the place.
export function buildShareLink(href, show) {
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('scene', show.scene);
  if (show.seed != null) url.searchParams.set('seed', String(show.seed >>> 0));
  if (show.theme) url.searchParams.set('theme', show.theme);
  if (show.grand) url.searchParams.set('grand', '1');
  return url.toString();
}

// The E key: an iframe snippet that puts this place on another website, in
// ambient mode. The address is escaped for an HTML attribute.
export function embedCode(href, sceneId) {
  const url = buildShareLink(href, { scene: sceneId });
  const src = `${url}&ambient=1`.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<iframe src="${src}" width="800" height="450" style="border:0" allow="fullscreen; screen-wake-lock" loading="lazy" title="BoomVoyage fireworks"></iframe>`;
}
