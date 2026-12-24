#!/usr/bin/env bash
# CyberVerse Direct GitHub Installer for Linux (all distros) & macOS
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/<owner>/<repo>/main/scripts/install.sh | bash -s -- --repo <owner>/<repo>
# Or with env vars:
#   CYBERVERSE_REPO=<owner>/<repo> curl -fsSL https://raw.githubusercontent.com/<owner>/<repo>/main/scripts/install.sh | bash
# Uninstall:
#   bash scripts/install.sh --uninstall

set -euo pipefail

REPO="${CYBERVERSE_REPO:-}"
BRANCH="${CYBERVERSE_BRANCH:-main}"
INSTALL_DIR="${CYBERVERSE_DIR:-${HOME}/.local/share/cyberverse-app}"
BIN_DIR="${HOME}/.local/bin"
LAUNCHER_BIN="${BIN_DIR}/cyberverse"
DESKTOP_DIR="${HOME}/.local/share/applications"
DESKTOP_FILE="${DESKTOP_DIR}/cyberverse.desktop"
ICON_DIR="${HOME}/.local/share/icons"
ICON_PATH="${ICON_DIR}/cyberverse.png"
MAC_APP="${HOME}/Applications/CyberVerse.app"
UNINSTALL=0
AUTO_YES=0
DEFAULT_PORT=3000

print_usage() {
  cat <<'EOF'
CyberVerse GitHub Installer (Linux & macOS)

Options:
  --repo <owner/repo>   GitHub repository slug (required for install)
  --branch <name>       Git branch to clone/update (default: main)
  --dir <path>          Install directory (default: ~/.local/share/cyberverse-app)
  --uninstall           Remove CyberVerse files and desktop launcher
  --help                Show this help message
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --repo)
      [ "$#" -ge 2 ] || { echo "ERROR: --repo requires a value (owner/repo)." >&2; exit 1; }
      REPO="$2"
      shift 2
      ;;
    --branch)
      [ "$#" -ge 2 ] || { echo "ERROR: --branch requires a value." >&2; exit 1; }
      BRANCH="$2"
      shift 2
      ;;
    --dir)
      [ "$#" -ge 2 ] || { echo "ERROR: --dir requires a path." >&2; exit 1; }
      INSTALL_DIR="$2"
      shift 2
      ;;
    --uninstall)
      UNINSTALL=1
      shift
      ;;
    --yes)
      AUTO_YES=1
      shift
      ;;
    --help|-h)
      print_usage
      exit 0
      ;;
    *)
      echo "ERROR: Unknown option: $1" >&2
      print_usage >&2
      exit 1
      ;;
  esac
done

prompt_yes_no() {
  local prompt_msg="$1"
  local answer=""
  if [ "$AUTO_YES" -eq 1 ]; then
    return 0
  fi
  if [ -t 0 ]; then
    printf "%s [y/N]: " "$prompt_msg"
    read -r answer || true
  elif [ -r /dev/tty ]; then
    printf "%s [y/N]: " "$prompt_msg" > /dev/tty
    read -r answer < /dev/tty || true
  else
    echo "ERROR: No interactive terminal available to confirm device permission." >&2
    echo "Run interactively or download and run: bash install.sh --repo <owner/repo>" >&2
    exit 1
  fi
  case "$answer" in
    y|Y|yes|YES) return 0 ;;
    *) return 1 ;;
  esac
}

detect_os() {
  local uname_s
  uname_s="$(uname -s 2>/dev/null || echo Unknown)"
  case "$uname_s" in
    Darwin*) echo "macos" ;;
    Linux*) echo "linux" ;;
    *) echo "other" ;;
  esac
}

detect_linux_distro() {
  if [ -r /etc/os-release ]; then
    # shellcheck disable=SC1091
    . /etc/os-release
    echo "${PRETTY_NAME:-${ID:-Linux}}"
  else
    echo "Linux"
  fi
}

