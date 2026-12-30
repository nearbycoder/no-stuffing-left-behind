# No Stuffing Left Behind

They do the fighting. You do the sewing.

[![Three stuffed toys in a lamplit attic, under the title](docs/media/cover.jpg)](https://nearbycoder.github.io/no-stuffing-left-behind/play/)

**[Play it](https://nearbycoder.github.io/no-stuffing-left-behind/play/)** · [Front page and trailer](https://nearbycoder.github.io/no-stuffing-left-behind/) · [Buy me a coffee](https://buymeacoffee.com/nearbycoder)

An idle game about mending. A plush army defends the attic every night, badly, and you have the needle: draw one glowing thread from toy to toy and pull it tight. A campaign takes about two hours, more if you wander, and it carries on earning while you're away.

It's free, it runs in a browser with WebGL2, and it saves on your own machine. There are no adverts, accounts, cookies or player tracking. The website counts visitors, page views and play clicks anonymously.

| | Draw a thread | Drop it | Next patch | Workbox | Quilt everyone |
|---|---|---|---|---|---|
| Finger | Drag from toy to toy, then let go | Not needed: letting go pulls it tight | Tap the card | Tap Workbox | Tap the button |
| Mouse | The same | Right click | Click the card | Click Workbox | Click the button |
| Keyboard | Arrows to hop, hold <kbd>Space</kbd>, hop, let go | <kbd>Esc</kbd> | <kbd>B</kbd> | <kbd>E</kbd> | <kbd>Q</kbd> |
| Gamepad | Stick to hop, hold <kbd>A</kbd>, hop, let go | <kbd>B</kbd> | <kbd>Y</kbd> | Select | <kbd>X</kbd> |

## How it's made

The rules are written in [Blood](https://github.com/anomalyco/blood) and run as a small WebAssembly module with no imports. The page draws what the module says and passes on what you do. It never decides anything about the game itself.

```
sim/            the rules: one struct called World, stepped 60 times a second
  nights.blood    waves, winning, losing       thread.blood  drawing, mending, shapes
  combat.blood    who hits whom                foes.blood    what each pest does
  patches.blood   every upgrade                wash.blood    Wash Day and embroidery
  save.blood      checks a save, byte by byte  tune.blood    the handful of numbers behind the difficulty
docs/           the site, exactly as published
  play/js/        renderer, sounds, buttons and input, with no libraries
tools/          build.sh, the toy maker (models/), textures, the trailer (film/)
tests/          rules, whole campaigns, saves, and the page in real browsers
```

The toys are made of code too: `tools/models/` builds every body, ear and seam, and the cloth is drawn into textures when the page loads.

## Build and test

You need Blood 0.0.24 and Node 22 or later. `docs/` already holds a build, so to look around you can just serve that folder.

```sh
tools/build.sh check           # rules tests, checker, linter, then docs/play/game.wasm
node --test tests/*.test.mjs    # whole campaigns by simulated players, saves, every upgrade
npx http-server docs           # or any other static server

# The page itself, in chromium, firefox or webkit. Point PLAYWRIGHT at a folder with playwright and axe-core in it.
PLAYWRIGHT=~/pw node tests/browser/page.mjs chromium
# A whole campaign with real input events: mouse, touch, keys or pad. About 15 minutes.
PLAYWRIGHT=~/pw node tests/browser/play.mjs keys chromium 45
```

What was tested, and what wasn't, is in [TESTING.md](TESTING.md).

`tools/film/all.sh` films the trailer again from the game.

## Who made what

Designed and published by nearbycoder. **Claude** (Anthropic) wrote the code, the rules, the models, the textures and the words, and tested it.

| | Made with |
|---|---|
| Code, 3D models, textures, icons, writing | Claude, in code. No image or model generator was used for anything in the game |
| Music and sound effects | OpenAI Sound |
| Voices | OpenAI Sound, except the General, Gerald and Flutterby, which are ElevenLabs. All are invented voices. None copies a real person |
| Concept art | OpenAI ImageGen, for looking at while building. It isn't in the game or in this repository |
| Trailer | Filmed from the game itself, with the same music, sounds and narrator |
| Lettering | [Averia Serif Libre](docs/fonts/OFL.txt) by Dan Sayers, SIL Open Font License |

### Not everything is voiced

28 lines were never recorded, so this is not a fully voiced game. Corduroy's are plucked on a rubber band and Nell's are played on a muted horn, and all of them have captions. The game's own list is under `unvoiced` in [audio.json](docs/play/audio/audio.json).

<details><summary>The 28 lines</summary>

| Line | Who | Words | Played as |
|---|---|---|---|
| `beat-1-1` | Corporal Corduroy | It's got teeth. Thimble. It's got teeth. | rubber band |
| `beat-3-0` | Corporal Corduroy | Why do they want the pillow fort? | rubber band |
| `beat-5-1` | Corporal Corduroy | We never had curtains. | rubber band |
| `beat-6-0` | Corporal Corduroy | The roof is crying. | rubber band |
| `beat-8-0` | Nell | She was seven when she carried us up here. "Only for a bit," she said. | muted horn |
| `beat-8-1` | Corporal Corduroy | How long is a bit? | rubber band |
| `beat-8-2` | Nell | I've been counting. I'd rather not say. | muted horn |
| `beat-9-0` | Corporal Corduroy | Sir, there's writing on our box. It starts with a D. | rubber band |
| `beat-11-0` | Corporal Corduroy | That's a big puddle. | rubber band |
| `beat-17-0` | Corporal Corduroy | It's undoing the thread! | rubber band |
| `beat-19-0` | Nell | There are footprints in the dust. Big ones. | muted horn |
| `beat-19-2` | Nell | They stopped by the box. | muted horn |
| `beat-21-0` | Corporal Corduroy | Why is the hoover so angry? | rubber band |
| `beat-23-1` | Corporal Corduroy | You're shaking, sir. | rubber band |
| `beat-26-0` | Corporal Corduroy | I can read the box now, sir. The dust's gone. | rubber band |
| `beat-26-1` | Corporal Corduroy | It doesn't say Defend. | rubber band |
| `beat-27-1` | Corporal Corduroy | What does it mean? | rubber band |
| `beat-28-0` | Nell | There was another one of us. She took him out on the lawn, and it rained. | muted horn |
| `beat-28-2` | Nell | Wings. | muted horn |
| `beat-44-0` | Corporal Corduroy | It's stopped. I can hear the house. | rubber band |
| `beat-44-1` | Nell | It didn't use to be this quiet. | muted horn |
| `beat-46-0` | Corporal Corduroy | What if the next one doesn't want us? | rubber band |
| `beat-62-0` | Nell | Flutterby? | muted horn |
| `beat-63-1` | Corporal Corduroy | Take mine. It's only a seam. | rubber band |
| `pair-4-1` | Nell | All of them. | muted horn |
| `pair-9-1` | Nell | Often. I just do it slowly. | muted horn |
| `pair-12-0` | Nell | I should have said something. Back then. | muted horn |
| `bark-nell-0-0` | Nell | I'll remember that. | muted horn |

</details>

## Licence

Code is [MIT](LICENSE). The pictures, sound, words and trailer are [CC BY 4.0](LICENSE-MEDIA.md), as far as rights allow. The font keeps its own licence.
