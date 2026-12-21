export const DEFAULT_SHARED_APP_URL =
  'https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app';

/**
 * Resolves the best public URL for standalone desktop app installers.
 * Preview/dev hosts and localhost fall back to the shared public URL so desktop
 * shortcuts always launch without requiring local dev servers or preview auth.
 */
export function resolveInstallAppUrl(currentOrigin?: string): string {
  const origin =
    currentOrigin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  if (!origin) return DEFAULT_SHARED_APP_URL;

  const lower = origin.toLowerCase();
  if (
    lower.startsWith('http://localhost') ||
    lower.startsWith('http://127.0.0.1') ||
    lower.startsWith('file://') ||
    lower.includes('ais-dev-')
  ) {
    return DEFAULT_SHARED_APP_URL;
  }
  return origin.replace(/\/+$/, '');
}

export function buildWindowsInstallCommand(appUrl: string): string {
  const safeUrl = appUrl.replace(/'/g, "''");
  return `$u='${safeUrl}'; $d="$env:LOCALAPPDATA\\CyberVerse"; New-Item -ItemType Directory -Force -Path $d | Out-Null; try { Invoke-WebRequest -UseBasicParsing "$u/icons/cyberverse.ico" -OutFile "$d\\cyberverse.ico" } catch {}; $b=@("$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe","\${env:ProgramFiles(x86)}\\Google\\Chrome\\Application\\chrome.exe","$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe","\${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1; $ws=New-Object -ComObject WScript.Shell; @("$env:USERPROFILE\\Desktop\\CyberVerse.lnk","$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\CyberVerse.lnk") | ForEach-Object { $s=$ws.CreateShortcut($_); if ($b) { $s.TargetPath=$b; $s.Arguments="--app=$u" } else { $s.TargetPath=$u }; if (Test-Path "$d\\cyberverse.ico") { $s.IconLocation="$d\\cyberverse.ico" }; $s.Save() }; Write-Host "Installed! Launch CyberVerse from your Desktop or Start Menu." -ForegroundColor Green`;
}

export function buildLinuxInstallCommand(appUrl: string): string {
  const u = appUrl.replace(/"/g, '');
  return `mkdir -p ~/.local/share/applications ~/.local/share/icons && (curl -fsSL "${u}/icons/icon-256.png" -o ~/.local/share/icons/cyberverse.png 2>/dev/null || true) && B=$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser || command -v brave-browser || command -v microsoft-edge || true) && I=$([ -s ~/.local/share/icons/cyberverse.png ] && echo "$HOME/.local/share/icons/cyberverse.png" || echo "security-high") && printf '[Desktop Entry]\\nType=Application\\nName=CyberVerse\\nComment=Security & Device Repair Suite\\nExec=%s\\nIcon=%s\\nTerminal=false\\nCategories=Utility;Security;\\nStartupWMClass=CyberVerse\\n' "$([ -n "$B" ] && echo "$B --app=${u}" || echo "xdg-open ${u}")" "$I" > ~/.local/share/applications/cyberverse.desktop && chmod +x ~/.local/share/applications/cyberverse.desktop && (update-desktop-database ~/.local/share/applications 2>/dev/null || true) && echo "Installed! Open CyberVerse from your Apps menu."`;
}

export function buildMacInstallCommand(appUrl: string): string {
  const u = appUrl.replace(/"/g, '');
  return `mkdir -p ~/Applications/CyberVerse.app/Contents/MacOS ~/Applications/CyberVerse.app/Contents/Resources && (curl -fsSL "${u}/icons/icon-512.png" -o ~/Applications/CyberVerse.app/Contents/Resources/icon.png 2>/dev/null || true) && printf '#!/bin/sh\\nfor B in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"; do [ -x "$B" ] && exec "$B" --app="${u}"; done\\nexec open "${u}"\\n' > ~/Applications/CyberVerse.app/Contents/MacOS/CyberVerse && chmod +x ~/Applications/CyberVerse.app/Contents/MacOS/CyberVerse && printf '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleName</key><string>CyberVerse</string><key>CFBundleExecutable</key><string>CyberVerse</string><key>CFBundleIdentifier</key><string>com.cyberverse.desktop</string><key>CFBundleVersion</key><string>1.0</string></dict></plist>\\n' > ~/Applications/CyberVerse.app/Contents/Info.plist && echo "Installed! Open CyberVerse from ~/Applications or Spotlight."`;
}
