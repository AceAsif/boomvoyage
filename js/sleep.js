// Sleep timer for ambient mode: ?sleep=30 puts the page to rest after 30
// minutes of ambient mode (no more shows, no sound, the screen may turn off).

export const SLEEP_MAX_MIN = 720;   // 12 hours

// "?sleep=30" -> 30 (minutes). Missing, not a whole number, or out of 1..720 -> null.
export function sleepMinutes(search = '') {
  const raw = (new URLSearchParams(search).get('sleep') || '').trim();
  if (!/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= SLEEP_MAX_MIN ? n : null;
}
