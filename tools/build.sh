#!/usr/bin/env bash
# Builds docs/play/game.wasm from sim/. `tools/build.sh check` also runs the
# tests, checker and linter. The compiler cache has to live outside the checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
BLOOD="${BLOOD:-$HOME/.blood/toolchains/v0.0.24/blood}"
[[ -x "$BLOOD" ]] || BLOOD=$(command -v blood)
"$BLOOD" --version | grep -qF "blood 0.0.24 " || { echo "Blood 0.0.24 is needed" >&2; exit 1; }
if [[ -z "${STUFFING_CACHE:-}" ]]; then
  STUFFING_CACHE=$(mktemp -d "${TMPDIR:-/tmp}/stuffing.XXXXXXXX")
  trap 'rm -rf -- "$STUFFING_CACHE"' EXIT
fi
mkdir -p "$STUFFING_CACHE/tmp"
export XDG_CACHE_HOME="$STUFFING_CACHE/xdg" BLOOD_DB="$STUFFING_CACHE/db" TMPDIR="$STUFFING_CACHE/tmp"
if [[ "${1:-}" == check ]]; then "$BLOOD" test; "$BLOOD" check; "$BLOOD" lint; fi
"$BLOOD" build sim --emit cdylib --target wasm32-unknown-unknown --release -o "$STUFFING_CACHE/game.wasm"
node tools/bindings.mjs "$STUFFING_CACHE/game.wasm"
install -m 644 "$STUFFING_CACHE/game.wasm" docs/play/game.wasm
