$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json") -or -not (Test-Path "electron-builder.yml")) {
  Write-Host "ERROR: Run this script from inside the extracted CyberVerse project folder." -ForegroundColor Red
  exit 1
}

Write-Host "1/4 Installing project dependencies..." -ForegroundColor Cyan
npm install

Write-Host "2/4 Installing desktop builder (electron & electron-builder)..." -ForegroundColor Cyan
npm install -D electron electron-builder --no-save

Write-Host "3/4 Building CyberVerse web bundle for desktop..." -ForegroundColor Cyan
$env:ELECTRON_BUILD = "true"
npm run build

Write-Host "4/4 Packaging Windows .exe setup installer..." -ForegroundColor Cyan
npx electron-builder --win nsis --config electron-builder.yml

Write-Host ""
Write-Host "DONE! Find your Windows installer inside the release\ folder." -ForegroundColor Green
