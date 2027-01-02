// BoomVoyage — entry point. Connects the scene, the engine, the show
// schedule, the sound and the small UI. No city is named in this file:
// everything place-specific lives in js/scenes/.

import { Engine } from './engine.js';
import { scenes, getScene } from './scenes/index.js';
import { buildShow, createRunner, actAt } from './show.js';
import { Sound, LIFE_SOUNDS } from './audio.js';
import { parseLink, buildShareLink } from './link.js';
import { weatherFor, weatherFrom, createRain, stepRain } from './weather.js';
import { createScreenLock } from './wakelock.js';
import { createFrameStats, formatStats } from './stats.js';
import { createLife } from './life.js';
import { slideTo, toggleSound, toPercent, VOLUME_STEP } from './volume.js';
import { drawPostcard, postcardCaption, postcardFileName, postcardRoute, postcardLayout, createMomentPicker } from './postcard.js';
import { newYearState, newYearWindow, upcomingStop, showTimeNearMidnight, mayStartShow, isMidnightShow, midnightLabel, newYearTitle, formatLongCountdown } from './newyear.js';
import { VOICE_DELAY, voiceFile, initialVoice, loadVoice, saveVoice, shouldLoadVoice } from './voice.js';
import { createTeleport, shouldTeleport, teleportClip, menuClips, teleportWait } from './teleport.js';
import { nextStop, stopLabel, sailCaption, initialVoyage, loadVoyage, saveVoyage, shouldPrepare, shouldSail, lifeRemaining, sailAt, sailLength } from './voyage.js';
import { HOLD_MS, RING_DELAY_MS, MAX_PRESSES, LIMITS, startPress, pressMove, pressTick, pressUp, createTrail, cometFor, tapShell, bigShell, createBucket, paceFor, hasRoom, createRandom } from './touch.js';
import { createSchedule, isDue, restart, remainingMs, progress, formatCountdown } from './schedule.js';

const SCENE_KEY = 'boomvoyage.scene';
const IDLE_MS = 6000;

const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('stage');
const ui = $('ui');
const engine = new Engine(canvas, { reducedMotion });
const sound = new Sound();
// The playful change of city for a pick by hand from the menu (js/teleport.js).
const teleport = createTeleport({ el: $('teleport'), text: $('teleportTo'), sound, calm: reducedMotion });

function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* private mode: keep going */ }
}

// Link options (see README): a shared link brings its own harbour and show.
const link = parseLink(location.search);
const linkScene = link.scene && scenes.some((s) => s.id === link.scene) ? link.scene : null;
let scene = getScene(linkScene ?? stored(SCENE_KEY));
// The shared show plays first, but only if its harbour exists here.
let pendingShared = link.seed !== null && (!link.scene || linkScene)
  ? { seed: link.seed, theme: link.theme, grand: link.grand }
  : null;
let lastShow = null;     // what "Copy link" shares: { scene, seed, theme, grand }
let ambient = link.ambient; // ambient (TV) mode: only the show on screen
// Voyage mode: sail to the next city after each show (see js/voyage.js).
let voyage = initialVoyage(link.voyage, (() => { try { return loadVoyage(localStorage); } catch { return null; } })());
// The station voice of voyage mode: "Next stop, Tokyo" (see js/voice.js).
let voice = initialVoice(link.voice, (() => { try { return loadVoice(localStorage); } catch { return null; } })());
let sail = null;         // a sail under way: { next, t, swapped }
let sailReady = null;    // the next city, painted offscreen: { id, prepared, wait }
let sailedFor = 0;       // the show time (schedule.nextAt) that has had its sail

// New Year's Eve mode (see js/newyear.js). From 30 December the clock counts
// down to each city's real midnight. `?clock=` pretends it is another
// moment, for testing: it only moves this mode's idea of "now".
const clockOffset = link.clock !== null ? link.clock - Date.now() : 0;
const cities = scenes.filter((s) => s.timeZone).map((s) => ({ id: s.id, name: s.name, timeZone: s.timeZone }));
let newYear = { active: false };
let struckAt = -Infinity;   // the midnight (in the mode's own time) whose show has already begun
function refreshNewYear() {
  try { newYear = newYearState(Date.now() + clockOffset, cities); } catch { newYear = { active: false }; }
}
refreshNewYear();
// The next city's midnight in the page's own (real) time, or null on an ordinary day.
function nextMidnight() {
  const stop = upcomingStop(newYear, struckAt);
  return stop ? { id: stop.id, name: stop.name, at: stop.at - clockOffset, year: newYear.year } : null;
}
// An ordinary show may not start in the last moments before a midnight.
const heldForMidnight = (now = Date.now()) => { const n = nextMidnight(); return n && !mayStartShow(now, n.at) ? n : null; };
// If the next ordinary show would run into a midnight, it waits for it.
function alignWithMidnight() {
  const n = nextMidnight();
  if (!n || !schedule) return;
  const at = showTimeNearMidnight(schedule.nextAt, n.at);
  if (at !== schedule.nextAt) schedule = { intervalMs: schedule.intervalMs, nextAt: at };
}
const screenLock = createScreenLock();
let started = false;     // true after "Tap to start"
let schedule = null;
let current = null;      // the show that is playing: { runner, startedAt }
let showCount = 0;
let lastTitle = null;
let titleTimer = 0;
let idleTimer = 0;

// Life between shows: small events from the scene's own `life` list. It has
// its own random numbers, so it never changes which fireworks a seed gives.
let lifeCount = 0;
function makeLife() {
  lifeCount += 1;
  const made = createLife(scene.life || [], { seed: (Date.now() ^ (lifeCount * 0x9e3779b1)) >>> 0, calm: reducedMotion });
  made.onStart = (e) => { if (e.def.sound) sound.life?.(e.def.sound); };
  return made;
}
let life = makeLife();
engine.lifeActive = () => life.active;

