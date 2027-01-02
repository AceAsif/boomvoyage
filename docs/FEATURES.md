# Features: BoomVoyage

Updated 2 Jan 2027. One list of what is built, what is waiting for review, and what is left.
Sources: merged and open pull requests on GitHub (since 1 Dec 2026), the January 2027 feature plan,
the build tracker and the audits. Plan item numbers refer to the January 2027 feature plan.

## Built and merged (6 since 1 Dec 2026)

| PR | Feature | Plan item | Merged |
|---|---|---|---|
| #14 | Add a quiet support link to the city menu | - | 2026-12-05 |
| #15 | Replace the station voice with Kokoro and remove the ElevenLabs credit | - | 2026-12-05 |
| #16 | Add a teleport transition for cities picked by hand | - | 2026-12-05 |
| #17 | Teleport for picks by hand also in voyage mode | - | 2026-12-06 |
| #18 | Audit fixes: voice switch, held Space, same-city sail, grand midnight links, early Copy link | - | 2026-12-25 |
| #19 | Show all keys when ? is pressed | 14 | 2027-01-01 |

## Built, PR open (1)

Built and tested, waiting for review. Nothing here is merged.

| PR | Feature | Plan item | Opened |
|---|---|---|---|
| #45 | Replay the last finale in slow motion (R key) | 28 | 2027-01-02 |

## Remaining planned (48)

| Item | Feature | What it does | Size | Risk or note |
|---|---|---|---|---|
| 1 | Dhaka scene | Hatirjheel lake and skyline (a place close to you) | M | - |
| 2 | Singapore scene | Marina Bay | M | - |
| 3 | Rio scene | Copacabana and Sugarloaf | M | - |
| 4 | Festival calendar | Special shows on set dates: Lunar New Year, Diwali, 4 July, Bonfire Night, Eid | M | Eid dates must come from a table you approve (no guessing) |
| 5 | Drone show act | Light drones form shapes (heart, city name) between shells | M | - |
| 6 | Clip recording | Records a 10-second video of the show (canvas recording, no permission) | M | File size on phones |
| 7 | Shared clock sync | Two screens with the same link play the same show at the same time (seed from the clock, no server) | S | - |
| 8 | Message overlay | `?msg=Happy Eid` shows a line of text in the sky | S | Abuse risk in shared links: limit the length and the characters |
| 9 | Dawn and dusk skies | Sky colours follow the city's real local time | S | - |
| 10 | Moon phase | The real moon phase drawn for tonight (calculated offline) | S | - |
| 11 | Clock overlay | Ambient mode can show a large clock (a screensaver for TV) | S | - |
| 12 | Auto quality | Lowers particle counts on slow phones from the frame-rate meter | S | - |
| 13 | Sound captions | Optional captions for sounds ("crackle", "boom") for deaf users | S | - |
| 15 | Show builder | Pick acts and colours yourself, then share the link | M | - |
| 16 | Offline check | Make sure the installed app works fully offline (service worker) | S | - |
| 17 | Generative music bed | A soft music loop made in code (no audio files) | M | Taste. Can be switched off |
| 18 | Postcard frame styles | 3 frame styles for postcards (polaroid, stamp, plain) | S | - |
| 19 | City facts | One short fact about the place during the quiet minute | S | Facts must be checked by hand |
| 20 | Hourly chime mode | A tiny show on the hour (for a wall screen) | S | - |
| 21 | Family show | Sydney's 9pm family show on New Year's Eve | S | - |
| 22 | Kuala Lumpur scene | Petronas Towers | M | - |
| 23 | Cape Town scene | Table Mountain | M | - |
| 24 | Istanbul scene | The Bosphorus | M | - |
| 25 | Weather | Light rain or fog on some nights | S | - |
| 26 | Crowd cheer | Cheers at the finale | S | - |
| 27 | Countdown to a date | `?countdown=2027-06-01` with preset labels only | S | No free text (abuse) |
| 29 | Shell guide | A page naming each firework type, with a demo | S | - |
| 30 | My stats | Shows watched per city (this browser) | S | - |
| 31 | Follow the sun | Voyage in real midnight order | S | - |
| 32 | Gamepad | Fire shells with a controller | S | - |
| 33 | TV layout | Bigger controls for TVs | S | - |
| 34 | Sound packs | Other sound styles (made in code) | S | - |
| 35 | Show length | `?length=short` | S | - |
| 36 | Colour-blind palette | Colours that are easy for colour-blind people | S | - |
| 37 | Real stars | The real night sky for each city (calculated) | M | - |
| 38 | Landmark light show | Light projections on landmarks between shows | M | - |
| 39 | Sleep timer | Ambient mode stops after a set time | S | - |
| 40 | Battery saver | Caps at 30 frames a second | S | - |
| 41 | Install button | An "Install app" button | S | - |
| 42 | Embed code | An iframe snippet for other sites | S | - |
| 43 | Bengali UI | Menus in Bengali | M | Needs a human check |
| 44 | Speed test | Frame-time checks in a headless browser | M | - |
| 45 | Daily show | The same show for everyone today | S | - |
| 46 | Real events list | A static list of big fireworks nights | S | Manual list |
| 47 | Lantern festival | A lantern scene variant | M | - |
| 48 | Ramadan lanterns | Lanterns instead of fireworks, on dates you set | S | Dates by hand |
| 49 | QR code | A QR code opens the same show on a phone (made locally) | S | - |
| 50 | About the cities | A short page per city | S | Facts checked by hand |

## Nice to have

- Before the family show, the "is near" message still says "Midnight in Sydney Harbour is near".
- Stop the finale replay when a voyage sail arrives in a new city.

## Improvements needed (bugs, audit findings, tech debt)

- `tests/teleport.test.js` fails on a Windows CRLF checkout of `js/main.js` (it looks for "
}
"); make it line-ending proof.

---
Keep this file up to date: each feature PR also updates its line here.
