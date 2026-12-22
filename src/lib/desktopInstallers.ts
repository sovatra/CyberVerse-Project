export const DEFAULT_SHARED_APP_URL =
  'https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app';

export type ShellPlatformId = 'powershell' | 'bash' | 'zsh';

export interface SanitizedInstallUrl {
  valid: boolean;
  url: string;
  reason?: string;
}

export interface ShellInstallSpec {
  id: ShellPlatformId;
  osName: string;
  shellName: string;
  scriptFilename: string;
  mimeType: string;
  oneLineCommand: string;
  scriptContent: string;
  runDownloadedCommand: string;
  uninstallCommand: string;
}

const UNSAFE_URL_CHARS = /[\s"'`$;|&<>\\(){}[\]]/;

/**
 * Validates and normalizes an app URL before embedding it inside generated
 * PowerShell, Bash, or Zsh scripts so quotes, newlines, or shell metacharacters
 * cannot break commands or introduce command injection.
 */
export function sanitizeInstallUrl(rawUrl: string): SanitizedInstallUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, url: '', reason: 'empty' };
  }
  if (UNSAFE_URL_CHARS.test(trimmed) || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return { valid: false, url: '', reason: 'unsafe_chars' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, url: '', reason: 'invalid_url' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, url: '', reason: 'invalid_protocol' };
  }

  if (!parsed.hostname) {
    return { valid: false, url: '', reason: 'invalid_host' };
  }

  const normalized = trimmed.replace(/\/+$/, '');
  return { valid: true, url: normalized };
}

/**
 * Checks whether the target URL points to an AI Studio shared preview host,
 * which returns HTTP 404 until the user clicks Publish once.
 */
export function isUnpublishedPreviewUrl(url: string): boolean {
  return url.toLowerCase().includes('ais-pre-');
}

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
  const checked = sanitizeInstallUrl(origin);
  return checked.valid ? checked.url : DEFAULT_SHARED_APP_URL;
}

function assertSafeUrlForScript(appUrl: string): string {
  const checked = sanitizeInstallUrl(appUrl);
  if (checked.valid) return checked.url;
  return DEFAULT_SHARED_APP_URL;
}

export function buildWindowsInstallCommand(appUrl: string): string {
  const u = assertSafeUrlForScript(appUrl);
  return `$u='${u}'; $d="$env:LOCALAPPDATA\\CyberVerse"; New-Item -ItemType Directory -Force -Path $d | Out-Null; try { Invoke-WebRequest -UseBasicParsing "$u/icons/cyberverse.ico" -OutFile "$d\\cyberverse.ico" -ErrorAction Stop } catch {}; $b=@("$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe","\${env:ProgramFiles(x86)}\\Google\\Chrome\\Application\\chrome.exe","$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe","\${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1; $ws=New-Object -ComObject WScript.Shell; @("$env:USERPROFILE\\Desktop\\CyberVerse.lnk","$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\CyberVerse.lnk") | ForEach-Object { $s=$ws.CreateShortcut($_); if ($b) { $s.TargetPath=$b; $s.Arguments="--app=$u" } else { $s.TargetPath=$u }; if (Test-Path "$d\\cyberverse.ico") { $s.IconLocation="$d\\cyberverse.ico" }; $s.Save() }; Write-Host "Installed! Launch CyberVerse from your Desktop or Start Menu." -ForegroundColor Green`;
}

export function buildLinuxInstallCommand(appUrl: string): string {
  const u = assertSafeUrlForScript(appUrl);
  return `bash -c 'set -euo pipefail; U="${u}"; mkdir -p "$HOME/.local/share/applications" "$HOME/.local/share/icons"; curl -fsSL "$U/icons/icon-256.png" -o "$HOME/.local/share/icons/cyberverse.png" 2>/dev/null || rm -f "$HOME/.local/share/icons/cyberverse.png"; B=$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser || command -v brave-browser || command -v microsoft-edge || true); I=$([ -s "$HOME/.local/share/icons/cyberverse.png" ] && echo "$HOME/.local/share/icons/cyberverse.png" || echo "security-high"); E=$([ -n "$B" ] && echo "$B --app=$U" || echo "xdg-open $U"); printf "[Desktop Entry]\\nType=Application\\nName=CyberVerse\\nComment=Security & Device Repair Suite\\nExec=%s\\nIcon=%s\\nTerminal=false\\nCategories=Utility;Security;\\nStartupWMClass=CyberVerse\\n" "$E" "$I" > "$HOME/.local/share/applications/cyberverse.desktop"; chmod +x "$HOME/.local/share/applications/cyberverse.desktop"; command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true; echo "Installed! Open CyberVerse from your Apps menu."'`;
}

