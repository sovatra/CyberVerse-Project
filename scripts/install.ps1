# CyberVerse Direct GitHub Installer for Windows 10/11 (PowerShell)
# Usage:
#   irm https://raw.githubusercontent.com/<owner>/<repo>/main/scripts/install.ps1 | iex
# Or with explicit parameters:
#   & ([scriptblock]::Create((irm https://raw.githubusercontent.com/<owner>/<repo>/main/scripts/install.ps1))) -Repo '<owner>/<repo>' -Branch 'main'
# Uninstall:
#   powershell -ExecutionPolicy Bypass -File "$env:LOCALAPPDATA\CyberVerse\repo\scripts\install.ps1" -Uninstall

param(
  [string]$Repo = $env:CYBERVERSE_REPO,
  [string]$Branch = $(if ($env:CYBERVERSE_BRANCH) { $env:CYBERVERSE_BRANCH } else { 'main' }),
  [int]$Port = 3000,
  [switch]$Uninstall
)

$ErrorActionPreference = 'Stop'

$InstallRoot = Join-Path $env:LOCALAPPDATA 'CyberVerse'
$RepoDir = Join-Path $InstallRoot 'repo'
$LauncherCmd = Join-Path $InstallRoot 'launch-cyberverse.cmd'
$LauncherVbs = Join-Path $InstallRoot 'launch-cyberverse.vbs'
$IconPath = Join-Path $InstallRoot 'cyberverse.ico'
$DesktopShortcut = Join-Path $env:USERPROFILE 'Desktop\CyberVerse.lnk'
$StartMenuShortcut = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\CyberVerse.lnk'

function Confirm-Permission {
  param([string]$Message)
  $Response = Read-Host "$Message [y/N]"
  return ($Response -match '^(y|yes)$')
}

function Test-SafeSlug {
  param([string]$Value)
  return ($Value -match '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$')
}

function Test-SafeBranch {
  param([string]$Value)
  return ($Value -match '^[A-Za-z0-9_./-]+$' -and $Value -notmatch '\.\.')
}

if ($Uninstall) {
  Write-Host 'CyberVerse Uninstall' -ForegroundColor Yellow
  Write-Host "This will remove:`n  - $InstallRoot`n  - $DesktopShortcut`n  - $StartMenuShortcut"
  if (-not (Confirm-Permission 'Allow CyberVerse uninstaller to remove these user files?')) {
    Write-Host 'Cancelled. No files were changed.'
    exit 0
  }
  Remove-Item -Force -ErrorAction SilentlyContinue $DesktopShortcut, $StartMenuShortcut
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $InstallRoot
  Write-Host 'CyberVerse uninstalled cleanly.' -ForegroundColor Green
  exit 0
}

if (-not $Repo) {
  $Repo = Read-Host 'Enter your GitHub repository (owner/repo)'
}

$Repo = ($Repo.Trim() -replace '^https://github\.com/', '' -replace '/+$', '' -replace '\.git$', '' -replace '/+$', '')

if (-not (Test-SafeSlug $Repo)) {
  Write-Error "Invalid GitHub repository '$Repo'. Expected format: owner/repo"
  exit 1
}

if (-not (Test-SafeBranch $Branch)) {
  Write-Error "Invalid branch name '$Branch'."
  exit 1
}

$RepoUrl = "https://github.com/$Repo.git"

Write-Host '================================================================' -ForegroundColor Cyan
Write-Host ' CyberVerse Direct GitHub Installer (Windows)' -ForegroundColor Cyan
Write-Host '================================================================' -ForegroundColor Cyan
Write-Host " Source    : $RepoUrl (branch: $Branch)"
Write-Host " Directory : $InstallRoot (user-scoped, no Admin required)"
Write-Host " Shortcuts : Desktop & Start Menu"
Write-Host " Network   : Binds strictly to http://127.0.0.1:$Port"
Write-Host ' Firewall  : Read-only status check only (zero rule changes)'
Write-Host '================================================================' -ForegroundColor Cyan

if (-not (Confirm-Permission 'Grant permission to install CyberVerse from GitHub on this device?')) {
  Write-Host 'Permission declined. Installation cancelled with zero changes made.' -ForegroundColor Yellow
  exit 0
}

# Verify prerequisites (git, node, npm)
$Missing = @()
foreach ($Tool in @('git', 'node', 'npm')) {
  if (-not (Get-Command $Tool -ErrorAction SilentlyContinue)) {
    $Missing += $Tool
  }
}

