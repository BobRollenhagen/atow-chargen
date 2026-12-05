#!/bin/sh
# Runs drive.ts in the Playwright image against the serve.sh container. Node strips the
# types and runs it directly; with "check" as the first argument, tsc type-checks it first.
# Screenshots land in ~/.cache/atow-drive (colima only shares $HOME).
export PATH=/opt/homebrew/bin:$PATH
here="$(cd "$(dirname "$0")" && pwd)"
out="$HOME/.cache/atow-drive"
mkdir -p "$out"
cp "$here/drive.ts" "$out/drive.ts"
# Top-level await needs an ES module.
echo '{ "type": "module" }' > "$out/package.json"
check=""
[ "$1" = "check" ] && check="npx tsc --noEmit --strict --target es2022 --module nodenext --lib es2022,dom,dom.iterable --types node drive.ts &&"
cd "$out" || exit 1
docker run --rm --network container:atow-serve -v "$out":/d -v "$out":/out -w /d \
  mcr.microsoft.com/playwright:v1.49.0-noble sh -c \
  "[ -d node_modules/playwright ] && [ -d node_modules/typescript ] || npm i -s playwright@1.49.0 typescript@5.9 @types/node@22 >/dev/null 2>&1; $check node --experimental-strip-types --no-warnings drive.ts"
echo "Screenshots: $out"
