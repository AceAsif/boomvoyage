// Fire shells with a game controller. Pure: no browser objects, so it can be tested.
//
// Standard layout: A (0) a shell, B (1) a big shell, X (2) a shell on the
// left, Y (3) a shell on the right, Start (9) launch a show.
export const PAD = { 0: 'shell', 1: 'big', 2: 'left', 3: 'right', 9: 'launch' };

// The actions of the buttons that went down since the last look. `prev` is the
// set of button numbers that were down; it is updated, so a held button acts once.
export function padActions(buttons, prev) {
  const out = [];
  buttons.forEach((b, i) => {
    const down = !!(b && (b.pressed || b.value > 0.5));
    if (down && !prev.has(i) && PAD[i]) out.push(PAD[i]);
    if (down) prev.add(i); else prev.delete(i);
  });
  return out;
}
