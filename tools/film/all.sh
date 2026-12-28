#!/bin/sh
# Films the trailer again from the game: every shot, the cards, the sound and the cut.
# Needs ffmpeg, and Playwright with Chromium. Set PLAYWRIGHT to the folder that has node_modules/playwright.
set -e
cd "$(dirname "$0")"; mkdir -p ../../.work/film
printf '%s\n' war brave bad thimble thread tent ring star wire patch quilt wash lawn end | xargs -P 3 -I{} node film.cjs {} 1 30
node hands.cjs 8.5 lifeline6
node card.cjs; node mix.cjs; node cut.cjs
