#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "package.json" || ! -f "electron-builder.yml" ]]; then
  echo "ERROR: Run this script from inside the extracted CyberVerse project folder."
  exit 1
fi

echo "1/4 Installing project dependencies..."
npm install

echo "2/4 Installing desktop builder (electron & electron-builder)..."
npm install -D electron electron-builder --no-save

echo "3/4 Building CyberVerse web bundle for desktop..."
ELECTRON_BUILD=true npm run build

echo "4/4 Packaging macOS .dmg & .zip..."
npx electron-builder --mac dmg zip --config electron-builder.yml

echo ""
echo "DONE! Find your macOS installer inside the release/ folder."