export function buildMacInstallCommand(appUrl: string): string {
  const u = assertSafeUrlForScript(appUrl);
  return `zsh -c 'set -euo pipefail; U="${u}"; APP="$HOME/Applications/CyberVerse.app"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"; curl -fsSL "$U/icons/icon-512.png" -o "$APP/Contents/Resources/icon.png" 2>/dev/null || rm -f "$APP/Contents/Resources/icon.png"; printf "#!/usr/bin/env zsh\\nfor B in \\"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome\\" \\"/Applications/Brave Browser.app/Contents/MacOS/Brave Browser\\" \\"/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge\\"; do [[ -x \\"\\$B\\" ]] && exec \\"\\$B\\" --app=\\"%s\\"; done\\nexec open \\"%s\\"\\n" "$U" "$U" > "$APP/Contents/MacOS/CyberVerse"; chmod +x "$APP/Contents/MacOS/CyberVerse"; printf "<?xml version=\\"1.0\\" encoding=\\"UTF-8\\"?><!DOCTYPE plist PUBLIC \\"-//Apple//DTD PLIST 1.0//EN\\" \\"http://www.apple.com/DTDs/PropertyList-1.0.dtd\\"><plist version=\\"1.0\\"><dict><key>CFBundleName</key><string>CyberVerse</string><key>CFBundleDisplayName</key><string>CyberVerse</string><key>CFBundleExecutable</key><string>CyberVerse</string><key>CFBundleIdentifier</key><string>com.cyberverse.desktop</string><key>CFBundleVersion</key><string>1.0</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>\\n" > "$APP/Contents/Info.plist"; echo "Installed! Open CyberVerse from ~/Applications or Spotlight."'`;
}

export function buildWindowsPowerShellScript(appUrl: string): string {
  const u = assertSafeUrlForScript(appUrl);
  return `# CyberVerse Windows Desktop Installer (PowerShell)
# Run from any folder without Admin rights:
#   powershell -ExecutionPolicy Bypass -File .\\install-cyberverse.ps1

$ErrorActionPreference = 'Stop'
$AppUrl = '${u}'
$AppDir = Join-Path $env:LOCALAPPDATA 'CyberVerse'
$IconPath = Join-Path $AppDir 'cyberverse.ico'

New-Item -ItemType Directory -Force -Path $AppDir | Out-Null

Write-Host "Downloading CyberVerse icon..." -ForegroundColor Cyan
try {
  Invoke-WebRequest -UseBasicParsing -Uri "$AppUrl/icons/cyberverse.ico" -OutFile $IconPath -ErrorAction Stop
} catch {
  Write-Host "Icon download skipped (app may not be published yet). Shortcut will still be created." -ForegroundColor Yellow
}

$BrowserCandidates = @(
  "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",
  "\${env:ProgramFiles(x86)}\\Google\\Chrome\\Application\\chrome.exe",
  "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe",
  "\${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe",
  "$env:ProgramFiles\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"
)
$Browser = $BrowserCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

$WshShell = New-Object -ComObject WScript.Shell
$Shortcuts = @(
  (Join-Path $env:USERPROFILE 'Desktop\\CyberVerse.lnk'),
  (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\CyberVerse.lnk')
)

foreach ($ShortcutPath in $Shortcuts) {
  $Shortcut = $WshShell.CreateShortcut($ShortcutPath)
  if ($Browser) {
    $Shortcut.TargetPath = $Browser
    $Shortcut.Arguments = "--app=$AppUrl"
  } else {
    $Shortcut.TargetPath = $AppUrl
  }
  $Shortcut.Description = 'CyberVerse Security & Device Repair Suite'
  if (Test-Path $IconPath) {
    $Shortcut.IconLocation = $IconPath
  }
  $Shortcut.Save()
}

Write-Host "Installed! Launch CyberVerse from your Desktop or Start Menu." -ForegroundColor Green
`;
}

