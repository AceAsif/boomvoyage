// Weather on some nights: light rain or low fog. Pure: no DOM, no clock.
//
// Each place has its own weather for each UTC day, so everyone sees the same
// night: about 1 night in 7 has light rain, 1 in 7 fog, the rest are clear.
// ?weather=rain, fog or clear picks it by hand.

export const WEATHERS = ['clear', 'rain', 'fog'];

export function weatherFor(date, placeId) {
  let h = Math.floor(date.getTime() / 86400000) >>> 0;
  for (const ch of placeId) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0;
  h ^= h >>> 13;
  const r = (Math.imul(h, 0x5bd1e995) >>> 0) / 4294967296;
  return r < 1 / 7 ? 'rain' : r < 2 / 7 ? 'fog' : 'clear';
}

// "?weather=fog" -> 'fog'; missing or unknown -> null.
export function weatherFrom(search = '') {
  const w = (new URLSearchParams(search).get('weather') || '').trim().toLowerCase();
  return WEATHERS.includes(w) ? w : null;
}

// Light rain: thin slanted streaks, as shares of the screen (0..1).
export function createRain(count, rand) {
  return Array.from({ length: count }, () => ({ x: rand(), y: rand(), len: 0.02 + rand() * 0.03, speed: 0.9 + rand() * 0.5 }));
}

// Moves the drops on by `dt` seconds; a drop that falls off the bottom starts again at the top.
export function stepRain(drops, dt) {
  for (const d of drops) {
    d.y += d.speed * dt;
    d.x -= d.speed * dt * 0.12;
    if (d.y > 1) { d.y -= 1 + d.len; }
    if (d.x < 0) d.x += 1;
  }
}
