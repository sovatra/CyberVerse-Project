#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "package.json" || ! -f "electron-builder.yml" ]]; then
  echo "ERROR: Run this script from inside the CyberVerse project folder."
  exit 1
fi

if command -v dnf >/dev/null 2>&1; then
  echo "0/5 Checking Fedora build tools (rpm-build, fuse-libs)..."
  if ! command -v rpmbuild >/dev/null 2>&1; then
    echo "Installing rpm-build & fuse-libs via dnf (sudo required once)..."
    sudo dnf install -y rpm-build fuse fuse-libs
  fi
fi

echo "1/5 Installing project dependencies..."
npm install --no-audit --no-fund --legacy-peer-deps

echo "2/5 Installing desktop builder (electron & electron-builder)..."
npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps

echo "3/5 Building CyberVerse web UI bundle..."
npm run build

echo "4/5 Bundling embedded local backend (100% standalone)..."
npm run build:desktop-server

echo "5/5 Packaging Linux .rpm (Fedora), .AppImage & .deb..."
npx electron-builder --linux rpm AppImage deb --config electron-builder.yml

echo ""
echo "DONE! Output packages inside ./release/:"
ls -lh release/

RPM_FILE=$(find release -maxdepth 1 -name '*.rpm' | head -n 1 || true)
if [[ -n "${RPM_FILE}" ]]; then
  echo ""
  echo "Install natively on Fedora Workstation with:"
  echo "  sudo dnf install -y ./${RPM_FILE}"
fi

APPIMAGE=$(find release -maxdepth 1 -name '*.AppImage' | head -n 1 || true)
if [[ -n "${APPIMAGE}" ]]; then
  chmod +x "${APPIMAGE}"
  echo "Or launch AppImage directly:"
  echo "  ./${APPIMAGE}"
fi
