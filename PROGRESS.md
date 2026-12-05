# Progress - Kokoro station voice
Branch: feature/kokoro-voice (made from main at 3bbe033)
Last updated: 2026-12-05

Task: replace the ElevenLabs station voice clips with Kokoro clips (Apache 2.0, free for commercial use), then remove the credit "Station voice made with ElevenLabs" and keep one plain Kokoro line in README.md and SUMMARY.md.
(The notes of earlier tasks are in git history: see PROGRESS.md at commit 3bbe033.)

## Done
- Step 0: checked main. No `tools/make-voice.py`, no Kokoro commit, no `feature/kokoro-voice` branch, no samples. Made eight samples in `..\boomvoyage-voice-samples\samples` (Kokoro 0.9.4 in its own Python setup there); the owner chose `af_heart` (American female).
- Step 1: `tools/make-voice.py` (new): makes the seven clips with Kokoro (default voice `af_heart`), cuts Kokoro's own silence, adds 0.05 s before and 0.15 s after, sets the loudest point to 0.45 (as the old clips) and writes mono MP3 at 64 kbps with ffmpeg, under the same file names. How to install and run it is at the top of the file. The seven clips in `audio/` were replaced: 1.33 to 1.48 s each, 84,212 bytes together (before: 335,476). 401 tests pass.

## In progress
- nothing

## Next step
- Step 2: remove the ElevenLabs credit from the page (`js/voice.js`, `js/main.js`, `css/style.css`), README.md, SUMMARY.md and "Website links for testing.md"; one plain Kokoro line in README.md and SUMMARY.md; replace the test "the credit is shown". Check the menu in the browser. Then push and open the pull request.

## Decisions
- The script needs Kokoro and PyTorch (about 1 GB). They are not in the repo; the script says how to install them. The site itself still has no build step.
- 64 kbps mono is plenty for a short voice and makes the clips four times smaller.

## Problems / questions for the user
- The new clips were checked by numbers, not by ear. Please listen with `?voyage=1`.