export function buildLinuxBashScript(appUrl: string): string {
  const u = assertSafeUrlForScript(appUrl);
  return `#!/usr/bin/env bash
# CyberVerse Linux Desktop Installer (Fedora / Ubuntu / Debian / Arch)
# Run from any folder without sudo:
#   bash install-cyberverse-linux.sh

set -euo pipefail

APP_URL="${u}"
APP_DIR="\${HOME}/.local/share/applications"
ICON_DIR="\${HOME}/.local/share/icons"
ICON_PATH="\${ICON_DIR}/cyberverse.png"
DESKTOP_FILE="\${APP_DIR}/cyberverse.desktop"

mkdir -p "\${APP_DIR}" "\${ICON_DIR}"

if curl -fsSL "\${APP_URL}/icons/icon-256.png" -o "\${ICON_PATH}" 2>/dev/null && [[ -s "\${ICON_PATH}" ]]; then
  ICON_ENTRY="\${ICON_PATH}"
else
  rm -f "\${ICON_PATH}"
  ICON_ENTRY="security-high"
fi

BROWSER=""
for candidate in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge; do
  if command -v "\${candidate}" >/dev/null 2>&1; then
    BROWSER="$(command -v "\${candidate}")"
    break
  fi
done

if [[ -n "\${BROWSER}" ]]; then
  EXEC_ENTRY="\${BROWSER} --app=\${APP_URL}"
else
  EXEC_ENTRY="xdg-open \${APP_URL}"
fi

cat > "\${DESKTOP_FILE}" <<EOF
[Desktop Entry]
Type=Application
Name=CyberVerse
GenericName=Security & Device Repair Suite
Comment=Cross-platform security, Wi-Fi recovery, and device repair toolkit
Exec=\${EXEC_ENTRY}
Icon=\${ICON_ENTRY}
Terminal=false
Categories=Utility;Security;Network;
StartupWMClass=CyberVerse
EOF

chmod +x "\${DESKTOP_FILE}"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "\${APP_DIR}" 2>/dev/null || true
fi

echo "Installed! Open CyberVerse from your Applications menu."
echo "Launcher: \${DESKTOP_FILE}"
`;
}

export function buildMacZshScript(appUrl: string): string {
  const u = assertSafeUrlForScript(appUrl);
  return `#!/usr/bin/env zsh
# CyberVerse macOS Desktop Installer (Zsh)
# Run from any folder without sudo:
#   zsh install-cyberverse-macos.zsh

set -euo pipefail

APP_URL="${u}"
APP_BUNDLE="\${HOME}/Applications/CyberVerse.app"
BIN_DIR="\${APP_BUNDLE}/Contents/MacOS"
RES_DIR="\${APP_BUNDLE}/Contents/Resources"
ICON_PATH="\${RES_DIR}/icon.png"

mkdir -p "\${BIN_DIR}" "\${RES_DIR}"

if ! curl -fsSL "\${APP_URL}/icons/icon-512.png" -o "\${ICON_PATH}" 2>/dev/null; then
  rm -f "\${ICON_PATH}"
fi

cat > "\${BIN_DIR}/CyberVerse" <<EOF
#!/usr/bin/env zsh
for B in \\
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \\
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" \\
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"; do
  if [[ -x "\\\${B}" ]]; then
    exec "\\\${B}" --app="\${APP_URL}"
  fi
done
exec open "\${APP_URL}"
EOF

chmod +x "\${BIN_DIR}/CyberVerse"

cat > "\${APP_BUNDLE}/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>CyberVerse</string>
  <key>CFBundleDisplayName</key>
  <string>CyberVerse</string>
  <key>CFBundleExecutable</key>
  <string>CyberVerse</string>
  <key>CFBundleIdentifier</key>
  <string>com.cyberverse.desktop</string>
  <key>CFBundleVersion</key>
  <string>1.0</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0.0</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
</dict>
</plist>
PLIST

echo "Installed! Open CyberVerse from ~/Applications or Spotlight."
echo "Bundle: \${APP_BUNDLE}"
`;
}

export function buildWindowsUninstallCommand(): string {
  return `Remove-Item -Force -ErrorAction SilentlyContinue "$env:USERPROFILE\\Desktop\\CyberVerse.lnk","$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\CyberVerse.lnk"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue "$env:LOCALAPPDATA\\CyberVerse"; Write-Host "CyberVerse removed." -ForegroundColor Yellow`;
}

export function buildLinuxUninstallCommand(): string {
  return `rm -f "$HOME/.local/share/applications/cyberverse.desktop" "$HOME/.local/share/icons/cyberverse.png" && (update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true) && echo "CyberVerse removed."`;
}

export function buildMacUninstallCommand(): string {
  return `rm -rf "$HOME/Applications/CyberVerse.app" && echo "CyberVerse removed."`;
}

