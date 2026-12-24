#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "package.json" || ! -f "electron-builder.yml" ]]; then
  echo "ERROR: Run this script from inside the CyberVerse project folder."
  exit 1
fi

echo "1/5 Installing project dependencies..."
npm install --no-audit --no-fund --legacy-peer-deps

echo "2/5 Installing desktop builder (electron & electron-builder)..."
npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps

echo "3/5 Building CyberVerse web UI bundle..."
npm run build

echo "4/5 Bundling embedded local backend (100% standalone)..."
npm run build:desktop-server

echo "5/5 Packaging macOS .dmg & .zip (Apple Silicon + Intel)..."
npx electron-builder --mac dmg zip --config electron-builder.yml

echo ""
echo "DONE! Find your macOS .dmg and .zip installers inside the release/ folder."
ls -lh release/
