# Progress - Teleport transition
Branch: feature/teleport-transition (made from main at 9fd59fe)
Last updated: 2026-12-05

Task: a short, playful change of city (teal/purple glow, small UFO, funny caption, synthesised whoosh, then the "Next stop, <city>" clip) when a city is picked by hand from the city menu while voyage mode is off. Voyage mode does not change.
(Notes of earlier tasks are in git history: see PROGRESS.md at commit 9fd59fe.)

## Done
- Step 1: `js/teleport.js` (new): caption list (one place), `shouldTeleport`, `teleportClip`, `menuClips`, the Web Audio `whoosh` (through `sound.voice()`, so master volume, mute and limiter) and `createTeleport` (overlay, repeat pick restarts, reduce motion = plain 1.2 s fade with no UFO). `js/main.js`: the overlay plays at the end of `setScene` (the city has already changed, so shows and countdown are not moved); `openMenu` loads the seven clips. `index.html`: the overlay with a small SVG saucer. `css/style.css`: teal/purple styles. `tests/teleport.test.js` (new, 9 tests). 410 tests pass.

## In progress
- nothing

## Next step
- Step 2: check in the browser (desktop and phone size, reduce motion), then README.md, SUMMARY.md (under 400 words) and "Website links for testing.md".
- Step 3: push and open the pull request (no trailers). Do not merge.

## Decisions
- The city changes at once under the overlay (as before); the overlay only covers it for 1.8 s. So no show or countdown is delayed.
- Only the city menu calls `setScene`, so every `setScene` is a pick by hand; no extra flag.
- "Not on share links" means not when the page opens from one. A later pick by hand on that page does teleport.
- Opacity is faded with Web Animations, because the page's reduce-motion CSS rule turns CSS animations off.
- The menu loads all seven clips (about 85 KB together), because we do not know which city will be picked.

## Problems / questions for the user
- The whoosh was checked in code, not by ear.
