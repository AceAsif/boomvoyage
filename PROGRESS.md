# Progress - Teleport transition
Branch: feature/teleport-transition (made from main at 9fd59fe)
Last updated: 2026-12-06

Task: a short, playful change of city (teal/purple glow, small UFO, funny caption, synthesised whoosh, then the "Next stop, <city>" clip) when a city is picked by hand from the city menu while voyage mode is off. Voyage mode does not change.
(Notes of earlier tasks are in git history: see PROGRESS.md at commit 9fd59fe.)

## Done
- Step 1: `js/teleport.js` (new): caption list (one place), `shouldTeleport`, `teleportClip`, `menuClips`, the Web Audio `whoosh` (through `sound.voice()`, so master volume, mute and limiter) and `createTeleport` (overlay, repeat pick restarts, reduce motion = plain 1.2 s fade with no UFO). `js/main.js`: the overlay plays at the end of `setScene` (the city has already changed, so shows and countdown are not moved); `openMenu` loads the seven clips. `index.html`: the overlay with a small SVG saucer. `css/style.css`: teal/purple styles. `tests/teleport.test.js` (new, 9 tests). 410 tests pass.

- Step 2: browser check (own server on port 8126): no teleport on load or with voyage on; a pick shows the caption, the show starts at once and the countdown stays at 120 s; a fast second pick shows only the second city; the voice plays; the seven clips load when the menu opens; the caption fits a 375 px phone; no console errors. Docs: README.md (Teleport paragraph, test file, file list), SUMMARY.md (one line, file list, 410 tests, a hand test; 396 words), "Website links for testing.md" (two links and what to see). 410 tests pass.

- Step 3: pull request #16 opened (no trailers).
- Step 4 (owner's change): the show now starts 2.5 s after the glow ends. `TELEPORT_PAUSE_MS = 2500` and `teleportWait(calm)` in `js/teleport.js`. `js/main.js`: `showAfterTeleport()` puts the show on the countdown (`schedule.nextAt` = now + glow + pause, the 2-minute interval kept), so the clock shows the real start and `checkSchedule` starts exactly one show. A new pick sets `schedule = null` first, so the old wait is gone. A due or near midnight still uses `launch()`. Same pause with reduce motion (1.2 s fade + 2.5 s). 3 new tests; 413 pass.

- Step 5: browser check: the glow ends at 1.8 s, the countdown goes on to zero and the Paris show starts at 4.3 s, then the clock reads 2:00. A second pick 3 s after the first: only London's show starts (one show), the clock goes 0:01 then 2:00. No console errors. Docs: README.md, "Website links for testing.md" (hand test), SUMMARY.md. 413 tests pass.

## In progress
- nothing

## Next step
- Nothing left. The owner listens to the whoosh, checks the pause on a phone and checks reduce motion on a real device. Do not merge from here.

## Decisions
- The city changes at once under the overlay. Since step 4 its first show waits on the countdown for the glow and a 2.5 s pause (owner's request); later shows keep the 2-minute timing.
- The wait uses the existing schedule, not a timer of its own: the countdown always matches, and two shows can never start.
- Only the city menu calls `setScene`, so every `setScene` is a pick by hand; no extra flag.
- "Not on share links" means not when the page opens from one. A later pick by hand on that page does teleport.
- Opacity is faded with Web Animations, because the page's reduce-motion CSS rule turns CSS animations off.
- The menu loads all seven clips (about 85 KB together), because we do not know which city will be picked.

## Problems / questions for the user
- The whoosh was checked in code, not by ear.
- Reduce motion was checked by tests only (the browser pane cannot switch it on).
