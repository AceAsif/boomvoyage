// The teleport: a short, playful change of city when the visitor picks a
// place by hand from the city menu, with voyage mode off or on (voyage mode
// then goes on from the picked city). The automatic sails are not touched. A teal and
// purple glow with a small flying saucer, a funny caption, a synthesised
// "whoosh" and then the same "Next stop, <city>" clip as voyage mode.
//
// The city itself changes at once (in main.js); its first show is set on
// the countdown for after the glow and a short pause (teleportWait).
// Page load, share links and ?voyage=1 never get here: only a menu pick does.
import { voiceFile } from './voice.js';

// The captions, picked at random. Add or change lines here only.
export const TELEPORT_LINES = [
  'Teleporting to {city}',
  'Beaming up to {city}',
  'Flying saucer to {city}',
  'Warp jump to {city}',
];

export const TELEPORT_MS = 1800;        // the whole overlay
export const TELEPORT_CALM_MS = 1200;   // reduce motion: a plain short fade
export const TELEPORT_VOICE_DELAY = 0.75; // seconds: the voice comes as the whoosh dies away
export const TELEPORT_PAUSE_MS = 2500;  // the quiet pause after the glow, before the new city's show

// Milliseconds from a pick by hand to the new city's show: the glow, then the pause.
export const teleportWait = (calm) => (calm ? TELEPORT_CALM_MS : TELEPORT_MS) + TELEPORT_PAUSE_MS;

export function teleportCaption(name, random = Math.random) {
  const i = Math.min(TELEPORT_LINES.length - 1, Math.floor(random() * TELEPORT_LINES.length));
  return TELEPORT_LINES[i].replace('{city}', name);
}

// Only after "Tap to start": no sound or show before that.
export function shouldTeleport({ started }) {
  return !!started;
}

// The clip to say after the whoosh, or null: same switch as voyage mode
// (the Station voice button, ?voice=0); a city without a clip stays silent.
export function teleportClip({ voice }, sceneId) {
  return voice ? voiceFile(sceneId) : null;
}

// The clips to load when the city menu opens, so the voice has no wait.
export function menuClips(ids, { voice, started }) {
  if (!shouldTeleport({ started })) return [];
  return ids.map((id) => teleportClip({ voice }, id)).filter(Boolean);
}

// A rising and falling breath of filtered noise with a sliding tone under
// it. It goes through sound.voice(), so through the master volume and the
// limiter: mute and the volume slider reach it.
export function whoosh(sound) {
  if (!sound.live || (typeof document !== 'undefined' && document.hidden)) return null;
  const ctx = sound.ctx, t = ctx.currentTime, end = t + 0.9;
  const air = sound.noise();
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 1.4;
  band.frequency.setValueAtTime(250, t);
  band.frequency.exponentialRampToValueAtTime(3200, t + 0.45);
  band.frequency.exponentialRampToValueAtTime(700, end);
  const tone = ctx.createOscillator();
  tone.frequency.setValueAtTime(180, t);
  tone.frequency.exponentialRampToValueAtTime(1400, t + 0.5);
  tone.frequency.exponentialRampToValueAtTime(400, end);
  const toneLevel = ctx.createGain();
  toneLevel.gain.value = 0.2;
  const level = ctx.createGain();
  level.gain.setValueAtTime(0.0001, t);
  level.gain.exponentialRampToValueAtTime(0.3, t + 0.35);
  level.gain.exponentialRampToValueAtTime(0.0001, end);
  air.connect(band).connect(level);
  tone.connect(toneLevel).connect(level);
  level.connect(sound.voice(0, true));
  tone.start(t);
  tone.stop(end + 0.05);
  air.stop(end + 0.05);
  return {
    stop() {
      const now = ctx.currentTime;
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(0.0001, now, 0.03);
      try { air.stop(now + 0.15); tone.stop(now + 0.15); } catch { /* already stopped */ }
    },
  };
}

// The overlay and its sounds. A new pick while one is playing stops the old
// one at once and starts again with the new city: nothing is queued.
export function createTeleport({ el, text, sound, calm = false, later = setTimeout, cancel = clearTimeout, random = Math.random }) {
  let timer = 0, fade = null, air = null;
  function stop() {
    cancel(timer);
    timer = 0;
    if (fade) fade.cancel();
    fade = null;
    if (air) air.stop();
    air = null;
    el.classList.remove('is-on');
  }
  function play(name, clip) {
    stop();
    const ms = calm ? TELEPORT_CALM_MS : TELEPORT_MS;
    text.textContent = teleportCaption(name, random);
    el.classList.toggle('is-calm', calm);
    el.classList.add('is-on');
    // Web Animations, not CSS: the page's reduce-motion rule switches CSS
    // animations off, and the calm path still needs its plain fade.
    if (el.animate) fade = el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
    air = whoosh(sound);
    if (clip) sound.say(clip, TELEPORT_VOICE_DELAY); else sound.hushVoice();   // say() also hushes: one voice at a time
    timer = later(() => { air = null; stop(); }, ms);
  }
  return { play, stop, get active() { return !!timer; } };
}
