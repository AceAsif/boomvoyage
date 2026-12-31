# Progress - ? key help (feature plan Jan 2027, BoomVoyage 14)
Branch: feature/key-help (made from main)
Last updated: 2027-01-01

## Done
- js/main.js: the ? key shows all keys in the toast for 6 seconds (toast() takes an optional time).
- README keys line mentions ?. tests/keys.test.js: ? is wired, and the help names every letter key
  in the handler plus Space and Esc. 423 tests pass.

## Next step
- Check in a browser: press ? on desktop. Then review and merge the PR.

# Progress - Audit fixes (voice switch, held key, sail, midnight link, copy link)
Branch: fix/audit-voice-repeat-sail-midnight (made from main)
Last updated: 2026-12-25

(Notes of earlier tasks are in git history.)

## Done
- Step 1: the station voice switch is always shown (it speaks for picks by hand too); the phone grid always has the 5-column second row; debug text no longer says "only heard in voyage mode".
- Step 2: a held key (Space) acts once: `if (e.repeat) return;` in the keydown handler.
- Step 3: picking a city (also the current one) during a sail cancels it and marks the quiet stretch as sailed (`sailedFor = schedule.nextAt`), so no new sail sets off at once. Test added.
- Step 4: a midnight show's Copy link carries `grand=1`; opening it builds the first show grand, like the sender saw.
- Step 5: Copy link before the first show copies a plain `?scene=` link instead of doing nothing.
- Tests: 420 pass.

## Next step
- Check in a browser (desktop and phone width), then review and merge the PR.

## Decisions
- The `voyage-on` body class had no other use, so it was removed.
- Not checked in a real browser here (no Playwright on this machine).
