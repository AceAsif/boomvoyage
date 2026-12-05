# Progress - Support link
Branch: feature/donate-button (made from main at 38135d9)
Last updated: 2026-12-05

Task: a small, quiet "Support BoomVoyage" link to https://ko-fi.com/boomvoyage at the foot of the city menu, under the station voice credit.
(The notes of earlier tasks are in git history: see PROGRESS.md at commit 38135d9.)

## Done
- Step 1: the link. `js/main.js`: `SUPPORT_URL` and `SUPPORT_LABEL` just above `buildMenu()`, the only place the address and the words are written; the menu gets one more small line under the credit, a link that opens in a new tab with `rel="noopener noreferrer"`. Set `SUPPORT_URL` to `''` to remove it. Also fixed: Enter on a focused link used to start a show; the key handler now treats links like buttons. `css/style.css`: the line uses the credit's quiet style, one divider above both lines, underlined, gold on hover and keyboard focus. `tests/site.test.js`: 1 new test (one address and one label in the code, new tab, rel, the Enter fix, no outside scripts). 401 tests pass.

## In progress
- nothing

## Next step
- Step 2: look at it in the browser at desktop and phone size (menu open, link opens a new tab, nothing covers the show or sits near the bottom buttons).
- Step 3: one line in README.md, one check in "Website links for testing.md".
- Step 4: push, open the pull request with gh (no trailers), do not merge.

## Decisions
- The link lives in the city menu, which opens from the top of the screen, so on a phone it is far from the buttons at the bottom and only visible after a tap on the city name.
- No new file for two constants: they sit next to the menu code that uses them.

## Problems / questions for the user
- (still open from earlier tasks) Listen to the station voice on a real phone; check the ElevenLabs terms before the site earns money.
