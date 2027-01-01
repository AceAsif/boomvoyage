// "My stats": how many shows this browser has watched in each place. Kept in
// localStorage only; it never leaves the device. Pure: no DOM, no storage.

export const WATCHED_KEY = 'boomvoyage.watched';

// The saved text -> { sydney: 4, paris: 1 }. Broken or odd data counts as nothing.
export function readWatched(text) {
  const out = {};
  try {
    const saved = JSON.parse(text);
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      for (const [id, n] of Object.entries(saved)) if (/^[a-z0-9-]{1,40}$/.test(id) && Number.isSafeInteger(n) && n > 0) out[id] = n;
    }
  } catch { /* nothing saved yet */ }
  return out;
}

// One more show watched in `id`.
export function addWatched(counts, id) {
  return { ...counts, [id]: (counts[id] || 0) + 1 };
}

// The words under a place in the menu: "France" or "France · 3 seen".
export function placeNote(country, n) {
  return n > 0 ? `${country} · ${n} seen` : country;
}