print_install_hint() {
  local tool="$1"
  local os_type="$2"
  if [ "$os_type" = "macos" ]; then
    echo "  macOS: brew install ${tool}"
    return
  fi
  if command -v dnf >/dev/null 2>&1; then
    echo "  Fedora/RHEL: sudo dnf install -y ${tool}"
  elif command -v apt-get >/dev/null 2>&1; then
    echo "  Ubuntu/Debian: sudo apt-get update && sudo apt-get install -y ${tool}"
  elif command -v pacman >/dev/null 2>&1; then
    echo "  Arch/Manjaro: sudo pacman -S --needed ${tool}"
  elif command -v zypper >/dev/null 2>&1; then
    echo "  openSUSE: sudo zypper install -y ${tool}"
  elif command -v apk >/dev/null 2>&1; then
    echo "  Alpine: sudo apk add ${tool}"
  else
    echo "  Install '${tool}' using your system package manager."
  fi
}

check_firewall_readonly() {
  local os_type="$1"
  echo ""
  echo "Read-only firewall check (no rules will be modified):"
  if [ "$os_type" = "macos" ]; then
    local fw_bin="/usr/libexec/ApplicationFirewall/socketfilterfw"
    if [ -x "$fw_bin" ]; then
      echo "  macOS Firewall: $("$fw_bin" --getglobalstate 2>/dev/null || echo 'Status unavailable without permission')"
    else
      echo "  macOS Firewall: Tool not found"
    fi
    return
  fi

  if command -v firewall-cmd >/dev/null 2>&1; then
    echo "  firewalld: $(firewall-cmd --state 2>/dev/null || echo 'inactive or requires permission')"
  elif command -v ufw >/dev/null 2>&1; then
    echo "  ufw: $(ufw status 2>/dev/null | head -n 1 || echo 'requires permission to inspect')"
  elif command -v nft >/dev/null 2>&1; then
    echo "  nftables: installed (not modified)"
  else
    echo "  No firewall CLI detected (local loopback 127.0.0.1:${DEFAULT_PORT} only)."
  fi
}

validate_slug() {
  local slug="$1"
  printf '%s' "$slug" | grep -Eq '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'
}

validate_branch() {
  local br="$1"
  printf '%s' "$br" | grep -Eq '^[A-Za-z0-9_./-]+$' && ! printf '%s' "$br" | grep -q '\.\.'
}

OS_TYPE="$(detect_os)"

if [ "$UNINSTALL" -eq 1 ]; then
  echo "CyberVerse Uninstall"
  echo "This will remove:"
  echo "  - ${INSTALL_DIR}"
  echo "  - ${LAUNCHER_BIN}"
  [ "$OS_TYPE" = "linux" ] && echo "  - ${DESKTOP_FILE}" && echo "  - ${ICON_PATH}"
  [ "$OS_TYPE" = "macos" ] && echo "  - ${MAC_APP}"
  if ! prompt_yes_no "Allow CyberVerse uninstaller to remove these user files?"; then
    echo "Cancelled. No files were changed."
    exit 0
  fi
  rm -rf "$INSTALL_DIR" "$LAUNCHER_BIN" "$DESKTOP_FILE" "$ICON_PATH" "$MAC_APP"
  if [ "$OS_TYPE" = "linux" ] && command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$DESKTOP_DIR" 2>/dev/null || true
  fi
  echo "CyberVerse uninstalled cleanly."
  exit 0
fi

# Resolve repo slug interactively if omitted
if [ -z "$REPO" ]; then
  if [ -t 0 ]; then
    printf "Enter your GitHub repository (owner/repo): "
    read -r REPO || true
  elif [ -r /dev/tty ]; then
    printf "Enter your GitHub repository (owner/repo): " > /dev/tty
    read -r REPO < /dev/tty || true
  fi
fi

# Strip optional https://github.com/ prefix and trailing .git or slash
REPO="$(printf '%s' "$REPO" | sed -E 's|^https://github\.com/||; s|/*$||; s|\.git$||; s|/*$||')"

if ! validate_slug "$REPO"; then
  echo "ERROR: Invalid GitHub repository '${REPO}'. Expected format: owner/repo" >&2
  exit 1
