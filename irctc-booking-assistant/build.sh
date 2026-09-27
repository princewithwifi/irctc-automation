#!/usr/bin/env bash
# Build IRCTC Fast Booker packages for Firefox and Chrome
set -e
cd "$(dirname "$0")"

echo "Building IRCTC Fast Booker packages..."

# Chrome/Edge uses manifest.json (service_worker)
rm -rf dist/chrome
mkdir -p dist/chrome
cp -r popup content background shared assets icons dist/chrome/
cp manifest.json dist/chrome/
cp shared/*.json dist/chrome/shared/ 2>/dev/null || true

# Firefox uses manifest.firefox.json (event page background)
rm -rf dist/firefox
mkdir -p dist/firefox
cp -r popup content background shared assets icons dist/firefox/
cp manifest.firefox.json dist/firefox/manifest.json
cp shared/*.json dist/firefox/shared/ 2>/dev/null || true

echo "Done. Packages in dist/"
echo "  Chrome/Edge: dist/chrome/"
echo "  Firefox:     dist/firefox/"