if ($Missing.Count -gt 0) {
  Write-Host ''
  Write-Host "Missing prerequisite(s): $($Missing -join ', ')" -ForegroundColor Red
  Write-Host 'Install them quickly via winget:' -ForegroundColor Yellow
  if ($Missing -contains 'git') { Write-Host '  winget install --id Git.Git -e' }
  if ($Missing -contains 'node' -or $Missing -contains 'npm') { Write-Host '  winget install --id OpenJS.NodeJS.LTS -e' }
  exit 1
}

# Read-only Windows Firewall check
Write-Host ''
Write-Host 'Read-only Windows Firewall check (no rules modified):' -ForegroundColor Cyan
try {
  $Profiles = Get-NetFirewallProfile -ErrorAction Stop | ForEach-Object { "$($_.Name)=$($_.Enabled)" }
  Write-Host "  $($Profiles -join ', ')"
} catch {
  Write-Host '  Firewall status skipped (not permitted or unavailable).'
}

New-Item -ItemType Directory -Force -Path $InstallRoot | Out-Null

if (Test-Path (Join-Path $RepoDir '.git')) {
  Write-Host ''
  Write-Host "[1/4] Updating existing repository from $RepoUrl..." -ForegroundColor Cyan
  git -C $RepoDir fetch --depth 1 origin $Branch
  git -C $RepoDir checkout -B $Branch FETCH_HEAD
} else {
  Write-Host ''
  Write-Host "[1/4] Cloning $RepoUrl ($Branch)..." -ForegroundColor Cyan
  if (Test-Path $RepoDir) { Remove-Item -Recurse -Force $RepoDir }
  git clone --depth 1 --branch $Branch $RepoUrl $RepoDir
}

Write-Host '[2/4] Installing dependencies...' -ForegroundColor Cyan
Push-Location $RepoDir
try {
  npm install --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) {
    Write-Host '  Peer dependency mismatch detected; retrying with --legacy-peer-deps...' -ForegroundColor Yellow
    npm install --no-audit --no-fund --legacy-peer-deps
    if ($LASTEXITCODE -ne 0) { throw "npm install failed with exit code $LASTEXITCODE" }
  }
  Write-Host '[3/4] Building CyberVerse production web bundle...' -ForegroundColor Cyan
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "npm run build failed with exit code $LASTEXITCODE" }
} finally {
  Pop-Location
}

Write-Host '[4/4] Creating Desktop & Start Menu shortcuts...' -ForegroundColor Cyan
$SourceIcon = Join-Path $RepoDir 'public\icons\cyberverse.ico'
if (Test-Path $SourceIcon) {
  Copy-Item -Force $SourceIcon $IconPath
}

$BrowserCandidates = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe"
)
$Browser = $BrowserCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

$LaunchTarget = if ($Browser) {
  "`"$Browser`" --app=http://127.0.0.1:$Port"
} else {
  "start `"`" http://127.0.0.1:$Port"
}

$CmdBody = @"
@echo off
cd /d "$RepoDir"
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:$Port/api/health' -TimeoutSec 1 | Out-Null; exit 0 } catch { exit 1 }"
if %errorlevel% neq 0 (
  set NODE_ENV=production
  set HOST=127.0.0.1
  set PORT=$Port
  start /min "CyberVerse Server" cmd /c "npx --no-install tsx server.ts"
  timeout /t 3 /nobreak >nul
)
$LaunchTarget
"@
Set-Content -Path $LauncherCmd -Value $CmdBody -Encoding ASCII

$VbsBody = "CreateObject(`"WScript.Shell`").Run `"`"$LauncherCmd`"`", 0, False"
Set-Content -Path $LauncherVbs -Value $VbsBody -Encoding ASCII

$WshShell = New-Object -ComObject WScript.Shell
foreach ($ShortcutPath in @($DesktopShortcut, $StartMenuShortcut)) {
  $Shortcut = $WshShell.CreateShortcut($ShortcutPath)
  $Shortcut.TargetPath = "$env:SystemRoot\System32\wscript.exe"
  $Shortcut.Arguments = "`"$LauncherVbs`""
  $Shortcut.WorkingDirectory = $InstallRoot
  $Shortcut.Description = 'CyberVerse Security & Device Repair Suite'
  if (Test-Path $IconPath) {
    $Shortcut.IconLocation = $IconPath
  }
  $Shortcut.Save()
}

Write-Host ''
Write-Host "SUCCESS! CyberVerse is installed from $Repo ($Branch)." -ForegroundColor Green
Write-Host '  • Launch CyberVerse from your Desktop or Start Menu'
Write-Host "  • Uninstall: powershell -ExecutionPolicy Bypass -File `"$RepoDir\scripts\install.ps1`" -Uninstall"