fi

if ! validate_branch "$BRANCH"; then
  echo "ERROR: Invalid branch name '${BRANCH}'." >&2
  exit 1
fi

REPO_URL="https://github.com/${REPO}.git"

echo "================================================================"
echo " CyberVerse Direct GitHub Installer"
echo "================================================================"
if [ "$OS_TYPE" = "linux" ]; then
  echo " System    : $(detect_linux_distro) ($(uname -m))"
elif [ "$OS_TYPE" = "macos" ]; then
  echo " System    : macOS $(sw_vers -productVersion 2>/dev/null || true) ($(uname -m))"
else
  echo " System    : $(uname -s) ($(uname -m))"
fi
echo " Source    : ${REPO_URL} (branch: ${BRANCH})"
echo " Directory : ${INSTALL_DIR} (user-scoped, no sudo required)"
echo " Launcher  : $([ "$OS_TYPE" = "macos" ] && echo "$MAC_APP" || echo "$DESKTOP_FILE")"
echo " Network   : Binds strictly to http://127.0.0.1:${DEFAULT_PORT}"
echo " Firewall  : Read-only status check only (zero rule changes)"
echo "================================================================"

if ! prompt_yes_no "Grant permission to install CyberVerse from GitHub on this device?"; then
  echo "Permission declined. Installation cancelled with zero changes made."
  exit 0
fi

# Verify required tools (git, node, npm)
MISSING=0
for tool in git node npm; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "MISSING prerequisite: ${tool}"
    print_install_hint "$tool" "$OS_TYPE"
    MISSING=1
  fi
done

if [ "$MISSING" -eq 1 ]; then
  echo ""
  echo "Please install the missing prerequisite(s) above, then re-run this command."
  exit 1
fi

check_firewall_readonly "$OS_TYPE"

mkdir -p "$(dirname "$INSTALL_DIR")" "$BIN_DIR"

if [ -d "${INSTALL_DIR}/.git" ]; then
  echo ""
  echo "[1/4] Updating existing repository from ${REPO_URL}..."
  git -C "$INSTALL_DIR" fetch --depth 1 origin "$BRANCH"
  git -C "$INSTALL_DIR" checkout -B "$BRANCH" FETCH_HEAD
else
  echo ""
  echo "[1/4] Cloning ${REPO_URL} (${BRANCH})..."
  rm -rf "$INSTALL_DIR"
  git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$INSTALL_DIR"
fi

echo "[2/4] Installing dependencies..."
if ! (cd "$INSTALL_DIR" && npm install --no-audit --no-fund); then
  echo "  Peer dependency mismatch detected; retrying with --legacy-peer-deps..."
  (cd "$INSTALL_DIR" && npm install --no-audit --no-fund --legacy-peer-deps)
fi

echo "[3/4] Building CyberVerse production web bundle..."
(cd "$INSTALL_DIR" && npm run build)

echo "[4/4] Creating native app launcher..."

cat > "$LAUNCHER_BIN" <<EOF
#!/usr/bin/env bash
set -euo pipefail
APP_DIR="${INSTALL_DIR}"
PORT="\${CYBERVERSE_PORT:-${DEFAULT_PORT}}"
URL="http://127.0.0.1:\${PORT}"
FORCE_RESTART="\${1:-}"

api_ready() {
  local body
  body="\$(curl -fsS --max-time 2 "\${URL}/api/local/diagnostics" 2>/dev/null || true)"
  case "\$body" in
    *'"distroFamily"'*|*'"listeningPorts"'*) return 0 ;;
    *) return 1 ;;
  esac
}

if [ "\$FORCE_RESTART" = "--restart" ]; then
  pkill -f "\${APP_DIR}/node_modules/.bin/tsx server.ts" 2>/dev/null || true
  pkill -f "tsx server.ts" 2>/dev/null || true
  sleep 0.6
fi

