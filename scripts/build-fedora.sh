#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "package.json" || ! -f "electron-builder.yml" ]]; then
  echo "ERROR: Run this script from inside the extracted CyberVerse project folder."
  echo "Example: cd ~/Downloads/cyberverse && bash scripts/build-fedora.sh"
  exit 1
fi

echo "1/4 Installing project dependencies..."
npm install

echo "2/4 Installing desktop builder (electron & electron-builder)..."
npm install -D electron electron-builder --no-save

echo "3/4 Building CyberVerse web bundle for desktop..."
ELECTRON_BUILD=true npm run build

echo "4/4 Packaging Linux AppImage..."
npx electron-builder --linux AppImage --config electron-builder.yml

APPIMAGE=$(find release -maxdepth 1 -name '*.AppImage' | head -n 1)
if [[ -n "${APPIMAGE}" ]]; then
  chmod +x "${APPIMAGE}"
  echo ""
  echo "DONE! Run your app with:"
  echo "  ./${APPIMAGE}"
  echo "If Fedora reports missing libfuse.so.2, run:"
  echo "  sudo dnf install -y fuse fuse-libs"
  echo "Or extract & run without FUSE:"
  echo "  ./${APPIMAGE} --appimage-extract-and-run"
fi
