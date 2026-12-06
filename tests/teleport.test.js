// The teleport (js/teleport.js): the playful change of city for a pick by
// hand from the city menu, with voyage mode off or on.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  TELEPORT_LINES, TELEPORT_MS, TELEPORT_CALM_MS, TELEPORT_VOICE_DELAY, TELEPORT_PAUSE_MS, teleportWait,
  teleportCaption, shouldTeleport, teleportClip, menuClips, whoosh, createTeleport,
} from '../js/teleport.js';
import { initialVoice } from '../js/voice.js';
import { parseLink } from '../js/link.js';
import { scenes } from '../js/scenes/index.js';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const ids = scenes.map((s) => s.id);

// ---------- captions ----------

test('every caption names the city, and the random pick reaches every line', () => {
  assert.ok(TELEPORT_LINES.length >= 4);
  const seen = new Set();
  for (let i = 0; i < TELEPORT_LINES.length; i++) {
    const line = teleportCaption('Tokyo', () => (i + 0.5) / TELEPORT_LINES.length);
    assert.match(line, /Tokyo$/);
    assert.ok(!line.includes('{city}'));
    seen.add(line);
  }
  assert.equal(seen.size, TELEPORT_LINES.length);
  assert.equal(teleportCaption('Paris', () => 0.99999), TELEPORT_LINES.at(-1).replace('{city}', 'Paris'));
  assert.ok(!/Sailing/.test(TELEPORT_LINES.join()), 'not the voyage caption');
});

// ---------- when it runs ----------

test('no teleport before "Tap to start" (first load, share links, ?voyage=1); a pick after it teleports, voyage on or off', () => {
  assert.equal(shouldTeleport({ started: false }), false);
  assert.equal(shouldTeleport({ voyage: parseLink('?voyage=1').voyage, started: false }), false);
  assert.equal(shouldTeleport({ voyage: true, started: true }), true);
  assert.equal(shouldTeleport({ voyage: false, started: true }), true);
});

