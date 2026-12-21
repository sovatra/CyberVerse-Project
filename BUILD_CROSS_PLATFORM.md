# Install CyberVerse on Windows, macOS, Linux & Mobile

## Option A — Easiest: One-Line Command (Works From ANY Folder, No ZIP Needed)

These commands add **CyberVerse** with its real icon straight to your Desktop / Apps Menu / Launchpad using your installed browser in standalone app window mode. Open the **Install App & Desktop** button inside CyberVerse to copy the exact command for your OS—or run below:

### Linux (Fedora, Ubuntu, Debian, Arch)
```bash
mkdir -p ~/.local/share/applications ~/.local/share/icons && (curl -fsSL "https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app/icons/icon-256.png" -o ~/.local/share/icons/cyberverse.png || true) && B=$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser || command -v brave-browser || command -v microsoft-edge || true) && printf '[Desktop Entry]\nType=Application\nName=CyberVerse\nComment=Security & Device Repair Suite\nExec=%s\nIcon=%s/.local/share/icons/cyberverse.png\nTerminal=false\nCategories=Utility;Security;\nStartupWMClass=CyberVerse\n' "$([ -n "$B" ] && echo "$B --app=https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app" || echo "xdg-open https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app")" "$HOME" > ~/.local/share/applications/cyberverse.desktop && chmod +x ~/.local/share/applications/cyberverse.desktop && (update-desktop-database ~/.local/share/applications 2>/dev/null || true) && echo "Installed! Open CyberVerse from your Apps menu."
```

### macOS (Terminal)
```bash
mkdir -p ~/Applications/CyberVerse.app/Contents/MacOS ~/Applications/CyberVerse.app/Contents/Resources && (curl -fsSL "https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app/icons/icon-512.png" -o ~/Applications/CyberVerse.app/Contents/Resources/icon.png || true) && printf '#!/bin/sh\nfor B in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"; do [ -x "$B" ] && exec "$B" --app="https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app"; done\nexec open "https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app"\n' > ~/Applications/CyberVerse.app/Contents/MacOS/CyberVerse && chmod +x ~/Applications/CyberVerse.app/Contents/MacOS/CyberVerse && printf '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleName</key><string>CyberVerse</string><key>CFBundleExecutable</key><string>CyberVerse</string><key>CFBundleIdentifier</key><string>com.cyberverse.desktop</string><key>CFBundleVersion</key><string>1.0</string></dict></plist>\n' > ~/Applications/CyberVerse.app/Contents/Info.plist && echo "Installed! Open CyberVerse from ~/Applications or Spotlight."
```

### Windows (PowerShell)
```powershell
$u='https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app'; $d="$env:LOCALAPPDATA\CyberVerse"; New-Item -ItemType Directory -Force -Path $d | Out-Null; try { Invoke-WebRequest -UseBasicParsing "$u/icons/cyberverse.ico" -OutFile "$d\cyberverse.ico" } catch {}; $b=@("$env:ProgramFiles\Google\Chrome\Application\chrome.exe","${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe","$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe","${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1; $ws=New-Object -ComObject WScript.Shell; @("$env:USERPROFILE\Desktop\CyberVerse.lnk","$env:APPDATA\Microsoft\Windows\Start Menu\Programs\CyberVerse.lnk") | ForEach-Object { $s=$ws.CreateShortcut($_); if ($b) { $s.TargetPath=$b; $s.Arguments="--app=$u" } else { $s.TargetPath=$u }; if (Test-Path "$d\cyberverse.ico") { $s.IconLocation="$d\cyberverse.ico" }; $s.Save() }; Write-Host "Installed! Launch CyberVerse from your Desktop or Start Menu." -ForegroundColor Green
```

### Mobile (iPhone, iPad, Android)
- **iPhone / iPad (Safari):** `Share → Add to Home Screen`
- **Android (Chrome / Samsung Internet):** `Menu (⋮) → Install app`

---

## Option B — Build Offline Native Desktop Installers From Exported Source ZIP

Only needed if you want a standalone `.exe`, `.dmg`, or `.AppImage` file bundled with Electron. Export/download the CyberVerse ZIP, extract it, open Terminal/PowerShell **inside that extracted folder**, and run:
- **Linux (Fedora / Ubuntu / Arch):** `bash scripts/build-fedora.sh`
- **macOS:** `bash scripts/build-macos.sh`
- **Windows (PowerShell):** `powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1`

Output installers appear inside `release/`. On Fedora, if an AppImage asks for `libfuse.so.2`, run `sudo dnf install -y fuse fuse-libs` or launch with `--appimage-extract-and-run`.

---

## Connecting Your Existing Domain Later
When you are ready to host CyberVerse on your own domain (e.g. `tools.yourdomain.com`):
1. Deploy this app build/container to Cloud Run, Firebase Hosting, or a VPS.
2. Add a DNS `CNAME` or `A` record pointing your subdomain to your host.
3. Add that domain to **Firebase Console → Authentication → Settings → Authorized domains**.
