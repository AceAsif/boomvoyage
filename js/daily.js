// ?daily=1: the day's show. Everyone who opens the page on the same day
// (by UTC, so the whole world agrees at any moment) gets the same first show.

// 2027-01-02 -> the same 32-bit seed all day; another day, another seed.
export function dailySeed(date) {
  const day = Math.floor(date.getTime() / 86400000);   // days since 1970-01-01 UTC
  let h = Math.imul(day ^ 0x5bd1e995, 2654435761);
  h ^= h >>> 15;
  return Math.imul(h, 0x85ebca6b) >>> 0;
}
