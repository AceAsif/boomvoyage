# Progress - Support link
Branch: feature/donate-button (made from main at 38135d9)
Last updated: 2026-12-05

Task: a small, quiet "Support BoomVoyage" link to https://ko-fi.com/boomvoyage at the foot of the city menu, under the station voice credit.
(The notes of earlier tasks are in git history: see PROGRESS.md at commit 38135d9.)

## Done
- Step 1: the link. `js/main.js`: `SUPPORT_URL` and `SUPPORT_LABEL` just above `buildMenu()`, the only place the address and the words are written; the menu gets one more small line under the credit, a link that opens in a new tab with `rel="noopener noreferrer"`. Set `SUPPORT_URL` to `''` to remove it. Also fixed: Enter on a focused link used to start a show; the key handler now treats links like buttons. `css/style.css`: the line uses the credit's quiet style, one divider above both lines, underlined, gold on hover and keyboard focus. `tests/site.test.js`: 1 new test (one address and one label in the code, new tab, rel, the Enter fix, no outside scripts). 401 tests pass.
- Step 2: looked at it in the browser pane. Desktop 1280x800 and phone upright 390x844: the line sits under the credit, small and quiet, the menu does not scroll and ends far above the bottom buttons (256 px on the phone). Phone sideways 844x390: the menu was taller than the screen (ended at 478 px), so the link was out of reach and the menu hung over the buttons. Fixed in `css/style.css`: the menu is at most the screen height minus the bottom row minus 120 px and scrolls inside; now it ends at 261 px, 57 px above the buttons, and the link can be reached. Upright and desktop are unchanged. Link checked: text, address, `target=_blank`, `rel=noopener noreferrer`. No console errors. 401 tests pass.
- Step 3: README.md (4 lines under the station voice credit) and "Website links for testing.md" (one checklist item).

## In progress
- nothing

## Next step
- Push and open the pull request. Then the owner checks it (see the checklist item "Support link"). Do not merge from here.

## Decisions
- The link lives in the city menu, which opens from the top of the screen, so on a phone it is far from the buttons at the bottom and only visible after a tap on the city name.
- No new file for two constants: they sit next to the menu code that uses them.

- The city menu now scrolls on low screens (phones on their side). Before, its last lines were off the screen there.

## Problems / questions for the user
- (still open from earlier tasks) Listen to the station voice on a real phone; check the ElevenLabs terms before the site earns money.