const tapColors = () => scene.show.palettes.flatMap((p) => p.colors);
const intervalMs = () => scene.show.intervalSeconds * 1000;

// ---------- shows ----------

function startShow(now = Date.now(), { midnight = null } = {}) {
  if (!started) return;
  finishSail();           // a show never starts in the middle of a sail: we arrive first
  // A city's New Year show plays in that city, wherever we happen to be.
  if (midnight && scene.id !== midnight.id) arrive(getScene(midnight.id), null);
  if (midnight) struckAt = midnight.at + clockOffset;   // this city has had its midnight: count down to the next
  showCount += 1;
  const shared = pendingShared;
  pendingShared = null;
  const seed = shared ? shared.seed : (now ^ (showCount * 2654435761)) >>> 0;
  const show = buildShow(scene.show, seed, { calm: reducedMotion, avoid: lastTitle, theme: shared?.theme, grand: !!midnight || !!shared?.grand });
  lastTitle = show.title;
  lastShow = { scene: scene.id, seed: show.seed, theme: show.themeId, grand: !!midnight || !!shared?.grand };
  current = { runner: createRunner(show), startedAt: now };
  sound.hushLife();     // life sounds fade away as the show begins
  sound.hushVoice();    // and so does the station voice, if a show was started in the middle of a sail
  schedule = restart(schedule ?? createSchedule(intervalMs(), now), now);
  refreshNewYear();
  alignWithMidnight();
  announce(show.title, midnight);
  updateClock();
}

// "Launch now", the space bar, a newly chosen city: an ordinary show at
// once, unless a midnight is so near that it would run into it.
function launch() {
  // The page was opened (or woke up) just after a midnight: that city's
  // New Year show has not played here yet, so it plays now.
  const n = nextMidnight();
  if (n && Date.now() >= n.at) { startShow(Date.now(), { midnight: n }); return; }
  const held = heldForMidnight();
  if (held) {
    if (!schedule) schedule = { intervalMs: intervalMs(), nextAt: held.at };
    alignWithMidnight();
    toast(`Midnight in ${held.name} is near`);
    updateClock();
    return;
  }
  startShow();
}

function announce(title, midnight = null) {
  const el = $('showTitle');
  el.textContent = '';
  const small = document.createElement('small');
  small.textContent = midnight ? `Midnight in ${scene.name}` : `${scene.name} · Show No. ${showCount}`;
  el.append(small, midnight ? newYearTitle(midnight.year) : title);
  el.classList.add('is-on');
  clearTimeout(titleTimer);
  titleTimer = setTimeout(() => el.classList.remove('is-on'), midnight ? 10000 : 5200);
}

// The caption with the name of the act that is playing. It fades out, the
// words change, and it fades back in. With reduced motion the words just change.
let shownAct = null;
let actTimer = 0;
function showAct(act, total) {
  const key = act ? act.key : null;
  if (key === shownAct) return;
  shownAct = key;
  clearTimeout(actTimer);
  const el = $('actCaption');
  if (!act) { el.classList.remove('is-on'); return; }
  const apply = () => {
    $('actNum').textContent = `Act ${act.index} of ${total}`;
    $('actName').textContent = act.label;
    el.classList.add('is-on');
  };
  if (reducedMotion || !el.classList.contains('is-on')) { apply(); return; }
  el.classList.remove('is-on');
  actTimer = setTimeout(apply, 420);
}

// Starts the next show when its time has come. If the tab is hidden we wait:
// the show plays as soon as the visitor comes back, and only once.
function checkSchedule() {
  if (!schedule || document.hidden) return;
  const now = Date.now();
  if (isDue(schedule, now)) {
    const n = nextMidnight();
    startShow(now, { midnight: isMidnightShow(now, schedule.nextAt, n) ? n : null });
  }
}

function updateClock() {
  const now = Date.now();
  const left = schedule ? remainingMs(schedule, now) : intervalMs();
  $('barFill').style.width = `${((schedule ? progress(schedule, now) : 0) * 100).toFixed(2)}%`;
  // New Year's Eve: the big clock counts down to the next city's midnight.
  // The thin line under it still shows the way to the next show.
  const n = nextMidnight();
  const toMidnight = n ? Math.max(0, n.at - now) : 0;
  $('countdown').textContent = n ? formatLongCountdown(toMidnight) : formatCountdown(left);
  $('countdown').classList.toggle('is-long', !!n && toMidnight >= 3600000);
  $('clockLabel').textContent = n ? midnightLabel(n.name, !!current) : current ? 'Showing now · next in' : 'Next show in';
}

// Called every frame. Show time comes from real timestamps, not frame counts.
engine.onTick = (now, dt) => {
  checkSchedule();
  // Life runs only while it is quiet: started, no show, no sparks left in the air.
  const remaining = schedule ? remainingMs(schedule, Date.now()) / 1000 : Infinity;
  life.tick(dt, lifeRemaining(remaining, !!sailTarget(), reducedMotion), started && !current && !engine.busy);
  voyageTick(dt, remaining);
  if (snapWatch) snapWatch();
  if (weather === 'rain') drawRain(dt);
  if (!current) { showAct(null); return; }
  const elapsed = (Date.now() - current.startedAt) / 1000;
  for (const cue of current.runner.due(elapsed)) engine.fire(cue);
  const show = current.runner.show;
  showAct(actAt(show, elapsed), show.timeline.length);
  if (current.runner.finished(elapsed)) { current = null; updateClock(); }
};

// ---------- sound ----------

// The engine reports what it draws; each report becomes a sound at once,
// so the boom lands on the same frame as the burst.
engine.on('launch', (e) => sound.launch({ pan: engine.pan(e.x), dur: e.dur, whistle: e.whistle }));
engine.on('burst', (e) => sound.boom({ pan: engine.pan(e.x), size: e.size, type: e.type }));
engine.on('crackle', (e) => sound.crackle({ pan: engine.pan(e.x), delay: e.delay, dur: e.dur, level: e.level }));
engine.on('pop', (e) => sound.pop({ pan: engine.pan(e.x) }));
engine.on('waterfall', (e) => sound.waterfall({ pan: engine.pan(e.x), dur: e.dur }));