if ! api_ready; then
  cd "\${APP_DIR}"
  if [ -x "\${APP_DIR}/node_modules/.bin/tsx" ] && [ -f "\${APP_DIR}/server.ts" ]; then
    pkill -f "\${APP_DIR}/node_modules/.bin/tsx server.ts" 2>/dev/null || true
    sleep 0.3
    NODE_ENV=production HOST="127.0.0.1" PORT="\${PORT}" "\${APP_DIR}/node_modules/.bin/tsx" server.ts >/tmp/cyberverse-app.log 2>&1 &
  else
    echo "ERROR: Local backend requires tsx and server.ts inside \${APP_DIR}." >&2
    echo "Re-run: cd \${APP_DIR} && npm install --no-audit --no-fund --legacy-peer-deps" >&2
    exit 1
  fi
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    if api_ready; then
      break
    fi
    sleep 0.5
  done
  if ! api_ready; then
    echo "WARNING: CyberVerse backend did not respond on \${URL}/api/local/diagnostics yet." >&2
    echo "Check logs: cat /tmp/cyberverse-app.log" >&2
  fi
fi

for B in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge; do
  if command -v "\${B}" >/dev/null 2>&1; then
    exec "\${B}" --app="\${URL}"
  fi
done

if [ "\$(uname -s)" = "Darwin" ]; then
  for MB in \\
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \\
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" \\
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"; do
    if [ -x "\${MB}" ]; then
      exec "\${MB}" --app="\${URL}"
    fi
  done
  exec open "\${URL}"
fi

exec xdg-open "\${URL}"
EOF
chmod +x "$LAUNCHER_BIN"

if [ "$OS_TYPE" = "linux" ]; then
  mkdir -p "$DESKTOP_DIR" "$ICON_DIR"
  if [ -f "${INSTALL_DIR}/public/icons/icon-256.png" ]; then
    cp "${INSTALL_DIR}/public/icons/icon-256.png" "$ICON_PATH"
    ICON_ENTRY="$ICON_PATH"
  else
    ICON_ENTRY="security-high"
  fi

  cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Name=CyberVerse
GenericName=Security & Device Repair Suite
Comment=Cross-platform security, GeoIP defense, and device repair toolkit (from GitHub)
Exec=${LAUNCHER_BIN}
Icon=${ICON_ENTRY}
Terminal=false
Categories=Utility;Security;Network;
StartupWMClass=CyberVerse
EOF
  chmod +x "$DESKTOP_FILE"
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$DESKTOP_DIR" 2>/dev/null || true
  fi
  echo ""
  echo "SUCCESS! CyberVerse is installed from ${REPO} (${BRANCH})."
  echo "  • Open 'CyberVerse' from your Applications menu"
  echo "  • Or run: ${LAUNCHER_BIN}"
  echo "  • Uninstall: bash \"${INSTALL_DIR}/scripts/install.sh\" --uninstall"
elif [ "$OS_TYPE" = "macos" ]; then
  mkdir -p "${MAC_APP}/Contents/MacOS" "${MAC_APP}/Contents/Resources"
  if [ -f "${INSTALL_DIR}/public/icons/icon-512.png" ]; then
    cp "${INSTALL_DIR}/public/icons/icon-512.png" "${MAC_APP}/Contents/Resources/icon.png"
  fi

  cat > "${MAC_APP}/Contents/MacOS/CyberVerse" <<EOF
#!/usr/bin/env bash
exec "${LAUNCHER_BIN}"
EOF
  chmod +x "${MAC_APP}/Contents/MacOS/CyberVerse"

  cat > "${MAC_APP}/Contents/Info.plist" <<'PLIST'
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
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
</dict>
</plist>
PLIST
  echo ""
  echo "SUCCESS! CyberVerse is installed from ${REPO} (${BRANCH})."
  echo "  • Open 'CyberVerse' from ~/Applications or Spotlight"
  echo "  • Or run: ${LAUNCHER_BIN}"
  echo "  • Uninstall: bash \"${INSTALL_DIR}/scripts/install.sh\" --uninstall"
else
  echo ""
  echo "SUCCESS! CyberVerse is built at ${INSTALL_DIR}."
  echo "  • Launch with: ${LAUNCHER_BIN}"
fi
