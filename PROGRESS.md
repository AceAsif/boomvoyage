# Progress - Teleport with voyage mode on
Branch: feature/teleport-with-voyage (made from main at 36d9da6, after PR #16 was merged)
Last updated: 2026-12-06

Task: the teleport also runs for a city picked by hand while voyage mode is on. Voyage mode stays on and goes on from the picked city. The automatic sails do not change.
(Notes of earlier tasks are in git history: see PROGRESS.md at commit 36d9da6.)

## Done
- Step 0 (check): before this change, a pick by hand with voyage mode on kept voyage mode ON, changed the city at once, started its show at once (no transition), and the voyage went on from the picked city. Seen in the browser with `?voyage=1`.
- Step 1: `js/teleport.js`: `shouldTeleport` and `menuClips` no longer look at voyage mode. `js/main.js`: `setScene` teleports whenever the page has started; `voyageTick` counts a playing teleport as "sailing", so no sail can begin during it. A pick during a sail already ends the sail first (`cancelSail`/`finishSail`), and the teleport's voice replaces the sail's voice. Tests updated, 2 new; 415 pass.

## In progress
- nothing

## Next step
- Step 2: browser check (pick during a sail, voyage goes on after the teleport), docs (README, "Website links for testing.md", SUMMARY under 400 words), push, open the pull request. Do not merge.

## Decisions
- A sail cannot really be due during a teleport: the first show is only 4.3 s away, shorter than a sail. The guard in `voyageTick` makes it sure anyway.
- The automatic sail code (`beginSail`, `js/voyage.js`) is not changed.

## Problems / questions for the user
- The whoosh and reduce motion are still not checked on a real device.
