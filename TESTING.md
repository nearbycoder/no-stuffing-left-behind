# What was tested

Everything here was done by scripts on one Linux machine. **No person has listened to the sound, and no real phone or gamepad was used.** The finger was Chromium's touch emulation and the gamepad was a pretend one that the page reads like any other.

## Whole games with real input

`tests/browser/play.mjs` plays the page from the first screen to the credits. It only touches the game through mouse, touch, key or pad events. Between stitches it runs the clock fast, so a campaign takes about a quarter of an hour. Like a cautious player, it turns on gentler nights after losing three in a row.

| Played with | Got to | Game time | Threads | Wash Days | Nights lost | Errors |
|---|---|---|---|---|---|---|
| Mouse | credits | 108 min | 1719 | 6 | 10 | 0 |
| Finger, 390x844 | credits | 102 min | 1932 | 5 | 15 | 0 |
| Keyboard | credits | 96 min | 2079 | 5 | 10 | 0 |
| Gamepad | credits | 98 min | 1559 | 5 | 11 | 0 |

The rules haven't changed since these runs. The only later edit to the page keeps a few glows in the shaders from going below zero.

## Whole campaigns, simulated

`tests/campaign.test.mjs` plays complete campaigns against the shipped module, at human speed, and fails if any of this stops being true.

| Player | Campaigns | To the ending | First Wash Day | Nights lost |
|---|---|---|---|---|
| Pays attention most of the time | 6 | 116 to 129 min | 12 min | 9% |
| Buys only what the card suggests | 2 | 113 to 121 min | 12 min | 13% |
| Slow, distracted, buys at random | 2 | 218 to 220 min | 12 min | 21% |
| Lifeline | 2 | 203 to 208 min | 12 min | 13% |
| Overstuffed | 2 | 100 to 118 min | 12 min | 4% |
| Tripwire | 2 | 139 to 143 min | 14 to 15 min | 7% |
| Patchwork | 2 | 145 to 164 min | 12 min | 17% |

The player who pays attention most of the time takes 120 minutes on average. Two finished builds share 43% of their patches on average and 51% at most. The longest a player goes without a new rule is 20 minutes.

`tests/upgrades.test.mjs` plays the same night with and without each of the 146 upgrades and checks that something changes. `tests/saves.test.mjs` feeds the game six thousand damaged saves: each is refused or still playable.

## The page

`tests/browser/page.mjs` was run in Chromium, Firefox and WebKit. It covers:

- the first load (6.1 MB before the first click) and one click to play
- saves: reloading, copying out and loading back in, a damaged save, and storage switched off
- time away: paid once, and capped at 12 hours
- the ending, credits, nightmares and draft, and leaving the ending by key and pad
- every toy can be picked with a finger in the busiest wave on the lawn, and the last wings can be sewn with everyone crowded round them, on a phone screen (Chromium only)
- a gamepad unplugged halfway through
- arrow keys reach every control on every tab
- every tab fits and can be closed on five phone sizes, upright and sideways
- reduced motion from the first visit
- axe finds nothing on the front page or in the game, text is 12 px or more, and buttons are 44 px or more

The WebKit used here has no graphics card or media plugins, so it drew a very small picture and the trailer was left out. **Trailer playback and speed in Safari are untested.**

## Pictures on different drivers

The same frames of the attic, the lawn and Wash Day were drawn at the highest quality in Chromium on Vulkan, in Chromium on OpenGL and in Firefox, and the raw light values were read back. There were no NaNs, infinities or negative values, and Vulkan and OpenGL differed by less than 0.1% on average. The checks were repeated in an 800x450 window, at normal and double pixel density. WebKit drew them in software at 640x360, also with no broken values.

`tests/shaders.test.mjs` reads every shader and refuses maths that GLSL leaves undefined, such as a power of a negative number, along with samplers left at low precision.

## Speed

Measured on the lawn with 16 pests about, on an AMD Radeon 8060S laptop chip.

| Quality | Size | Middle frame | Slowest 5% start at |
|---|---|---|---|
| High | 1920x1080 | 17 to 23 ms | 52 to 95 ms |
| Medium | 1440x810 | 17 to 20 ms | 20 to 84 ms |
| Low | 1280x720 | 17 ms | 21 to 23 ms |
| Medium | 390x844 at 3x | 16 to 23 ms | 21 to 187 ms |
| Low | 390x844 at 3x | 17 ms | 19 to 22 ms |

These are ranges over three rounds. The machine was running several other heavy jobs each time, so the slow frames are partly theirs. A quiet machine hasn't been measured.


The game picks a quality level for itself and turns it down if frames get slow. Speed on a real phone hasn't been measured.

## Sound

Every clip was checked for length, silence, clipping and loudness, and music loops were checked at the join. The trailer measures -16 LUFS. A speech recogniser heard 221 of the 236 voice clips as written. The other 15 are noises ("Bup!", "Ba-dum, tish!") or near misses such as "applaud" and "uphold".

28 lines have no recording. They're listed in the [README](README.md#not-everything-is-voiced).