function renderMute() {
  const btn = $('muteBtn');
  // "Silent" is muted, or the volume slider at 0: both look and act the same.
  const silent = sound.silent;
  btn.setAttribute('aria-pressed', String(silent));
  btn.setAttribute('aria-label', silent ? 'Turn sound on' : 'Mute sound');
  btn.title = silent ? 'Sound on (M)' : 'Mute (M)';
  const slider = $('volume');
  const percent = silent ? 0 : toPercent(sound.volume);
  slider.value = String(percent);
  slider.setAttribute('aria-valuetext', sound.muted ? 'Muted' : `${percent} percent`);
  const note = silent
    ? 'Sound is muted. You can turn it on at any time.'
    : 'Sound is on. You can mute it at any time.';
  $('startNote').textContent = ambient ? `${note} Ambient mode: tap or press Esc to leave it.` : note;
}

// Volume and mute. The rules are in js/volume.js; here they are applied.
function applySound(next) {
  if (next.muted !== sound.muted) sound.setMuted(next.muted);
  if (next.volume !== sound.volume) sound.setVolume(next.volume);
  renderMute();
}

function toggleMute() {
  applySound(toggleSound({ volume: sound.volume, muted: sound.muted }));
}

// On a phone there is no hover, so a tap on the mute button also opens the
// slider for a few seconds. A tap anywhere else closes it.
let volTimer = 0;
function openVolume() {
  $('vol').classList.add('is-open');
  clearTimeout(volTimer);
  volTimer = setTimeout(closeVolume, 4000);
}
function closeVolume() {
  clearTimeout(volTimer);
  $('vol').classList.remove('is-open');
}

// ---------- scenes ----------

// ---------- weather ----------

// Light rain or fog on some nights (js/weather.js): each place has its own
// weather each day; ?weather= picks it by hand. Rain is drawn on its own thin
// canvas over the scene; fog is a soft CSS band over the water. With reduce
// motion there is no rain (fog only).
const forcedWeather = weatherFrom(location.search);
let weather = 'clear';
const rainCanvas = $('rain');
const rainPen = rainCanvas.getContext('2d');
const rainDrops = createRain(140, Math.random);
function renderWeather() {
  weather = forcedWeather ?? weatherFor(new Date(), scene.id);
  if (weather === 'rain' && reducedMotion) weather = 'fog';
  document.body.dataset.weather = weather;
  rainCanvas.hidden = weather !== 'rain';
}
function drawRain(dt) {
  const w = innerWidth, h = innerHeight;
  if (rainCanvas.width !== w || rainCanvas.height !== h) { rainCanvas.width = w; rainCanvas.height = h; }
  stepRain(rainDrops, dt);
  rainPen.clearRect(0, 0, w, h);
  rainPen.strokeStyle = 'rgba(190, 205, 235, 0.28)';
  rainPen.lineWidth = 1;
  rainPen.beginPath();
  for (const d of rainDrops) {
    rainPen.moveTo(d.x * w, d.y * h);
    rainPen.lineTo((d.x + d.len * 0.12) * w, (d.y - d.len) * h);
  }
  rainPen.stroke();
}

function renderScene() {
  renderWeather();
  $('sceneLabel').textContent = `${scene.name} · ${scene.country}`;
  $('startPlace').textContent = scene.tagline || `${scene.name}, ${scene.country}.`;
  const index = scenes.indexOf(scene) + 1;
  $('startKicker').textContent = `A fireworks voyage · Stop ${String(index).padStart(2, '0')}`;
  canvas.setAttribute('aria-label', `Night scene of ${scene.name} with fireworks`);
  document.title = `BoomVoyage — ${scene.name}`;
  for (const li of $('sceneMenu').querySelectorAll('[role="option"]')) {
    li.setAttribute('aria-selected', String(li.dataset.id === scene.id));
  }
}

// ---------- station voice ----------

// In voyage mode a short recorded voice names the next stop, right after
// the travel chime. The rules are in js/voice.js, the playing in
// js/audio.js. It never changes what is shown or when.
function renderVoice() {
  const btn = $('voiceBtn');
  btn.setAttribute('aria-pressed', String(voice));
  btn.setAttribute('aria-label', voice ? 'Station voice is on: a voice names the next stop' : 'Station voice is off');
  btn.title = voice ? 'Station voice on' : 'Station voice off';
}

// Gets the clip for a place ready ahead of time, so that there is no wait
// when it is needed. By default: the next stop of the voyage.
function preloadVoice(id = nextStop(sceneIds(), scene.id)) {
  if (!shouldLoadVoice({ voyage, voice, started })) return;
  const file = voiceFile(id);
  if (file) sound.loadVoice(file);
}

// "Next stop, <city>", a moment after the travel chime has begun.
function sayNextStop(id) {
  if (!shouldLoadVoice({ voyage, voice, started })) return;
  const file = voiceFile(id);
  if (file) sound.say(file, VOICE_DELAY);
}

function setVoice(on) {
  voice = !!on;
  try { saveVoice(localStorage, voice); } catch { /* no storage: keep going */ }
  renderVoice();
  if (voice) preloadVoice(); else sound.hushVoice();
  toast(voice ? 'Station voice on' : 'Station voice off');
}

// ---------- voyage mode ----------

const sceneIds = () => scenes.map((s) => s.id);

function renderVoyage() {
  const btn = $('voyageBtn');
  btn.setAttribute('aria-pressed', String(voyage));
  btn.setAttribute('aria-label', voyage ? 'Voyage mode is on: sail to the next city after each show' : 'Voyage mode is off: stay in this city');
  btn.title = voyage ? 'Voyage mode on (V)' : 'Voyage mode (V)';
}

