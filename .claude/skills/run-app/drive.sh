#!/bin/sh
# Runs drive.mjs in the Playwright image against the serve.sh container.
# Screenshots land in ~/.cache/atow-drive (colima only shares $HOME).
export PATH=/opt/homebrew/bin:$PATH
here="$(cd "$(dirname "$0")" && pwd)"
out="$HOME/.cache/atow-drive"
mkdir -p "$out"
cp "$here/drive.mjs" "$out/drive.mjs"
cd "$out" || exit 1
docker run --rm --network container:atow-serve -v "$out":/d -v "$out":/out -w /d \
  mcr.microsoft.com/playwright:v1.49.0-noble sh -c \
  "[ -d node_modules/playwright ] || npm i -s playwright@1.49.0 >/dev/null 2>&1; node drive.mjs"
echo "Screenshots: $out"
