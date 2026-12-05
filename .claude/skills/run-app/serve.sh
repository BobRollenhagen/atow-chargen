#!/bin/sh
# Serves the app on http://localhost:4200 from a node:22 container.
# The container gets a snapshot of the working tree, so restart it to pick up edits.
# Stop with: docker rm -f atow-serve
export PATH=/opt/homebrew/bin:$PATH
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" || exit 1
docker rm -f atow-serve >/dev/null 2>&1
exec docker run --rm --name atow-serve -p 4200:4200 -v "$PWD":/src:ro -v atow-npm-cache:/root/.npm node:22 sh -c "
  mkdir /work && cd /src && tar --exclude=node_modules --exclude=.git --exclude=docs -cf - . | (cd /work && tar xf -) &&
  cd /work && npm exec --yes --package=npm@11.21.3 -- npm ci --no-audit --no-fund >/dev/null 2>&1 &&
  npx ng serve --host 0.0.0.0 --port 4200 --no-hmr 2>&1"
