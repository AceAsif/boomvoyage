// Dawn and dusk: a soft glow low in the sky when it is really dusk or dawn in
// the city (its own clock). Pure: no DOM, no clock of its own.
//   dusk 18:00-21:00 local, strongest at 18:00, gone by 21:00
//   dawn 04:00-07:00 local, growing to its strongest at 07:00
// Night hours (and the day) get no glow: the scenes are night scenes.

// `hour` is the local time in hours (19.5 = 19:30). -> { kind, strength 0..1 }
export function skyGlow(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 18 && h < 21) return { kind: 'dusk', strength: (21 - h) / 3 };
  if (h >= 4 && h < 7) return { kind: 'dawn', strength: (h - 4) / 3 };
  return { kind: null, strength: 0 };
}