export function getShellInstallSpec(
  platform: ShellPlatformId,
  appUrl: string
): ShellInstallSpec {
  const safeUrl = assertSafeUrlForScript(appUrl);
  if (platform === 'powershell') {
    return {
      id: 'powershell',
      osName: 'Windows 10 / 11',
      shellName: 'PowerShell',
      scriptFilename: 'install-cyberverse.ps1',
      mimeType: 'text/plain;charset=utf-8',
      oneLineCommand: buildWindowsInstallCommand(safeUrl),
      scriptContent: buildWindowsPowerShellScript(safeUrl),
      runDownloadedCommand: 'powershell -ExecutionPolicy Bypass -File "$HOME\\Downloads\\install-cyberverse.ps1"',
      uninstallCommand: buildWindowsUninstallCommand(),
    };
  }
  if (platform === 'bash') {
    return {
      id: 'bash',
      osName: 'Linux (Fedora / Ubuntu / Debian / Arch)',
      shellName: 'Bash',
      scriptFilename: 'install-cyberverse-linux.sh',
      mimeType: 'text/x-shellscript;charset=utf-8',
      oneLineCommand: buildLinuxInstallCommand(safeUrl),
      scriptContent: buildLinuxBashScript(safeUrl),
      runDownloadedCommand: 'bash ~/Downloads/install-cyberverse-linux.sh',
      uninstallCommand: buildLinuxUninstallCommand(),
    };
  }
  return {
    id: 'zsh',
    osName: 'macOS (Apple Silicon & Intel)',
    shellName: 'Zsh',
    scriptFilename: 'install-cyberverse-macos.zsh',
    mimeType: 'text/x-shellscript;charset=utf-8',
    oneLineCommand: buildMacInstallCommand(safeUrl),
    scriptContent: buildMacZshScript(safeUrl),
    runDownloadedCommand: 'zsh ~/Downloads/install-cyberverse-macos.zsh',
    uninstallCommand: buildMacUninstallCommand(),
  };
}

export interface SanitizedGitHubSlug {
  valid: boolean;
  slug: string;
  reason?: string;
}

const GITHUB_SLUG_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const GITHUB_BRANCH_RE = /^[A-Za-z0-9_./-]+$/;

/**
 * Validates and normalizes a GitHub repository reference (either `owner/repo`
 * or `https://github.com/owner/repo(.git)`) so generated shell commands cannot
 * contain whitespace, quotes, or injection metacharacters.
 */
export function sanitizeGitHubRepoSlug(raw: string): SanitizedGitHubSlug {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, slug: '', reason: 'empty' };
  }
  const stripped = trimmed
    .replace(/^https:\/\/github\.com\//i, '')
    .replace(/\/+$/, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');

  if (!GITHUB_SLUG_RE.test(stripped) || stripped.includes('..')) {
    return { valid: false, slug: '', reason: 'invalid_slug' };
  }
  return { valid: true, slug: stripped };
}

/**
 * Validates a Git branch name before embedding it inside raw.githubusercontent.com URLs
 * and one-line installer arguments.
 */
export function sanitizeGitBranch(raw: string): SanitizedGitHubSlug {
  const trimmed = raw.trim() || 'main';
  if (!GITHUB_BRANCH_RE.test(trimmed) || trimmed.includes('..') || trimmed.startsWith('/')) {
    return { valid: false, slug: '', reason: 'invalid_branch' };
  }
  return { valid: true, slug: trimmed };
}

export function buildGitHubWindowsOneLiner(repo: string, branch = 'main'): string {
  const r = sanitizeGitHubRepoSlug(repo);
  const b = sanitizeGitBranch(branch);
  if (!r.valid || !b.valid) return '';
  const rawUrl = `https://raw.githubusercontent.com/${r.slug}/${b.slug}/scripts/install.ps1`;
  return `& ([scriptblock]::Create((irm '${rawUrl}'))) -Repo '${r.slug}' -Branch '${b.slug}'`;
}

export function buildGitHubUnixOneLiner(repo: string, branch = 'main'): string {
  const r = sanitizeGitHubRepoSlug(repo);
  const b = sanitizeGitBranch(branch);
  if (!r.valid || !b.valid) return '';
  const rawUrl = `https://raw.githubusercontent.com/${r.slug}/${b.slug}/scripts/install.sh`;
  return `curl -fsSL '${rawUrl}' | bash -s -- --repo '${r.slug}' --branch '${b.slug}'`;
}

