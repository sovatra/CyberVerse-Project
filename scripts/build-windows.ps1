$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json") -or -not (Test-Path "electron-builder.yml")) {
  Write-Host "ERROR: Run this script from inside the CyberVerse project folder." -ForegroundColor Red
  exit 1
}

Write-Host "1/5 Installing project dependencies..." -ForegroundColor Cyan
npm install --no-audit --no-fund --legacy-peer-deps

Write-Host "2/5 Installing desktop builder (electron & electron-builder)..." -ForegroundColor Cyan
npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps

Write-Host "3/5 Building CyberVerse web UI bundle..." -ForegroundColor Cyan
npm run build

Write-Host "4/5 Bundling embedded local backend (100% standalone)..." -ForegroundColor Cyan
npm run build:desktop-server

Write-Host "5/5 Packaging Windows Setup (.exe) & Portable (.exe)..." -ForegroundColor Cyan
npx electron-builder --win nsis portable --config electron-builder.yml

Write-Host ""
Write-Host "DONE! Find your Windows .exe installers inside the release\ folder." -ForegroundColor Green
