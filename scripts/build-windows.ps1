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

Write-Host "4.5/5 Preparing winCodeSign tool cache (avoids Windows symlink errors)..." -ForegroundColor Cyan
$cacheDir = Join-Path $env:LOCALAPPDATA "electron-builder\Cache\winCodeSign\winCodeSign-2.6.0"
if (-not (Test-Path (Join-Path $cacheDir "rcedit-x64.exe"))) {
  $sevenZip = Get-ChildItem -Path "node_modules\7zip-bin" -Filter "7za.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($sevenZip) {
    New-Item -ItemType Directory -Force -Path $cacheDir | Out-Null
    $tmpArchive = Join-Path $env:TEMP "winCodeSign-2.6.0.7z"
    try {
      Invoke-WebRequest -Uri "https://github.com/electron-userland/electron-builder-binaries/releases/download/winCodeSign-2.6.0/winCodeSign-2.6.0.7z" -OutFile $tmpArchive -UseBasicParsing
      & $sevenZip.FullName x -y -bd $tmpArchive "-o$cacheDir" "-xr!darwin*" | Out-Null
    } catch {
      Write-Warning "winCodeSign cache pre-seed skipped: $_"
    } finally {
      Remove-Item -Path $tmpArchive -Force -ErrorAction SilentlyContinue
    }
  }
}

Write-Host "5/5 Packaging Windows Setup (.exe) & Portable (.exe)..." -ForegroundColor Cyan
$env:CSC_IDENTITY_AUTO_DISCOVERY = "false"
$env:FORCE_CODE_SIGNING = "false"
npx electron-builder --win nsis portable --config electron-builder.yml --publish never

Write-Host ""
Write-Host "DONE! Find your Windows .exe installers inside the release\ folder." -ForegroundColor Green
