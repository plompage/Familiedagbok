#!/bin/sh
# Bygger appen og legger den ferdige versjonen i roten av repoet (GitHub Pages).
# Rører ikke app/, gammel/ eller andre mapper.
set -e
cd "$(dirname "$0")"
npx vite build
ROOT=..
rm -rf "$ROOT/assets"
cp -R dist/assets "$ROOT/assets"
cp dist/index.html dist/sw.js dist/manifest.webmanifest "$ROOT/"
cp -R dist/icons/. "$ROOT/icons/"
echo "Ferdig: ny versjon ligger i roten av repoet."
