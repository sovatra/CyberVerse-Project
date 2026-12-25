export type GuidePlatformId = 'fedora' | 'windows' | 'macos';

export interface GuideCommandItem {
  id: string;
  stepTag: string;
  titleEn: string;
  titleKm: string;
  descEn: string;
  descKm: string;
  code: string;
  tone?: 'default' | 'warning' | 'success';
}

export interface PlatformGuideSpec {
  id: GuidePlatformId;
  tabLabel: string;
  summaryEn: string;
  summaryKm: string;
  prereqTitleEn: string;
  prereqTitleKm: string;
  prereqNoteEn: string;
  prereqNoteKm: string;
  commands: GuideCommandItem[];
}

export function getCrossPlatformGuides(): Record<GuidePlatformId, PlatformGuideSpec> {
  return {
    fedora: {
      id: 'fedora',
      tabLabel: 'Fedora Linux (.rpm / AppImage)',
      summaryEn:
        'CyberVerse is not published on Fedora repos or Flathub yet. Locate a built .rpm/.AppImage in ./release or ~/Downloads, or build it locally first with scripts/build-fedora.sh.',
      summaryKm:
        'CyberVerse មិនទាន់បានដាក់នៅលើ Fedora repo ឬ Flathub ទេ។ សូមពិនិត្យមើលឯកសារ .rpm/.AppImage ក្នុង ./release ឬ ~/Downloads ឬ Build វាជាមុនសិនតាម scripts/build-fedora.sh។',
      prereqTitleEn: 'Why previous commands failed',
      prereqTitleKm: 'មូលហេតុដែល Command មុនៗមិនដំណើរការ',
      prereqNoteEn:
        '1) No .rpm file existed in ./release when run from ~. 2) cyberverse.service is only created if you run the optional setup below. 3) com.cyberverse.desktop is not a Flathub package.',
      prereqNoteKm:
        '១) គ្មានឯកសារ .rpm ក្នុង ./release ពេលរត់ពី folder ~។ ២) cyberverse.service នឹងមានលុះត្រាតែអ្នកបង្កើតវាតាមជំហានខាងក្រោម។ ៣) com.cyberverse.desktop មិនមាននៅលើ Flathub ទេ។',
      commands: [
        {
          id: 'fedora-locate-build',
          stepTag: 'STEP 0',
          titleEn: 'Check for existing installer (or build .rpm locally)',
          titleKm: 'ពិនិត្យរកឯកសារ .rpm / .AppImage (ឬ Build ថ្មី)',
          descEn:
            'Run this first to see if you already downloaded or built an installer. If none is found, run the build command inside your CyberVerse project folder.',
          descKm:
            'រត់ command នេះជាមុនដើម្បីពិនិត្យមើលថាតើមានឯកសារដំឡើងរួចហើយឬនៅ។ បើមិនទាន់មាន សូម Build នៅក្នុង folder ប្រភព CyberVerse។',
          code: `# 1) Check ~/Downloads and ./release for a built package
find "$PWD/release" "$HOME/Downloads" -maxdepth 2 -type f \\( -name '*CyberVerse*.rpm' -o -name '*CyberVerse*.AppImage' \\) 2>/dev/null || echo "No package found yet — build it below"

# 2) Build locally from your CyberVerse source folder:
sudo dnf install -y nodejs npm rpm-build fuse fuse-libs libXScrnSaver
# Inside the CyberVerse project folder (has package.json):
bash scripts/build-fedora.sh`,
          tone: 'warning',
        },
        {
          id: 'fedora-install',
          stepTag: 'STEP 1',
          titleEn: 'Install or Upgrade .rpm safely via DNF',
          titleKm: 'ដំឡើង ឬអាប់ដេត (Upgrade) កញ្ចប់ .rpm តាម DNF',
          descEn:
            'Automatically finds your .rpm inside ./release or ~/Downloads (works from any directory) and prints a clear message instead of failing cryptically.',
          descKm:
            'ស្វែងរកឯកសារ .rpm ដោយស្វ័យប្រវត្តិក្នុង ./release ឬ ~/Downloads (អាចរត់ពី folder ណាក៏បាន) និងអាប់ដេតដោយរក្សាទុកទិន្នន័យ User Config។',
          code: `RPM="$(find "$PWD/release" "$HOME/Downloads" -maxdepth 2 -type f -name '*CyberVerse*.rpm' 2>/dev/null | sort -V | tail -n 1 || true)"
if [ -n "$RPM" ]; then
  if rpm -q cyberverse >/dev/null 2>&1 || rpm -q react-example >/dev/null 2>&1; then
    sudo dnf upgrade -y "$RPM" || sudo dnf reinstall -y "$RPM"
  else
    sudo dnf install -y "$RPM"
  fi
else
  echo "ERROR: No CyberVerse .rpm found in ./release or ~/Downloads. Run STEP 0 first or download from GitHub Releases."
fi`,
          tone: 'success',
        },
        {
          id: 'fedora-appimage',
          stepTag: 'ALT',
          titleEn: 'Run Portable .AppImage (No sudo / No DNF needed)',
          titleKm: 'បើកឯកសារ .AppImage ដោយផ្ទាល់ (មិនចាំបាច់ sudo ឬ DNF)',
          descEn:
            'Fastest option on Fedora Workstation or immutable spins (Silverblue/Kinoite). Automatically falls back to --appimage-extract-and-run if FUSE2 is missing.',
          descKm:
            'ជម្រើសងាយស្រួលបំផុតលើ Fedora Workstation ឬ Silverblue/Kinoite។ មិនចាំបាច់ដំឡើងចូលប្រព័ន្ធ ឬប្រើ sudo ទេ។',
          code: `APPIMG="$(find "$PWD/release" "$HOME/Downloads" -maxdepth 2 -type f -name '*CyberVerse*.AppImage' 2>/dev/null | sort -V | tail -n 1 || true)"
if [ -n "$APPIMG" ]; then
  chmod +x "$APPIMG"
  "$APPIMG" || "$APPIMG" --appimage-extract-and-run
else
  echo "ERROR: No CyberVerse .AppImage found in ./release or ~/Downloads."
fi`,
        },
        {
          id: 'fedora-systemd',
          stepTag: 'OPTIONAL',
          titleEn: 'Optional: Create & Enable systemd User Autostart',
          titleKm: 'ជម្រើស៖ បង្កើត និងបើក systemd User Autostart',
          descEn:
            'GUI apps launch from the GNOME Applications menu normally. Only run this if you want CyberVerse to auto-start on login — this creates the missing cyberverse.service unit first.',
          descKm:
            'ជាធម្មតាកម្មវិធីបើកពីម៉ឺនុយ Applications របស់ GNOME។ ប្រើ command នេះលុះត្រាតែអ្នកចង់ឱ្យវាបើកស្វ័យប្រវត្តិពេល Login (វានឹងបង្កើតឯកសារ cyberverse.service ជាមុន)។',
          code: `BIN="$(command -v cyberverse || find "$PWD/release" "$HOME/Downloads" "$HOME/.local/bin" -maxdepth 2 -type f \\( -name 'cyberverse' -o -name '*CyberVerse*.AppImage' \\) 2>/dev/null | head -n 1 || true)"
if [ -n "$BIN" ]; then
  mkdir -p "$HOME/.config/systemd/user"
  cat > "$HOME/.config/systemd/user/cyberverse.service" <<EOF
[Unit]
Description=CyberVerse Desktop Suite
After=graphical-session.target

[Service]
Type=simple
ExecStart="$BIN"
Restart=on-failure

[Install]
WantedBy=graphical-session.target
EOF
  systemctl --user daemon-reload
  systemctl --user enable --now cyberverse.service
  systemctl --user status cyberverse.service --no-pager
else
  echo "ERROR: Install CyberVerse (.rpm or .AppImage) first before creating cyberverse.service."
fi`,
        },
        {
          id: 'fedora-remove',
          stepTag: 'UNINSTALL',
          titleEn: 'Clean Uninstall on Fedora (RPM, systemd & Config)',
          titleKm: 'លុបចេញ (Uninstall) ទាំងស្រុងពី Fedora Linux',
          descEn:
            'Safely removes optional systemd unit, checks both cyberverse and legacy RPM package names, cleans web-launcher scripts, and removes user config folders.',
          descKm:
            'បិទ និងលុប cyberverse.service (បើមាន) ពិនិត្យកញ្ចប់ RPM ទាំង cyberverse និងឈ្មោះចាស់ react-example និងលុបឯកសារ Config / Launcher ស្អាត។',
          code: `# Stop & remove optional systemd unit if created
systemctl --user disable --now cyberverse.service 2>/dev/null || true
rm -f "$HOME/.config/systemd/user/cyberverse.service"
systemctl --user daemon-reload 2>/dev/null || true

# Remove RPM package if installed
if rpm -q cyberverse >/dev/null 2>&1; then
  sudo dnf remove -y cyberverse
elif rpm -q react-example >/dev/null 2>&1; then
  sudo dnf remove -y react-example
else
  echo "Info: CyberVerse is not installed via RPM."
fi

# Clean launcher & user config/cache
rm -f "$HOME/.local/share/applications/cyberverse.desktop" "$HOME/.local/share/icons/cyberverse.png" "$HOME/.local/bin/cyberverse"
rm -rf "$HOME/.config/CyberVerse" "$HOME/.config/cyberverse" "$HOME/.local/share/cyberverse" "$HOME/.local/share/cyberverse-app"
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true
echo "Cleanup complete."`,
        },
      ],
    },
    windows: {
      id: 'windows',
      tabLabel: 'Windows (PowerShell / NSIS)',
      summaryEn:
        'CyberVerse is not on winget or the Microsoft Store yet. Build the Setup .exe locally with scripts\\build-windows.ps1 or download it from GitHub Releases into Downloads.',
      summaryKm:
        'CyberVerse មិនទាន់មាននៅលើ winget ឬ Microsoft Store ទេ។ សូម Build ឯកសារ Setup .exe តាម scripts\\build-windows.ps1 ឬទាញយកពី GitHub Releases ដាក់ក្នុង Downloads។',
      prereqTitleEn: 'Important Windows Notes',
      prereqTitleKm: 'ចំណាំសំខាន់សម្រាប់ Windows 10 / 11',
      prereqNoteEn:
        '1) Use PowerShell Bypass or RemoteSigned to run local scripts. 2) NSIS silent flag for all-users install is /allusers (not /perMachine). 3) Defender exclusions require Administrator PowerShell.',
      prereqNoteKm:
        '១) ប្រើ PowerShell Bypass ឬ RemoteSigned ដើម្បីរត់ script។ ២) Flag សម្រាប់ NSIS all-users គឺ /allusers (មិនមែន /perMachine ទេ)។ ៣) ការបន្ថែម Defender Exclusion ត្រូវបើក PowerShell ជា Administrator។',
      commands: [
        {
          id: 'win-locate-build',
          stepTag: 'STEP 0',
          titleEn: 'Check for Setup .exe (or build with PowerShell)',
          titleKm: 'ពិនិត្យរកឯកសារ Setup .exe (ឬ Build ថ្មី)',
          descEn:
            'Checks .\\release and Downloads for an existing installer. If missing, run the build script inside your CyberVerse project folder using -ExecutionPolicy Bypass (works even if Group Policy blocks Set-ExecutionPolicy).',
          descKm:
            'ពិនិត្យមើលក្នុង .\\release និង Downloads។ បើមិនទាន់មាន សូមរត់ script ខាងក្រោមក្នុង folder ប្រភព CyberVerse ដោយប្រើ -ExecutionPolicy Bypass។',
          code: `# 1) Find existing installer
Get-ChildItem -Path ".\\release", "$HOME\\Downloads" -Filter "*CyberVerse*.exe" -ErrorAction SilentlyContinue | Select-Object FullName, Length

# 2) Build locally inside the CyberVerse project folder (has package.json):
powershell -ExecutionPolicy Bypass -File .\\scripts\\build-windows.ps1`,
          tone: 'warning',
        },
        {
          id: 'win-powershell',
          stepTag: 'STEP 1',
          titleEn: 'PowerShell Execution Policy (Optional Persistent Setup)',
          titleKm: 'ការកំណត់ PowerShell Execution Policy (បើចាំបាច់)',
          descEn:
            'Allows running local .ps1 build/install scripts for your user account. If blocked by organization Group Policy, skip this and use powershell -ExecutionPolicy Bypass -File <script.ps1>.',
          descKm:
            'អនុញ្ញាតឱ្យរត់ local .ps1 script សម្រាប់គណនីរបស់អ្នក។ បើ Group Policy រារាំង សូមប្រើ powershell -ExecutionPolicy Bypass -File <script.ps1> ជំនួស។',
          code: `try {
  Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
  Get-ExecutionPolicy -List
} catch {
  Write-Warning "Policy locked by admin. Use: powershell -ExecutionPolicy Bypass -File .\\scripts\\build-windows.ps1"
}`,
        },
        {
          id: 'win-silent',
          stepTag: 'STEP 2',
          titleEn: 'Install / Upgrade Silently (NSIS Setup .exe)',
          titleKm: 'ដំឡើង ឬអាប់ដេតបែប Silent (NSIS Setup .exe)',
          descEn:
            'Auto-locates the Setup .exe in .\\release or Downloads and runs valid NSIS flags: /S for silent per-user install (no Admin), or add /allusers when running PowerShell as Administrator.',
          descKm:
            'ស្វែងរកឯកសារ Setup .exe ដោយស្វ័យប្រវត្តិ រួចដំឡើងដោយប្រើ flag ត្រឹមត្រូវរបស់ NSIS៖ /S (សម្រាប់អ្នកប្រើម្នាក់) ឬ /S /allusers (បើបើក PowerShell ជា Administrator)។',
          code: `$setup = Get-ChildItem -Path ".\\release", "$HOME\\Downloads" -Filter "*CyberVerse*Setup*.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1
if (-not $setup) {
  Write-Host "ERROR: No CyberVerse Setup .exe found in .\\release or Downloads. Run STEP 0 first." -ForegroundColor Red
} else {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  $installArgs = if ($isAdmin) { @('/S', '/allusers') } else { @('/S') }
  Start-Process -FilePath $setup.FullName -ArgumentList $installArgs -Wait
  Write-Host "Installed: $($setup.Name)" -ForegroundColor Green
}`,
          tone: 'success',
        },
        {
          id: 'win-defender',
          stepTag: 'OPTIONAL',
          titleEn: 'Windows Defender Exclusion (Run as Administrator)',
          titleKm: 'បន្ថែម Windows Defender Exclusion (ត្រូវបើកជា Administrator)',
          descEn:
            'Prevents real-time antivirus scan overhead on the local backend folder. Safely checks Administrator privileges and verifies the real install directory exists before adding exclusions.',
          descKm:
            'ការពារកុំឱ្យ Defender ស្កេន Local Backend យឺត។ Command នេះពិនិត្យសិទ្ធិ Administrator និងស្វែងរក folder ដំឡើងពិតជាមុនសិន។',
          code: `$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  Write-Warning "Open PowerShell as Administrator to add Windows Defender exclusions."
} else {
  $paths = @("$env:LOCALAPPDATA\\Programs\\CyberVerse", "$env:LOCALAPPDATA\\Programs\\cyberverse", "$env:ProgramFiles\\CyberVerse") | Where-Object { Test-Path $_ }
  if ($paths.Count -eq 0) {
    Write-Host "Info: CyberVerse install directory not found yet. Install first." -ForegroundColor Yellow
  } else {
    foreach ($p in $paths) {
      Add-MpPreference -ExclusionPath $p
      Write-Host "Added Defender exclusion: $p" -ForegroundColor Green
    }
  }
}`,
        },
        {
          id: 'win-remove',
          stepTag: 'UNINSTALL',
          titleEn: 'Clean Silent Uninstall on Windows',
          titleKm: 'លុបចេញ (Uninstall) ទាំងស្រុងពី Windows',
          descEn:
            'Checks both per-user (%LOCALAPPDATA%\\Programs) and per-machine (Program Files) uninstaller paths, plus cleans any browser-shortcut install from scripts\\install.ps1.',
          descKm:
            'ពិនិត្យទីតាំង Uninstall ទាំង %LOCALAPPDATA%\\Programs និង Program Files ព្រមទាំងលុប shortcut និង folder ពី scripts\\install.ps1 (បើមាន)។',
          code: `$uninstallers = @(
  "$env:LOCALAPPDATA\\Programs\\CyberVerse\\Uninstall CyberVerse.exe",
  "$env:LOCALAPPDATA\\Programs\\cyberverse\\Uninstall CyberVerse.exe",
  "$env:ProgramFiles\\CyberVerse\\Uninstall CyberVerse.exe"
) | Where-Object { Test-Path $_ }

if ($uninstallers.Count -gt 0) {
  foreach ($u in $uninstallers) { Start-Process -FilePath $u -ArgumentList "/S" -Wait }
  Write-Host "Native app uninstalled." -ForegroundColor Green
} else {
  Write-Host "Info: Native NSIS installer not found." -ForegroundColor Yellow
}

# Remove optional browser-launcher install & user config shortcuts
Remove-Item -Force -ErrorAction SilentlyContinue "$env:USERPROFILE\\Desktop\\CyberVerse.lnk", "$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\CyberVerse.lnk"
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue "$env:LOCALAPPDATA\\CyberVerse", "$env:APPDATA\\CyberVerse", "$env:APPDATA\\cyberverse"
Write-Host "Cleanup complete." -ForegroundColor Green`,
        },
      ],
    },
    macos: {
      id: 'macos',
      tabLabel: 'macOS (DMG / Quarantine)',
      summaryEn:
        'CyberVerse is not on Homebrew or the Mac App Store yet. Download the matching Apple Silicon (arm64) or Intel (x64) .dmg into ~/Downloads, or build it locally with scripts/build-macos.sh.',
      summaryKm:
        'CyberVerse មិនទាន់មាននៅលើ Homebrew ឬ Mac App Store ទេ។ សូមទាញយក .dmg ត្រូវនឹងម៉ាស៊ីន Apple Silicon (arm64) ឬ Intel (x64) ដាក់ក្នុង ~/Downloads ឬ Build តាម scripts/build-macos.sh។',
      prereqTitleEn: 'Important macOS Notes',
      prereqTitleKm: 'ចំណាំសំខាន់សម្រាប់ macOS',
      prereqNoteEn:
        '1) Uses ditto instead of cp -r so app signatures & symlinks stay intact. 2) Always detaches the mounted DMG safely. 3) Auto-detects Apple Silicon (arm64) vs Intel (x64).',
      prereqNoteKm:
        '១) ប្រើ ditto ជំនួស cp -r ដើម្បីរក្សារចនាសម្ព័ន្ធ .app និង symlink ឱ្យបានត្រឹមត្រូវ។ ២) ដក DMG mount វិញដោយសុវត្ថិភាព។ ៣) រកឃើញ Apple Silicon (arm64) ឬ Intel (x64) ដោយស្វ័យប្រវត្តិ។',
      commands: [
        {
          id: 'mac-locate-build',
          stepTag: 'STEP 0',
          titleEn: 'Check for matching .dmg (or build locally)',
          titleKm: 'ពិនិត្យរកឯកសារ .dmg (ឬ Build ថ្មី)',
          descEn:
            'Detects your Mac chip architecture (arm64 vs Intel x64) and searches ./release and ~/Downloads for a matching .dmg installer.',
          descKm:
            'ពិនិត្យប្រភេទឈីប Mac របស់អ្នក (arm64 ឬ Intel x64) និងស្វែងរកឯកសារ .dmg ក្នុង ./release ឬ ~/Downloads។',
          code: `# 1) Detect chip & check ~/Downloads and ./release
ARCH="$(uname -m)"; [ "$ARCH" = "x86_64" ] && ARCH="x64"
echo "Detected Mac architecture: $ARCH"
find "$PWD/release" "$HOME/Downloads" -maxdepth 2 -type f -name "*CyberVerse*$ARCH*.dmg" 2>/dev/null || echo "No matching .dmg found — build it below"

# 2) Build locally inside the CyberVerse project folder (has package.json):
bash scripts/build-macos.sh`,
          tone: 'warning',
        },
        {
          id: 'mac-dmg',
          stepTag: 'STEP 1',
          titleEn: 'Install or Upgrade from .dmg safely (ditto)',
          titleKm: 'ដំឡើង ឬអាប់ដេតពី .dmg ដោយសុវត្ថិភាព (ditto)',
          descEn:
            'Mounts the matching DMG quietly at a temp mountpoint, replaces /Applications/CyberVerse.app using ditto, and cleanly detaches even if an error happens.',
          descKm:
            'Mount DMG ទៅទីតាំងបណ្តោះអាសន្ន ចម្លងចូល /Applications/CyberVerse.app ដោយប្រើ ditto ហើយ detach DMG វិញដោយស្វ័យប្រវត្តិ។',
          code: `ARCH="$(uname -m)"; [ "$ARCH" = "x86_64" ] && ARCH="x64"
DMG="$(find "$PWD/release" "$HOME/Downloads" -maxdepth 2 -type f -name "*CyberVerse*$ARCH*.dmg" 2>/dev/null | sort -V | tail -n 1 || true)"
if [ -n "$DMG" ]; then
  MNT="$(mktemp -d /tmp/cyberverse-dmg.XXXXXX)"
  hdiutil attach "$DMG" -nobrowse -quiet -mountpoint "$MNT"
  if [ -d "$MNT/CyberVerse.app" ]; then
    rm -rf /Applications/CyberVerse.app
    ditto "$MNT/CyberVerse.app" /Applications/CyberVerse.app
    echo "Installed /Applications/CyberVerse.app"
  else
    echo "ERROR: CyberVerse.app not found inside $DMG"
  fi
  hdiutil detach "$MNT" -quiet || hdiutil detach "$MNT" -force -quiet || true
  rmdir "$MNT" 2>/dev/null || true
else
  echo "ERROR: No *CyberVerse*$ARCH*.dmg found in ./release or ~/Downloads. Run STEP 0 first."
fi`,
          tone: 'success',
        },
        {
          id: 'mac-quarantine',
          stepTag: 'OPTIONAL',
          titleEn: 'Clear Gatekeeper Quarantine (Unsigned Builds Only)',
          titleKm: 'ជម្រះ Gatekeeper Quarantine (សម្រាប់ Build គ្មានហត្ថលេខា)',
          descEn:
            'Only needed if macOS shows "CyberVerse is damaged and can’t be opened" on an unsigned local or GitHub build. Checks both /Applications and ~/Applications safely.',
          descKm:
            'ប្រើលុះត្រាតែ macOS បង្ហាញសារ "CyberVerse is damaged and can’t be opened"។ ពិនិត្យទាំង /Applications និង ~/Applications។',
          code: `for APP in "/Applications/CyberVerse.app" "$HOME/Applications/CyberVerse.app"; do
  if [ -d "$APP" ]; then
    xattr -dr com.apple.quarantine "$APP" 2>/dev/null || sudo xattr -dr com.apple.quarantine "$APP"
    echo "Cleared quarantine flag on $APP"
  fi
done`,
        },
        {
          id: 'mac-remove',
          stepTag: 'UNINSTALL',
          titleEn: 'Clean Uninstall on macOS (App, Cache & Preferences)',
          titleKm: 'លុបចេញ (Uninstall) ទាំងស្រុងពី macOS',
          descEn:
            'Removes the app bundle from /Applications and ~/Applications along with Application Support data, caches, preferences, and optional launcher files.',
          descKm:
            'លុប App Bundle ពី /Applications និង ~/Applications ព្រមទាំង Application Support, Caches, Preferences និង launcher files។',
          code: `rm -rf "/Applications/CyberVerse.app" "$HOME/Applications/CyberVerse.app"
rm -rf "$HOME/Library/Application Support/CyberVerse" "$HOME/Library/Application Support/cyberverse"
rm -rf "$HOME/Library/Caches/com.cyberverse.desktop" "$HOME/Library/Caches/com.cyberverse.desktop.ShipIt"
rm -f "$HOME/Library/Preferences/com.cyberverse.desktop.plist"
rm -rf "$HOME/.local/share/cyberverse-app" "$HOME/.local/bin/cyberverse"
echo "CyberVerse removed cleanly from macOS."`,
        },
      ],
    },
  };
}