function setVoyage(on) {
  voyage = !!on;
  try { saveVoyage(localStorage, voyage); } catch { /* no storage: keep going */ }
  renderVoyage();
  if (voyage) {
    toast(`Voyage on · next stop ${getScene(nextStop(sceneIds(), scene.id)).name}`);
    preloadVoice();
  } else {
    cancelSail();         // turning it off keeps the city we are in
    sound.hushVoice();
    sailReady = null;
    toast('Voyage off · staying here');
  }
}

function drawSail(dark, progress) {
  const el = $('sail');
  el.style.opacity = dark.toFixed(3);
  el.style.visibility = dark > 0.001 ? 'visible' : 'hidden';
  $('sailLine').style.width = `${(progress * 100).toFixed(1)}%`;
}

// The city changes here, and only here, in voyage mode: no show is started
// and the schedule is not touched, so the countdown simply carries on.
function arrive(next, prepared) {
  scene = next;
  store(SCENE_KEY, scene.id);
  current = null;
  lastTitle = null;
  lastShow = null;
  pendingShared = null;
  if (prepared) engine.adopt(prepared); else engine.setScene(scene);
  sound.hushLife();
  sound.setScene(scene.sound);
  life = makeLife();
  renderScene();
  preloadVoice();       // the clip for the stop after this one, a whole show early
}

// Where the next sail goes, or null if there is none to make.
// On New Year's Eve, when the next show is a city's midnight show, we go to
// that city (voyage mode or not). Otherwise voyage mode goes to the next stop.
function sailTarget() {
  const n = nextMidnight();
  if (n && schedule && schedule.nextAt === n.at) return n.id !== scene.id ? { id: n.id, midnight: n } : null;
  return voyage ? { id: nextStop(sceneIds(), scene.id), midnight: null } : null;
}

function beginSail(target) {
  const next = getScene(target.id);
  sail = { next, t: 0, swapped: false, midnight: !!target.midnight };
  sailedFor = schedule ? schedule.nextAt : 0;
  $('sailStop').textContent = target.midnight ? 'New Year\u2019s Eve' : stopLabel(sceneIds(), next.id);
  $('sailTo').textContent = target.midnight ? `Midnight in ${next.name}` : sailCaption(next.name);
  sound.life('travel', { now: true });
  if (!target.midnight) sayNextStop(next.id);   // the picture says "Sailing to ...": the voice says the same
}

function endSail() {
  sail = null;
  sailReady = null;
  drawSail(0, 0);
  $('sailStop').textContent = '';
  $('sailTo').textContent = '';
}

// A show is about to start, or the visitor asked for something else: if we
// are mid-sail, arrive at once (in the dark) and lift the night.
function finishSail() {
  if (!sail) return;
  if (!sail.swapped) arrive(sail.next, sailReady && sailReady.id === sail.next.id ? sailReady.prepared : null);
  endSail();
}

// Voyage mode was switched off, or another city was picked by hand, before
// the city changed: stay, and lift the night.
function cancelSail() {
  if (!sail || sail.midnight) return;   // the way to a midnight city is not cancelled
  if (sail.swapped) { endSail(); return; }
  endSail();
  sailedFor = 0;
}

// Called every frame. Paints the next city in small steps during the quiet
// minute, then sails when the time has come.
function voyageTick(dt, remaining) {
  const target = sailTarget();
  const state = {
    on: !!target, started, showing: !!current, busy: engine.busy, life: life.active.length,
    remaining, hidden: document.hidden, sailing: !!sail || teleport.active,   // no sail while a teleport plays: one transition at a time
    sailed: !!schedule && sailedFor === schedule.nextAt,
  };
  if (sail) {
    sail.t += dt;
    const at = sailAt(sail.t, reducedMotion);
    if (at.swap && !sail.swapped) {
      arrive(sail.next, sailReady && sailReady.id === sail.next.id ? sailReady.prepared : null);
      sail.swapped = true;
    }
    drawSail(at.dark, Math.min(1, sail.t / sailLength(reducedMotion)));
    if (at.stage === 'done') endSail();
    return;
  }
  if (shouldPrepare(state, reducedMotion)) {
    const id = target.id;
    if (!sailReady || sailReady.id !== id) sailReady = { id, prepared: engine.prepare(getScene(id)), wait: 0 };
    // One small step, then a pause, so no two heavy frames come together.
    sailReady.wait -= dt;
    if (!sailReady.prepared.ready && sailReady.wait <= 0) { sailReady.prepared.step(); sailReady.wait = 0.35; }
  }
  if (shouldSail(state, reducedMotion)) beginSail(target);
}

function setScene(id) {
  const next = getScene(id);
  closeMenu();
  if (sail) {
    if (sail.swapped || sail.midnight) finishSail();
    else { cancelSail(); sailedFor = schedule ? schedule.nextAt : 0; }   // this quiet stretch had its sail: no new one sets off at once
  }
  sailReady = null;
  if (next === scene) return;
  scene = next;
  store(SCENE_KEY, scene.id);
  current = null;
  lastTitle = null;
  lastShow = null;
  pendingShared = null;
  schedule = null;
  engine.setScene(scene);
  sound.hushLife();
  sound.setScene(scene.sound);
  life = makeLife();
  renderScene();
  const teleporting = shouldTeleport({ started });   // voyage mode, if on, goes on from here
  if (teleporting) showAfterTeleport();
  else if (started) launch();    // a new harbour says hello with a show
  updateClock();
  preloadVoice();           // voyage mode goes on from here: get the next stop's clip
  // Only the city menu calls this, so it is always a pick by hand.
  if (teleporting) teleport.play(scene.name, teleportClip({ voice }, scene.id));
}

