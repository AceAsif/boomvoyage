// Sound captions for people who cannot hear the show: a short line of words
// ("boom ×3 · crackle") for the sounds of the last moment. Pure: no DOM, no clock.

const WORDS = {
  launch: (e) => (e.whistle ? 'whistle' : 'whoosh'),
  burst: (e) => (e.size >= 1.4 ? 'big boom' : 'boom'),
  crackle: () => 'crackle',
  pop: () => 'pop',
  waterfall: () => 'fizzing',
  horn: () => 'boat horn',
  water: () => 'water',
  chime: () => 'chime',
  bell: () => 'bell',
  furin: () => 'wind chime',
  gong: () => 'gong',
  travel: () => 'travel chime',
};

// The word for one sound, or null for a sound with no caption.
export function soundWord(kind, e = {}) {
  const word = WORDS[kind];
  return word ? word(e) : null;
}

// Keeps the words heard in the last `holdMs`, counted, in the order first heard.
export function createCaptionLine(holdMs = 1500) {
  const heard = new Map();   // word -> { n, at }
  return {
    add(word, now) {
      if (!word) return;
      const h = heard.get(word);
      if (h && now - h.at <= holdMs) { h.n += 1; h.at = now; } else { heard.delete(word); heard.set(word, { n: 1, at: now }); }
    },
    text(now) {
      for (const [w, h] of heard) if (now - h.at > holdMs) heard.delete(w);
      return [...heard].map(([w, h]) => (h.n > 1 ? `${w} ×${h.n}` : w)).join(' · ');
    },
  };
}