test('only a city picked from the menu can teleport: not page load, share links or a sail', () => {
  const main = read('js/main.js');
  assert.equal(main.match(/teleport\.play\(/g).length, 1);
  const setScene = main.slice(main.indexOf('function setScene('), main.indexOf('const SUPPORT_URL'));
  assert.ok(setScene.includes('teleport.play('), 'the teleport lives in setScene');
  // setScene is only called from the menu (engine.setScene / sound.setScene are other things).
  const calls = [...main.matchAll(/(?<![.\w])setScene\(/g)].map((m) => m.index);
  const menu = main.slice(main.indexOf('function buildMenu('), main.indexOf('function openMenu('));
  assert.equal(calls.length, 3, 'the definition and the two menu handlers');
  assert.equal((menu.match(/(?<![.\w])setScene\(/g) || []).length, 2);
  for (const name of ['function begin(', 'function arrive(', 'function beginSail(', 'function startShow(']) {
    const start = main.indexOf(name);
    const body = main.slice(start, main.indexOf('\n}\n', start));
    assert.ok(!body.includes('teleport'), `${name} must not teleport`);
  }
});

// ---------- voice ----------

test('the voice follows the Station voice switch and ?voice=0', () => {
  assert.equal(teleportClip({ voice: true }, 'tokyo'), 'audio/next-stop-tokyo.mp3');
  assert.equal(teleportClip({ voice: false }, 'tokyo'), null);
  assert.equal(teleportClip({ voice: true }, 'rio'), null, 'a city without a clip is silent');
  assert.equal(teleportClip({ voice: initialVoice(parseLink('?voice=0').voice, '1') }, 'paris'), null);
  assert.equal(teleportClip({ voice: initialVoice(parseLink('?voice=1').voice, '0') }, 'paris'), 'audio/next-stop-paris.mp3');
});

test('the menu loads every city clip only when a teleport could say it', () => {
  assert.deepEqual(menuClips(ids, { voyage: false, voice: true, started: true }), ids.map((id) => `audio/next-stop-${id}.mp3`));
  assert.deepEqual(menuClips(ids, { voyage: false, voice: false, started: true }), []);
  assert.deepEqual(menuClips(ids, { voyage: true, voice: true, started: true }), ids.map((id) => `audio/next-stop-${id}.mp3`), 'voyage on: loaded too');
  assert.deepEqual(menuClips(ids, { voyage: false, voice: true, started: false }), []);
});

// ---------- the overlay ----------

function fakes({ live = false } = {}) {
  const classes = new Set();
  const log = [];
  const el = {
    classList: {
      add: (c) => classes.add(c), remove: (c) => classes.delete(c),
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
    },
    animate: (frames, opts) => { const a = { opts, cancelled: false, cancel() { a.cancelled = true; } }; log.push(a); return a; },
  };
  const text = { textContent: '' };
  const said = [];
  const sound = { live, say: (file, delay) => said.push([file, delay]), hushVoice: () => said.push(['hush']) };
  const timers = [];
  const later = (fn, ms) => { timers.push({ fn, ms, live: true }); return timers.length; };
  const cancel = (id) => { if (timers[id - 1]) timers[id - 1].live = false; };
  return { el, text, sound, classes, log, said, timers, later, cancel };
}

test('a pick shows the caption, says the clip after the whoosh and clears itself', () => {
  const f = fakes();
  const tp = createTeleport({ el: f.el, text: f.text, sound: f.sound, later: f.later, cancel: f.cancel, random: () => 0 });
  tp.play('Dubai', 'audio/next-stop-dubai.mp3');
  assert.equal(f.text.textContent, 'Teleporting to Dubai');
  assert.ok(f.classes.has('is-on') && !f.classes.has('is-calm'));
  assert.equal(f.log[0].opts.duration, TELEPORT_MS);
  assert.ok(TELEPORT_MS >= 1500 && TELEPORT_MS <= 2000);
  assert.deepEqual(f.said, [['audio/next-stop-dubai.mp3', TELEPORT_VOICE_DELAY]]);
  assert.equal(tp.active, true);
  f.timers[0].fn();
  assert.equal(tp.active, false);
  assert.ok(!f.classes.has('is-on'));
});

test('reduce motion: a plain shorter fade, no saucer', () => {
  const f = fakes();
  const tp = createTeleport({ el: f.el, text: f.text, sound: f.sound, calm: true, later: f.later, cancel: f.cancel });
  tp.play('London', null);
  assert.ok(f.classes.has('is-calm'), 'is-calm hides the saucer');
  assert.equal(f.log[0].opts.duration, TELEPORT_CALM_MS);
  assert.ok(read('css/style.css').includes('.teleport.is-calm .teleport-ufo { display: none; }'));
});

test('a second pick during the teleport skips straight to the new city: nothing stacks', () => {
  const f = fakes();
  const tp = createTeleport({ el: f.el, text: f.text, sound: f.sound, later: f.later, cancel: f.cancel, random: () => 0 });
  tp.play('Sydney', 'audio/next-stop-sydney.mp3');
  tp.play('Paris', 'audio/next-stop-paris.mp3');
  assert.equal(f.text.textContent, 'Teleporting to Paris');
  assert.equal(f.log[0].cancelled, true, 'the first fade is stopped');
  assert.equal(f.log[1].cancelled, false);
  assert.equal(f.timers.filter((t) => t.live).length, 1, 'one timer, not two');
  assert.deepEqual(f.said.at(-1), ['audio/next-stop-paris.mp3', TELEPORT_VOICE_DELAY], 'say() itself hushes the first clip');
  tp.play('Tokyo', null);
  assert.deepEqual(f.said.at(-1), ['hush'], 'voice off: the earlier clip is hushed, none is said');
});

test('the whoosh is silent when muted or at zero volume, and goes through the shared volume and limiter', () => {
  assert.equal(whoosh({ live: false }), null);
  const src = read('js/teleport.js');
  assert.ok(src.includes('level.connect(sound.voice('), 'through sound.voice(): dry/reverb into the master gain and limiter');
  assert.ok(!/new (Audio|AudioContext)|\.mp3'|fetch\(/.test(src.replace(/audio\/next-stop/g, '')), 'no new audio file or context');
});

// ---------- the pause before the show ----------

test('the show waits for the glow and then a 2.5 s pause, with or without reduce motion', () => {
  assert.equal(TELEPORT_PAUSE_MS, 2500);
  assert.equal(teleportWait(false), TELEPORT_MS + 2500);
  assert.equal(teleportWait(true), TELEPORT_CALM_MS + 2500);
});

test('the "Next stop" voice has finished before the show starts', () => {
  const longestClip = 1.6;   // the Kokoro clips are 1.33 to 1.48 s
  for (const calm of [false, true]) assert.ok((TELEPORT_VOICE_DELAY + longestClip) * 1000 < teleportWait(calm), `calm=${calm}`);
});

test('after a teleport the show is put on the countdown, not started at once', () => {
  const main = read('js/main.js');
  const setScene = main.slice(main.indexOf('function setScene('), main.indexOf('function showAfterTeleport('));
  assert.match(setScene, /if \(teleporting\) showAfterTeleport\(\);\s*else if \(started\) launch\(\);/, 'no launch() with a teleport');
  const wait = main.slice(main.indexOf('function showAfterTeleport('), main.indexOf('const SUPPORT_URL'));
  // The countdown itself holds the start: one schedule, the normal 2-minute interval kept for after the show.
  assert.ok(wait.includes('schedule = { intervalMs: intervalMs(), nextAt: Date.now() + teleportWait(reducedMotion) };'));
  assert.ok(!/setTimeout|startShow\(/.test(wait), 'no timer of its own, so two shows cannot start');
  assert.ok(/heldForMidnight\(\)/.test(wait), 'a near midnight keeps its own rules');
  // A new pick starts from schedule = null, so the old wait is gone.
  assert.ok(setScene.indexOf('schedule = null;') < setScene.indexOf('showAfterTeleport()'));
});

// ---------- with voyage mode on ----------

test('voyage mode: a pick by hand teleports and voyage goes on; the automatic sail is untouched', () => {
  const main = read('js/main.js');
  const setScene = main.slice(main.indexOf('function setScene('), main.indexOf('function showAfterTeleport('));
  assert.ok(setScene.includes('shouldTeleport({ started })'), 'not gated on voyage');
  assert.ok(!/voyage\s*=|setVoyage\(/.test(setScene), 'a pick never turns voyage mode off');
  // A sail under way is ended first, so its caption and voice give way to the teleport.
  assert.ok(setScene.indexOf('cancelSail()') < setScene.indexOf('teleport.play('));
  const sail = main.slice(main.indexOf('function beginSail('), main.indexOf('function endSail('));
  assert.ok(sail.includes("sound.life('travel', { now: true })") && sail.includes('sayNextStop(next.id)') && sail.includes('sailCaption(next.name)'));
  assert.ok(!sail.includes('teleport'), 'the automatic sail does not teleport');
});

test('no sail starts while a teleport is playing: one transition at a time', () => {
  const main = read('js/main.js');
  const tick = main.slice(main.indexOf('function voyageTick('), main.indexOf('function setScene('));
  assert.match(tick, /sailing: !!sail \|\| teleport\.active/);
});