// After a teleport the new city's show waits for the glow and a pause. It is
// put on the countdown, so the clock shows the real start and only one show
// can begin; a new pick replaces it. A midnight that is due or near keeps its rules.
function showAfterTeleport() {
  const n = nextMidnight();
  if ((n && Date.now() >= n.at) || heldForMidnight()) { launch(); return; }
  schedule = { intervalMs: intervalMs(), nextAt: Date.now() + teleportWait(reducedMotion) };
  alignWithMidnight();
}

// The quiet "support" link at the foot of the place menu: the only place its
// address and words are written. Set SUPPORT_URL to '' to remove the link.
const SUPPORT_URL = 'https://ko-fi.com/boomvoyage';
const SUPPORT_LABEL = 'Support BoomVoyage';

function buildMenu() {
  const menu = $('sceneMenu');
  for (const s of scenes) {
    const li = document.createElement('li');
    li.setAttribute('role', 'option');
    li.tabIndex = 0;
    li.dataset.id = s.id;
    const small = document.createElement('small');
    small.textContent = s.country;
    li.append(s.name, small);
    li.addEventListener('click', () => setScene(s.id));
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setScene(s.id); }
    });
    menu.append(li);
  }
  const soon = document.createElement('li');
  soon.className = 'soon';
  soon.setAttribute('aria-disabled', 'true');
  soon.textContent = 'More places are on the way';
  menu.append(soon);
  if (SUPPORT_URL) {
    const support = document.createElement('li');
    support.className = 'support';
    support.setAttribute('role', 'note');
    const a = document.createElement('a');
    a.href = SUPPORT_URL;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = SUPPORT_LABEL;
    support.append(a);
    menu.append(support);
  }
}

function openMenu() {
  for (const file of menuClips(sceneIds(), { voice, started })) sound.loadVoice(file);   // no wait for the teleport voice
  $('sceneMenu').hidden = false;
  $('sceneBtn').setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  $('sceneMenu').hidden = true;
  $('sceneBtn').setAttribute('aria-expanded', 'false');
}
const menuOpen = () => !$('sceneMenu').hidden;

// ---------- share link ----------

let toastTimer = 0;
function toast(text, ms = 2400) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), ms);
}

// Shown by the ? key. Keep in step with the keydown handler below and the README "Keys:" line.
const KEY_HELP = 'Keys: Space show · M mute · P postcard · V voyage · F fullscreen · A ambient · Esc back · ? this help';

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* no permission: try the old way */ }
  try {
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  } catch { return false; }
}

// Last resort: show the link so it can be copied by hand.
function showLinkBox(url) {
  $('linkField').value = url;
  $('linkBox').hidden = false;
  $('linkField').focus();
  $('linkField').select();
}
function closeLinkBox() {
  if ($('linkBox').hidden) return false;
  $('linkBox').hidden = true;
  $('shareBtn').focus();
  return true;
}

async function shareLink() {
  const url = buildShareLink(location.href, lastShow ?? { scene: scene.id });   // before the first show: just the place
  if (await copyText(url)) toast('Link copied');
  else showLinkBox(url);
}

// ---------- postcard ----------

// A picture of the sky on a card with a caption. Everything happens here,
// on the press of the button: the show itself never does any extra work
// for it.

// Where the city is on the canvas, in canvas pixels (for the phone card).
function postcardView() {
  const v = engine.view;
  return { horizon: v.hz * v.dpr, skylineTop: engine.litBand.h ? engine.litBand.y * v.dpr : undefined };
}
const postcardInfo = () => ({ id: scene.id, name: scene.name, country: scene.country, showNo: showCount, date: new Date() });

function makePostcard(source = canvas, view = postcardView(), info = postcardInfo()) {
  const css = getComputedStyle(document.documentElement);
  const fonts = { display: css.getPropertyValue('--display').trim(), text: css.getPropertyValue('--text').trim() };
  return { card: drawPostcard(source, info, fonts, view), caption: postcardCaption(info), fileName: postcardFileName({ id: info.id, showNo: info.showNo }) };
}

// How much firework light is in the part of the sky that goes on the card.
// Read from the small glow picture the engine keeps anyway, shrunk to a few
// thousand pixels. Each of those pixels counts only up to LIGHT_CAP, and
// the score is lowered while the flash of a burst is still in the air
// (engine.light.i): so a burst that has opened wide across the sky scores
// more than the white ball at the moment it goes off.
const LIGHT_CAP = 8;      // out of 255
const PROBE_W = 32, PROBE_H = 40;
let lightProbe = null;
function skyLight(view) {
  if (!lightProbe) {
    const c = document.createElement('canvas');
    c.width = PROBE_W;
    c.height = PROBE_H;
    lightProbe = c.getContext('2d', { willReadFrequently: true });
    lightProbe.imageSmoothingQuality = 'high';
  }
  const part = postcardLayout(canvas.width, canvas.height, undefined, view).source;
  const glow = engine.glow.c, kx = glow.width / canvas.width, ky = glow.height / canvas.height;
  lightProbe.globalCompositeOperation = 'copy';
  lightProbe.drawImage(glow, part.x * kx, part.y * ky, part.w * kx, part.h * ky, 0, 0, PROBE_W, PROBE_H);
  const data = lightProbe.getImageData(0, 0, PROBE_W, PROBE_H).data;
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += Math.min(LIGHT_CAP, (data[i] + data[i + 1] + data[i + 2]) / 3);
  return (sum / (data.length / 4)) * (1 - 0.6 * Math.min(1, engine.light.i));
}

// The frame for the postcard: { source, view, info }.
// Desktop, or a quiet sky: the canvas as it is now, as always.
// A phone during a show: watch for up to a few seconds and keep the frame
// with the most light (see createMomentPicker), so that a card asked for
// at the start of a show is not an empty sky.
let snapWatch = null;    // called every frame while a postcard is waiting
function bestMoment() {
  const view = postcardView();
  const live = () => !!current || engine.busy;
  if (!postcardLayout(canvas.width, canvas.height, undefined, view).phone || !live()) {
    return Promise.resolve({ source: canvas, view, info: postcardInfo() });
  }
  toast('Waiting for the brightest moment\u2026');
  return new Promise((done) => {
    const picker = createMomentPicker();
    const held = document.createElement('canvas');
    held.width = canvas.width;
    held.height = canvas.height;
    const pen = held.getContext('2d');
    const from = scene, t0 = performance.now();
    let info = postcardInfo(), frames = 0;
    const finish = () => { snapWatch = null; clearTimeout(guard); done({ source: held, view, info }); };
    // If no frames are drawn (the tab went to the background), do not wait for ever.
    const guard = setTimeout(finish, 5000);
    const look = () => {
      // Another city, or another window size: what we hold is the card.
      if (scene !== from || canvas.width !== held.width || canvas.height !== held.height) { finish(); return; }
      const answer = picker.feed((performance.now() - t0) / 1000, skyLight(view), live());
      if (answer.keep) {
        pen.globalCompositeOperation = 'copy';
        pen.drawImage(canvas, 0, 0);
        info = postcardInfo();
      }
      if (answer.done) finish();
    };
    snapWatch = () => { frames += 1; if (frames % 2 === 0) look(); };
    look();
  });
}

function download(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

let snapping = false;
async function savePostcard() {
  if (!started || snapping) return;
  snapping = true;
  $('snapBtn').disabled = true;
  try {
    const moment = await bestMoment();
    const { card, caption, fileName } = makePostcard(moment.source, moment.view, moment.info);
    const blob = await new Promise((done) => card.toBlob(done, 'image/png'));
    if (!blob) throw new Error('no picture');
    // Phones: the share sheet, if it can take a picture file.
    const file = typeof File === 'function' ? new File([blob], fileName, { type: 'image/png' }) : null;
    const canShareFiles = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (postcardRoute({ canShareFiles, touch }) === 'share') {
      try {
        await navigator.share({ files: [file], title: caption });
        toast('Postcard shared');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;   // the share sheet was closed: nothing to say
        // any other problem: fall through and download it instead
      }
    }
    download(blob, fileName);
    toast('Postcard saved');
  } catch {
    toast('Could not make the postcard');
  } finally {
    snapping = false;
    $('snapBtn').disabled = false;
  }
}

// ---------- ambient (TV) mode ----------

// Keep the screen awake only while ambient mode is on and the show has started.
function syncScreenLock() {
  if (ambient && started) screenLock.request();
  else screenLock.release();
}

function setAmbient(on, { hint = false } = {}) {
  if (ambient === on) return;
  ambient = on;
  document.body.classList.toggle('ambient', on);
  $('ambientBtn').setAttribute('aria-pressed', String(on));
  renderMute();
  syncScreenLock();
  if (on) {
    closeMenu();
    closeLinkBox();
    if (hint) toast('Ambient mode · tap or press Esc to leave');
  } else {
    $('toast').classList.remove('is-on');
    wake();
  }
}

// ---------- fullscreen ----------

const root = document.documentElement;
const fsRequest = root.requestFullscreen || root.webkitRequestFullscreen;
const fsExit = document.exitFullscreen || document.webkitExitFullscreen;
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;

function toggleFullscreen() {
  if (!fsRequest) return;
  try {
    const result = fsElement() ? fsExit.call(document) : fsRequest.call(root);
    if (result && result.catch) result.catch(() => {});
  } catch { /* the browser said no: nothing to do */ }
}

function renderFullscreen() {
  const on = !!fsElement();
  $('fsBtn').setAttribute('aria-label', on ? 'Leave fullscreen' : 'Fullscreen');
  $('fsBtn').setAttribute('aria-pressed', String(on));
}

// ---------- quiet UI ----------

// After a few seconds without input the controls dim, so the show has the
// screen. Any movement, tap or key brings them back.
function wake() {
  ui.classList.remove('is-idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (started && !menuOpen() && !ui.contains(document.activeElement)) ui.classList.add('is-idle');
    else wake();
  }, IDLE_MS);
}

// ---------- start ----------

function begin() {
  if (started) return;
  started = true;
  sound.start(scene.sound);       // inside the click, so the browser allows audio
  $('start').classList.add('is-gone');
  ui.classList.remove('is-hidden');
  launch();
  wake();
  syncScreenLock();
  preloadVoice();
}

// ---------- wiring ----------

// Handy in the browser console, e.g. boomvoyage.engine.P.count
window.boomvoyage = { engine, sound, get skyCount() { return skyCount; }, get presses() { return presses; }, screenLock, makePostcard, bestMoment, skyLight, postcardView, get life() { return life; }, get scene() { return scene; }, get sail() { return sail; }, get sailReady() { return sailReady; }, get schedule() { return schedule; }, get newYear() { return newYear; }, set schedule(value) { schedule = value; } };

// ?debug=1: "new year mode: on/off", when it starts and ends (in the
// visitor's own time and in UTC), and the test clock if one is set.
// It only reports: nothing here changes what the mode does.
function newYearLine() {
  const now = Date.now() + clockOffset;
  let text = `new year mode: ${newYear.active ? 'on' : 'off'}`;
  try {
    const span = newYearWindow(now, cities);
    if (span) {
      const local = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      const both = (ms) => `${local.format(new Date(ms))} (${new Date(ms).toISOString().slice(0, 16)}Z)`;
      text += newYear.active
        ? ` · welcoming ${newYear.year} · next midnight ${nextMidnight()?.name ?? 'none left'}\n  on since ${both(span.start)}`
        : `\n  starts ${both(span.start)}`;
      text += `\n  = when 30 Dec begins in your time zone (${span.zone})\n  ends ${both(span.end)}, after midnight in ${span.last.name}`;
    }
  } catch { /* no time zone data: just on/off */ }
  if (link.clock !== null) text += `\n  test clock ${new Date(now).toISOString().slice(0, 19)}Z`;
  return text;
}

// ?debug=1: a small frame-rate meter, to compare browsers with real numbers.
// It looks at the last 600 frames (about ten seconds).
if (link.debug) {
  engine.stats = createFrameStats(600);
  const meter = document.createElement('div');
  meter.className = 'meter';
  document.body.append(meter);
  setInterval(() => {
    const v = engine.view;
    meter.textContent = `${formatStats(engine.stats.summary())}\n`
      + `${engine.P.count} sparks · canvas ${canvas.width}×${canvas.height} · pixel ratio ${v.dpr}\n`
      + `fireworks layer ${engine.fx.c.width}×${engine.fx.c.height} (quality step ${engine.governor.level + 1} of 3)\n`
      + `life: ${life.active.map((e) => e.id).join(', ') || '-'}\n`
      + `${newYearLine()}\n`
      + `your fireworks: ${skyCount.shells} shells · ${skyCount.big} big · ${skyCount.comets} comets · ${skyCount.heldBack} held back by the limits\n`
      + `station voice: ${voice ? 'on' : 'off'} (voyage sails and picks by hand)\n`
      + `voyage: ${voyage ? (sail ? `sailing to ${sail.next.name}` : sailReady ? `on · ${getScene(sailReady.id).name} ${sailReady.prepared.ready ? 'ready' : 'being painted'}` : 'on') : 'off'}\n`
      + `life sounds: press ${LIFE_SOUNDS.map((kind, i) => `${i + 1} ${kind}`).join(' · ')}`;
  }, 500);
}

// Keep the floating messages just above the bottom row, whatever its height.
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--footer', `${document.querySelector('.bottom').offsetHeight}px`);
  }).observe(document.querySelector('.bottom'));
}

document.body.classList.toggle('ambient', ambient);
$('ambientBtn').setAttribute('aria-pressed', String(ambient));
buildMenu();
renderScene();
renderMute();
renderVoyage();
renderVoice();
renderFullscreen();
updateClock();
if (!fsRequest) $('fsBtn').hidden = true;

engine.setScene(scene);
engine.start();

$('startBtn').addEventListener('click', begin);

// The clock text only needs a few updates per second. Browsers slow this
// timer in background tabs, which is fine: every update reads Date.now().
setInterval(() => { refreshNewYear(); alignWithMidnight(); checkSchedule(); updateClock(); }, 250);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.suspend(); else if (started) sound.resume();
  if (!document.hidden) screenLock.refresh(); // the browser lets go of the lock while the tab is hidden
  checkSchedule();
  updateClock();
});

let resizeQueued = false;
window.addEventListener('resize', () => {
  if (resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(() => { resizeQueued = false; engine.resize(); });
});

// ---------- playing in the sky ----------

// A tap sends up a shell of your own, a long press a big one, and a drag
// draws a path that a fan of comets follows. The rules are in js/touch.js.
// These fireworks have their own random numbers (so no show is changed by
// them) and their own limits (so the frame rate is kept).
const skyRand = createRandom((Date.now() ^ 0x5bd1e995) >>> 0);
const skyBuckets = { shells: createBucket(LIMITS.shells), big: createBucket(LIMITS.big), comets: createBucket(LIMITS.comets), whoosh: createBucket(LIMITS.whoosh) };
const skyCount = { shells: 0, big: 0, comets: 0, heldBack: 0 };   // shown with ?debug=1
const presses = new Map();   // pointer id -> the press of that finger or mouse button
const holdRing = $('holdRing');
holdRing.style.setProperty('--wait', `${RING_DELAY_MS}ms`);
holdRing.style.setProperty('--hold', `${HOLD_MS - RING_DELAY_MS}ms`);
let ringOwner = null;        // the pointer the ring belongs to

// May one more be fired? Not if the sky is full of sparks, and not faster
// than the limit (slower on the lower quality steps and with reduce motion).
function skyAllows(kind, bucket) {
  const ok = hasRoom(kind, engine.P.count, engine.P.max) && bucket.take(performance.now(), paceFor(engine.governor.level, reducedMotion));
  if (!ok) skyCount.heldBack += 1;
  return ok;
}

function fireShell(x, y, big) {
  if (!skyAllows(big ? 'big' : 'shell', big ? skyBuckets.big : skyBuckets.shells)) return false;
  engine.launchAt(x, y, (big ? bigShell : tapShell)(tapColors(), skyRand), skyRand);
  skyCount[big ? 'big' : 'shells'] += 1;
  return true;
}

function showRing(id, x, y, touch) {
  ringOwner = id;
  holdRing.style.setProperty('--x', `${x}px`);
  holdRing.style.setProperty('--y', `${y}px`);
  holdRing.classList.toggle('is-touch', touch);
  holdRing.classList.remove('is-on', 'is-done');
  void holdRing.offsetWidth;          // so the animation starts again from the beginning
  holdRing.classList.add('is-on');
}
// `fired`: the ring opens out and fades (the big shell is on its way).
function hideRing(id, fired = false) {
  if (ringOwner !== id) return;
  ringOwner = null;
  holdRing.classList.remove('is-on');
  holdRing.classList.toggle('is-done', fired);
}

// The long press has arrived: one big shell (an ordinary one if a big one
// went up a moment ago).
function holdFired(id, press) {
  hideRing(id, true);
  if (!fireShell(press.x0, press.y0, true)) fireShell(press.x0, press.y0, false);
}

function endPress(id) {
  const press = presses.get(id);
  if (!press) return;
  clearTimeout(press.timer);
  presses.delete(id);
  hideRing(id);
  try { canvas.releasePointerCapture(id); } catch { /* not captured */ }
}

canvas.addEventListener('pointerdown', (e) => {
  if (!started) return;
  if (ambient) { setAmbient(false); return; } // a tap leaves ambient mode; it does not fire a shell
  if (menuOpen()) { closeMenu(); return; }
  if (e.pointerType === 'mouse' && e.button !== 0) return;       // only the main mouse button plays
  if (presses.size >= MAX_PRESSES || presses.has(e.pointerId)) return;
  const press = startPress(performance.now(), e.clientX, e.clientY, e.pointerType);
  press.trail = createTrail(e.clientX, e.clientY);
  press.comets = 0;
  press.colors = tapColors();
  const check = () => {
    if (presses.get(e.pointerId) !== press) return;
    if (pressTick(press, performance.now()) === 'hold') holdFired(e.pointerId, press);
    else if (press.state === 'pressing') press.timer = setTimeout(check, 16);   // the timer came a moment early
  };
  press.timer = setTimeout(check, HOLD_MS);
  presses.set(e.pointerId, press);
  // Keep getting this pointer's moves, also when it leaves the canvas.
  try { canvas.setPointerCapture(e.pointerId); } catch { /* an old browser: moves over the canvas still arrive */ }
  if (presses.size === 1) showRing(e.pointerId, e.clientX, e.clientY, e.pointerType !== 'mouse');
});

canvas.addEventListener('pointermove', (e) => {
  const press = presses.get(e.pointerId);
  if (!press || pressMove(press, performance.now(), e.clientX, e.clientY) !== 'drag') return;
  clearTimeout(press.timer);
  hideRing(e.pointerId);
  const view = { horizon: engine.view.hz, U: engine.U };
  for (const place of press.trail.add(e.clientX, e.clientY)) {
    const n = press.comets;
    press.comets += 1;                 // counted even when held back, so the fan keeps its left-right order
    if (!skyAllows('comet', skyBuckets.comets)) continue;
    engine.drawnComet(cometFor(place, n, view, press.colors, skyRand));
    skyCount.comets += 1;
    if (skyBuckets.whoosh.take(performance.now())) sound.launch({ pan: engine.pan(place.x), dur: 0.35, whistle: false });
  }
});

canvas.addEventListener('pointerup', (e) => {
  const press = presses.get(e.pointerId);
  if (!press) return;
  const what = pressUp(press, performance.now());
  if (what === 'tap') fireShell(press.x0, press.y0, false);
  else if (what === 'hold') holdFired(e.pointerId, press);
  endPress(e.pointerId);
});
// The browser took the pointer away (a call came in, the tab changed):
// nothing is fired.
canvas.addEventListener('pointercancel', (e) => endPress(e.pointerId));
// A long press must not open the browser's own menu over the sky.
canvas.addEventListener('contextmenu', (e) => { if (started) e.preventDefault(); });

$('launchBtn').addEventListener('click', () => {
  launch();
  const btn = $('launchBtn');
  btn.disabled = true;
  setTimeout(() => { btn.disabled = false; }, 1500);
});
$('muteBtn').addEventListener('click', () => {
  toggleMute();
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) openVolume();
});
$('volume').addEventListener('input', (e) => {
  applySound(slideTo({ volume: sound.volume, muted: sound.muted }, Number(e.target.value) / 100));
  if ($('vol').classList.contains('is-open')) openVolume();   // keep it open while it is used
});
$('volume').step = String(VOLUME_STEP * 100);
$('shareBtn').addEventListener('click', shareLink);
$('snapBtn').addEventListener('click', savePostcard);
$('voyageBtn').addEventListener('click', () => setVoyage(!voyage));
$('voiceBtn').addEventListener('click', () => setVoice(!voice));
$('ambientBtn').addEventListener('click', () => setAmbient(true, { hint: true }));
$('linkDone').addEventListener('click', closeLinkBox);
$('fsBtn').addEventListener('click', toggleFullscreen);
$('sceneBtn').addEventListener('click', () => (menuOpen() ? closeMenu() : openMenu()));
document.addEventListener('fullscreenchange', renderFullscreen);
document.addEventListener('webkitfullscreenchange', renderFullscreen);

document.addEventListener('pointerdown', (e) => {
  if (menuOpen() && !e.target.closest('.switcher')) closeMenu();
  if (!e.target.closest('.vol')) closeVolume();
});

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  wake();
  if (e.repeat) return; // a held key acts once: a held Space must not start show after show
  if (e.key === 'Escape') { closeLinkBox(); closeMenu(); closeVolume(); if (e.target === $('volume')) $('muteBtn').focus(); setAmbient(false); return; }
  if (e.target.closest && e.target.closest('input, textarea')) return; // typing or selecting: keys are not shortcuts
  if (!started) return; // Enter / Space on the start button are handled by the browser
  const onControl = e.target.closest && e.target.closest('button, a, [role="option"]');
  const key = e.key.toLowerCase();
  // ?debug=1 only: hear each life sound at once, without waiting for its event.
  if (link.debug && /^[1-9]$/.test(key) && LIFE_SOUNDS[Number(key) - 1]) {
    const kind = LIFE_SOUNDS[Number(key) - 1];
    const played = sound.life(kind, { now: true });
    toast(played ? `Life sound: ${kind}` : sound.silent ? 'Sound is muted' : `Not played: ${kind} (two are already playing)`);
    return;
  }
  if (key === 'm') toggleMute();
  else if (key === 'f') toggleFullscreen();
  else if (key === 'p' && !ambient) savePostcard();
  else if (key === 'v') setVoyage(!voyage);
  else if (key === 'a') setAmbient(!ambient, { hint: true });
  else if (key === '?') toast(KEY_HELP, 6000);
  else if ((key === ' ' || key === 'enter') && !onControl) { e.preventDefault(); launch(); }
});

for (const type of ['pointermove', 'pointerdown', 'touchstart']) {
  window.addEventListener(type, wake, { passive: true });
}
