export type WindowsTarget = 'nsis' | 'portable';
export type MacTarget = 'dmg' | 'zip';
export type MacArch = 'arm64' | 'x64';
export type LinuxTarget = 'rpm' | 'AppImage' | 'deb';

export interface DesktopPackagerConfig {
  productName: string;
  appId: string;
  version: string;
  author: string;
  executableName: string;
  githubRepo: string;
  winTargets: WindowsTarget[];
  macTargets: MacTarget[];
  macArchs: MacArch[];
  linuxTargets: LinuxTarget[];
  asar: boolean;
  createDesktopShortcut: boolean;
  createStartMenuShortcut: boolean;
  includeEmbeddedBackend: boolean;
  linuxCategory: string;
}

export const DEFAULT_PACKAGER_CONFIG: DesktopPackagerConfig = {
  productName: 'CyberVerse',
  appId: 'com.cyberverse.desktop',
  version: '1.0.0',
  author: 'CyberVerse Team',
  executableName: 'cyberverse',
  githubRepo: 'sovatra/CyberVerse-Project',
  winTargets: ['nsis', 'portable'],
  macTargets: ['dmg', 'zip'],
  macArchs: ['arm64', 'x64'],
  linuxTargets: ['rpm', 'AppImage', 'deb'],
  asar: true,
  createDesktopShortcut: true,
  createStartMenuShortcut: true,
  includeEmbeddedBackend: true,
  linuxCategory: 'Utility',
};

export function sanitizeProductName(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9 ._-]/g, '').trim().slice(0, 48);
  return clean || 'CyberVerse';
}

export function sanitizeAppId(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 64);
  if (!clean.includes('.')) return 'com.cyberverse.desktop';
  return clean;
}

export function sanitizeSemver(raw: string): string {
  const clean = raw.trim();
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}(?:-[a-zA-Z0-9.-]{1,16})?$/.test(clean)) {
    return clean;
  }
  return '1.0.0';
}

export function sanitizeExecutableName(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return clean || 'cyberverse';
}

export function sanitizeAuthor(raw: string): string {
  const clean = raw.replace(/[\r\n"'`$\\;]/g, '').trim().slice(0, 64);
  return clean || 'CyberVerse';
}

export function sanitizeRepoSlug(raw: string): string {
  const clean = raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(clean)) {
    return clean;
  }
  return 'sovatra/CyberVerse-Project';
}

export function normalizePackagerConfig(input: DesktopPackagerConfig): DesktopPackagerConfig {
  return {
    productName: sanitizeProductName(input.productName),
    appId: sanitizeAppId(input.appId),
    version: sanitizeSemver(input.version),
    author: sanitizeAuthor(input.author),
    executableName: sanitizeExecutableName(input.executableName),
    githubRepo: sanitizeRepoSlug(input.githubRepo),
    winTargets: input.winTargets.length ? [...new Set(input.winTargets)] : ['nsis'],
    macTargets: input.macTargets.length ? [...new Set(input.macTargets)] : ['dmg'],
    macArchs: input.macArchs.length ? [...new Set(input.macArchs)] : ['arm64'],
    linuxTargets: input.linuxTargets.length ? [...new Set(input.linuxTargets)] : ['rpm', 'AppImage'],
    asar: Boolean(input.asar),
    createDesktopShortcut: Boolean(input.createDesktopShortcut),
    createStartMenuShortcut: Boolean(input.createStartMenuShortcut),
    includeEmbeddedBackend: Boolean(input.includeEmbeddedBackend),
    linuxCategory: ['Utility', 'Security', 'Network', 'System', 'Development'].includes(input.linuxCategory)
      ? input.linuxCategory
      : 'Utility',
  };
}

export interface GeneratedPackagerFile {
  id: string;
  label: string;
  filename: string;
  path: string;
  language: string;
  content: string;
}

export function buildElectronBuilderYaml(rawConfig: DesktopPackagerConfig): string {
  const cfg = normalizePackagerConfig(rawConfig);
  const files = [
    '  - dist/**/*',
    '  - electron/main.cjs',
    '  - electron/preload.cjs',
    ...(cfg.includeEmbeddedBackend ? ['  - electron/server.bundle.cjs'] : []),
    '  - public/icons/**/*',
    '  - package.json',
    '  - "!node_modules/**/*"',
  ];

  const winTargetBlock = cfg.winTargets
    .map((t) => `    - target: ${t}\n      arch:\n        - x64`)
    .join('\n');

  const macTargetBlock = cfg.macTargets
    .map(
      (t) =>
        `    - target: ${t}\n      arch:\n${cfg.macArchs.map((a) => `        - ${a}`).join('\n')}`
    )
    .join('\n');

  const linuxTargetBlock = cfg.linuxTargets
    .map((t) => `    - target: ${t}\n      arch:\n        - x64`)
    .join('\n');

  return [
    `appId: ${cfg.appId}`,
    `productName: ${cfg.productName}`,
    `copyright: Copyright © ${new Date().getUTCFullYear()} ${cfg.author}`,
    '',
    'directories:',
    '  output: release',
    '',
    'files:',
    ...files,
    '',
    `asar: ${cfg.asar ? 'true' : 'false'}`,
    '',
    'extraMetadata:',
    `  name: ${cfg.executableName}`,
    '  main: electron/main.cjs',
    `  version: "${cfg.version}"`,
    '',
    'win:',
    '  icon: public/icons/cyberverse.ico',
    '  target:',
    winTargetBlock,
    '',
    'nsis:',
    '  oneClick: false',
    '  perMachine: false',
    '  allowToChangeInstallationDirectory: true',
    `  createDesktopShortcut: ${cfg.createDesktopShortcut ? 'true' : 'false'}`,
    `  createStartMenuShortcut: ${cfg.createStartMenuShortcut ? 'true' : 'false'}`,
    `  shortcutName: ${cfg.productName}`,
    '  deleteAppDataOnUninstall: false',
    '  artifactName: "${productName}-Setup-${version}-win-${arch}.${ext}"',
    '',
    'portable:',
    '  artifactName: "${productName}-Portable-${version}-win-${arch}.${ext}"',
    '',
    'mac:',
    '  icon: public/icons/icon-512.png',
    '  category: public.app-category.utilities',
    '  target:',
    macTargetBlock,
    '  artifactName: "${productName}-${version}-mac-${arch}.${ext}"',
    '',
    'linux:',
    '  icon: public/icons/icon-512.png',
    `  executableName: ${cfg.executableName}`,
    '  synopsis: AEGIS ZERO Anti-AI Defense, security diagnostics & repair toolkit',
    `  category: ${cfg.linuxCategory}`,
    `  maintainer: ${cfg.author} <support@cyberverse.local>`,
    '  target:',
    linuxTargetBlock,
    '  desktop:',
    '    entry:',
    `      Name: ${cfg.productName}`,
    '      Comment: AEGIS ZERO & Cross-Platform Security Suite',
    `      Categories: ${cfg.linuxCategory};Security;`,
    '  artifactName: "${productName}-${version}-linux-${arch}.${ext}"',
  ].join('\n');
}

export function buildFedoraScript(rawConfig: DesktopPackagerConfig): string {
  const cfg = normalizePackagerConfig(rawConfig);
  const targets = cfg.linuxTargets.join(' ');
  const backendStep = cfg.includeEmbeddedBackend
    ? '\necho "[4/5] Bundling embedded local backend (100% standalone)..."\nnpm run build:desktop-server\n'
    : '\necho "[4/5] Skipping embedded backend bundle (UI-only mode)..."\n';

  return [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    `# ${cfg.productName} v${cfg.version} — Fedora Workstation Native Installer Builder`,
    '# Builds real native packages: ' + cfg.linuxTargets.join(', '),
    '',
    'if [[ ! -f "package.json" || ! -f "electron-builder.yml" ]]; then',
    `  echo "ERROR: Run inside the ${cfg.productName} project folder (containing package.json)."`,
    '  exit 1',
    'fi',
    '',
    'if command -v dnf >/dev/null 2>&1; then',
    '  echo "[0/5] Checking Fedora build tools (rpm-build, fuse-libs)..."',
    '  if ! command -v rpmbuild >/dev/null 2>&1; then',
    '    echo "Installing rpm-build & fuse-libs via dnf (sudo required once)..."',
    '    sudo dnf install -y rpm-build fuse fuse-libs',
    '  fi',
    'fi',
    '',
    'echo "[1/5] Installing app dependencies..."',
    'npm install --no-audit --no-fund --legacy-peer-deps',
    '',
    'echo "[2/5] Installing Electron & electron-builder..."',
    'npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps',
    '',
    'echo "[3/5] Building production web UI..."',
    'npm run build',
    backendStep,
    `echo "[5/5] Packaging Linux targets (${targets})..."`,
    `npx electron-builder --linux ${targets} --config electron-builder.yml`,
    '',
    'echo ""',
    'echo "DONE! Output packages inside ./release/:"',
    'ls -lh release/',
    '',
    'RPM_FILE=$(find release -maxdepth 1 -name "*.rpm" | head -n 1 || true)',
    'if [[ -n "${RPM_FILE}" ]]; then',
    '  echo ""',
    '  echo "Install natively on Fedora Workstation with:"',
    '  echo "  sudo dnf install -y ./${RPM_FILE}"',
    'fi',
    '',
    'APPIMAGE_FILE=$(find release -maxdepth 1 -name "*.AppImage" | head -n 1 || true)',
    'if [[ -n "${APPIMAGE_FILE}" ]]; then',
    '  chmod +x "${APPIMAGE_FILE}"',
    '  echo "Or launch AppImage directly:"',
    '  echo "  ./${APPIMAGE_FILE}"',
    'fi',
  ].join('\n');
}

export function buildWindowsScript(rawConfig: DesktopPackagerConfig): string {
  const cfg = normalizePackagerConfig(rawConfig);
  const targets = cfg.winTargets.join(' ');
  const backendStep = cfg.includeEmbeddedBackend
    ? '\nWrite-Host "[4/5] Bundling embedded local backend..." -ForegroundColor Cyan\nnpm run build:desktop-server\n'
    : '\nWrite-Host "[4/5] Skipping embedded backend bundle..." -ForegroundColor Yellow\n';

  return [
    '$ErrorActionPreference = "Stop"',
    `# ${cfg.productName} v${cfg.version} — Windows Executable (.exe) Builder`,
    '',
    'if (-not (Test-Path "package.json") -or -not (Test-Path "electron-builder.yml")) {',
    `  Write-Host "ERROR: Run inside the ${cfg.productName} project folder." -ForegroundColor Red`,
    '  exit 1',
    '}',
    '',
    'Write-Host "[1/5] Installing app dependencies..." -ForegroundColor Cyan',
    'npm install --no-audit --no-fund --legacy-peer-deps',
    '',
    'Write-Host "[2/5] Installing Electron & electron-builder..." -ForegroundColor Cyan',
    'npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps',
    '',
    'Write-Host "[3/5] Building production web UI..." -ForegroundColor Cyan',
    'npm run build',
    backendStep,
    'Write-Host "[4.5/5] Preparing winCodeSign tool cache (avoids Windows symlink errors)..." -ForegroundColor Cyan',
    '$cacheDir = Join-Path $env:LOCALAPPDATA "electron-builder\\Cache\\winCodeSign\\winCodeSign-2.6.0"',
    'if (-not (Test-Path (Join-Path $cacheDir "rcedit-x64.exe"))) {',
    '  $sevenZip = Get-ChildItem -Path "node_modules\\7zip-bin" -Filter "7za.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1',
    '  if ($sevenZip) {',
    '    New-Item -ItemType Directory -Force -Path $cacheDir | Out-Null',
    '    $tmpArchive = Join-Path $env:TEMP "winCodeSign-2.6.0.7z"',
    '    try {',
    '      Invoke-WebRequest -Uri "https://github.com/electron-userland/electron-builder-binaries/releases/download/winCodeSign-2.6.0/winCodeSign-2.6.0.7z" -OutFile $tmpArchive -UseBasicParsing',
    '      & $sevenZip.FullName x -y -bd $tmpArchive "-o$cacheDir" "-xr!darwin*" | Out-Null',
    '    } catch {',
    '      Write-Warning "winCodeSign cache pre-seed skipped: $_"',
    '    } finally {',
    '      Remove-Item -Path $tmpArchive -Force -ErrorAction SilentlyContinue',
    '    }',
    '  }',
    '}',
    '',
    `Write-Host "[5/5] Packaging Windows targets (${targets})..." -ForegroundColor Cyan`,
    '$env:CSC_IDENTITY_AUTO_DISCOVERY = "false"',
    '$env:FORCE_CODE_SIGNING = "false"',
    `npx electron-builder --win ${targets} --config electron-builder.yml --publish never`,
    '',
    'Write-Host "DONE! Find your .exe files inside the release\\ folder." -ForegroundColor Green',
    'Get-ChildItem release\\*.exe | Select-Object Name, Length',
  ].join('\n');
}

export function buildMacScript(rawConfig: DesktopPackagerConfig): string {
  const cfg = normalizePackagerConfig(rawConfig);
  const targets = cfg.macTargets.join(' ');
  const backendStep = cfg.includeEmbeddedBackend
    ? '\necho "[4/5] Bundling embedded local backend..."\nnpm run build:desktop-server\n'
    : '\necho "[4/5] Skipping embedded backend bundle..."\n';

  return [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    `# ${cfg.productName} v${cfg.version} — macOS (.app / .dmg / .zip) Builder`,
    '',
    'if [[ ! -f "package.json" || ! -f "electron-builder.yml" ]]; then',
    `  echo "ERROR: Run inside the ${cfg.productName} project folder."`,
    '  exit 1',
    'fi',
    '',
    'echo "[1/5] Installing app dependencies..."',
    'npm install --no-audit --no-fund --legacy-peer-deps',
    '',
    'echo "[2/5] Installing Electron & electron-builder..."',
    'npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps',
    '',
    'echo "[3/5] Building production web UI..."',
    'npm run build',
    backendStep,
    `echo "[5/5] Packaging macOS targets (${targets})..."`,
    `npx electron-builder --mac ${targets} --config electron-builder.yml`,
    '',
    'echo ""',
    'echo "DONE! Open the .dmg or extract .zip inside release/ and drag to Applications:"',
    'ls -lh release/',
  ].join('\n');
}

export function buildGithubWorkflowYaml(rawConfig: DesktopPackagerConfig): string {
  const cfg = normalizePackagerConfig(rawConfig);
  const winTargets = cfg.winTargets.join(' ');
  const linuxTargets = cfg.linuxTargets.join(' ');
  const macTargets = cfg.macTargets.join(' ');
  const buildBackendStep = cfg.includeEmbeddedBackend
    ? '\n      - name: Bundle embedded local backend\n        run: npm run build:desktop-server\n'
    : '';

  return [
    `name: Build ${cfg.productName} Desktop Installers`,
    '',
    'on:',
    '  workflow_dispatch:',
    '    inputs:',
    '      publish_release:',
    "        description: 'Publish installers directly to GitHub Release'",
    '        required: false',
    '        type: boolean',
    '        default: true',
    '      release_tag:',
    "        description: 'Release tag name (e.g. v1.0.0)'",
    '        required: false',
    '        type: string',
    "        default: 'v1.0.0'",
    '  push:',
    '    tags:',
    "      - '*'",
    '  release:',
    '    types:',
    '      - published',
    '',
    'permissions:',
    '  contents: write',
    '',
    'jobs:',
    '  build:',
    '    name: Build ${{ matrix.platform }}',
    '    runs-on: ${{ matrix.os }}',
    '    timeout-minutes: 35',
    "    continue-on-error: ${{ matrix.platform == 'macos' }}",
    '    strategy:',
    '      fail-fast: false',
    '      matrix:',
    '        include:',
    '          - platform: windows',
    '            os: windows-latest',
    `            builder_cmd: npx electron-builder --win ${winTargets} --config electron-builder.yml --publish never`,
    '            artifact_glob: release/*.exe',
    '          - platform: linux',
    '            os: ubuntu-latest',
    `            builder_cmd: npx electron-builder --linux ${linuxTargets} --config electron-builder.yml --publish never`,
    '            artifact_glob: |',
    '              release/*.AppImage',
    '              release/*.deb',
    '              release/*.rpm',
    '          - platform: macos',
    '            os: macos-15-intel',
    `            builder_cmd: npx electron-builder --mac ${macTargets} --config electron-builder.yml --publish never`,
    '            artifact_glob: |',
    '              release/*.dmg',
    '              release/*.zip',
    '',
    '    steps:',
    '      - uses: actions/checkout@v7',
    '      - uses: actions/setup-node@v7',
    '        with:',
    '          node-version: 22',
    '      - name: Install rpm build tools (Linux)',
    "        if: matrix.platform == 'linux'",
    '        run: sudo apt-get update && sudo apt-get install -y rpm',
    '      - name: Install dependencies',
    '        run: npm install --no-audit --no-fund --legacy-peer-deps',
    '      - name: Install Electron & electron-builder',
    '        run: npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps',
    '      - name: Enable Windows Developer Mode & prepare winCodeSign cache',
    "        if: matrix.platform == 'windows'",
    '        shell: pwsh',
    '        run: |',
    '          New-Item -Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\AppModelUnlock" -Force | Out-Null',
    '          Set-ItemProperty -Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\AppModelUnlock" -Name "AllowDevelopmentWithoutDevLicense" -Value 1 -Type DWord',
    '          $cacheRoot = Join-Path $env:LOCALAPPDATA "electron-builder\\Cache\\winCodeSign"',
    '          $targetDir = Join-Path $cacheRoot "winCodeSign-2.6.0"',
    '          $rceditExe = Join-Path $targetDir "rcedit-x64.exe"',
    '          if (-not (Test-Path $rceditExe)) {',
    '            $sevenZip = Get-ChildItem -Path "node_modules\\7zip-bin" -Filter "7za.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1',
    '            if ($sevenZip) {',
    '              New-Item -ItemType Directory -Force -Path $targetDir | Out-Null',
    '              $archive = Join-Path $env:TEMP "winCodeSign-2.6.0.7z"',
    '              try {',
    '                Invoke-WebRequest -Uri "https://github.com/electron-userland/electron-builder-binaries/releases/download/winCodeSign-2.6.0/winCodeSign-2.6.0.7z" -OutFile $archive -UseBasicParsing',
    '                & $sevenZip.FullName x -y -bd $archive "-o$targetDir" "-xr!darwin*" | Out-Null',
    '              } catch {',
    '                Write-Warning "Pre-seeding winCodeSign cache skipped: $_"',
    '              } finally {',
    '                Remove-Item -Path $archive -Force -ErrorAction SilentlyContinue',
    '              }',
    '            }',
    '          }',
    '      - name: Build web UI',
    '        run: npm run build',
    buildBackendStep,
    '      - name: Build native installer',
    '        env:',
    '          CSC_IDENTITY_AUTO_DISCOVERY: false',
    '          FORCE_CODE_SIGNING: false',
    '        run: ${{ matrix.builder_cmd }}',
    '      - name: Upload installer artifact',
    '        uses: actions/upload-artifact@v7',
    '        with:',
    `          name: ${cfg.productName}-\${{ matrix.platform }}`,
    '          path: ${{ matrix.artifact_glob }}',
    '          if-no-files-found: error',
    '',
    '  release:',
    '    needs: build',
    "    if: always() && (github.event_name == 'release' || startsWith(github.ref, 'refs/tags/') || (github.event_name == 'workflow_dispatch' && inputs.publish_release != false))",
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - continue-on-error: true',
    '        uses: actions/download-artifact@v8',
    '        with:',
    '          path: artifacts',
    '      - id: check_files',
    '        shell: bash',
    '        run: |',
    '          mkdir -p artifacts',
    "          if find artifacts -type f \\( -name '*.exe' -o -name '*.AppImage' -o -name '*.deb' -o -name '*.rpm' -o -name '*.dmg' -o -name '*.zip' \\) | grep -q .; then",
    '            echo "has_files=true" >> "$GITHUB_OUTPUT"',
    '          else',
    '            echo "has_files=false" >> "$GITHUB_OUTPUT"',
    '          fi',
    '      - id: tag',
    '        shell: bash',
    '        run: |',
    '          if [[ "${{ github.event_name }}" == "release" ]]; then',
    '            echo "name=${{ github.event.release.tag_name }}" >> "$GITHUB_OUTPUT"',
    '          elif [[ "${{ github.ref }}" == refs/tags/* ]]; then',
    '            echo "name=${GITHUB_REF#refs/tags/}" >> "$GITHUB_OUTPUT"',
    '          else',
    '            TAG="${{ inputs.release_tag }}"',
    '            echo "name=${TAG:-v1.0.0}" >> "$GITHUB_OUTPUT"',
    '          fi',
    '      - if: steps.check_files.outputs.has_files == \'true\'',
    '        uses: softprops/action-gh-release@v3',
    '        with:',
    '          tag_name: ${{ steps.tag.outputs.name }}',
    `          name: ${cfg.productName} Desktop \${{ steps.tag.outputs.name }}`,
    '          make_latest: "true"',
    '          fail_on_unmatched_files: false',
    '          files: |',
    '            artifacts/**/*.exe',
    '            artifacts/**/*.AppImage',
    '            artifacts/**/*.deb',
    '            artifacts/**/*.rpm',
    '            artifacts/**/*.dmg',
    '            artifacts/**/*.zip',
    '          generate_release_notes: true',
  ].join('\n');
}

export function buildFedoraQuickCommand(rawConfig: DesktopPackagerConfig): string {
  const cfg = normalizePackagerConfig(rawConfig);
  return `git clone https://github.com/${cfg.githubRepo}.git && cd ${cfg.githubRepo.split('/')[1]} && bash scripts/build-fedora.sh`;
}

export interface FedoraRpmStep {
  id: string;
  stepNumber: number;
  titleEn: string;
  titleKm: string;
  noteEn: string;
  noteKm: string;
  command: string;
}

export function buildFedoraRpmSteps(rawConfig: DesktopPackagerConfig): FedoraRpmStep[] {
  const cfg = normalizePackagerConfig(rawConfig);
  const repoDir = cfg.githubRepo.split('/')[1] || 'CyberVerse-Project';
  const rpmArtifact = `${cfg.productName}-${cfg.version}-linux-x64.rpm`;
  const appImageArtifact = `${cfg.productName}-${cfg.version}-linux-x64.AppImage`;

  return [
    {
      id: 'rpm-deps',
      stepNumber: 1,
      titleEn: 'Install Fedora RPM & Electron prerequisites',
      titleKm: 'ដំឡើងកញ្ចប់ rpm-build និងឧបករណ៍ចាំបាច់លើ Fedora',
      noteEn: 'Installs Node.js, npm, rpm-build, FUSE libraries, and X11 screen saver library once.',
      noteKm: 'ដំឡើង Node.js, npm, rpm-build, fuse-libs និង libXScrnSaver ម្តងជាការស្រេច។',
      command: 'sudo dnf install -y nodejs npm rpm-build fuse fuse-libs libXScrnSaver',
    },
    {
      id: 'rpm-build',
      stepNumber: 2,
      titleEn: 'Clone repo & build native Fedora .rpm + .AppImage',
      titleKm: 'Clone repo រួច Build ឯកសារ .rpm និង .AppImage',
      noteEn: 'Compiles the web UI, bundles the embedded local backend (when enabled), and writes packages to release/.',
      noteKm: 'Build ផ្ទៃ UI, bundle local backend និងបង្កើតឯកសារដំឡើងដាក់ក្នុង folder release/។',
      command: `git clone https://github.com/${cfg.githubRepo}.git && cd ${repoDir} && bash scripts/build-fedora.sh`,
    },
    {
      id: 'rpm-only',
      stepNumber: 3,
      titleEn: 'Optional: build ONLY the .rpm package directly',
      titleKm: 'ជម្រើស៖ Build តែឯកសារ .rpm មួយប៉ុណ្ណោះ',
      noteEn: 'Skips AppImage and .deb when you only want the native Fedora RPM installer.',
      noteKm: 'ប្រសិនបើអ្នកចង់បានតែឯកសារ .rpm សម្រាប់ Fedora Workstation។',
      command: `npm run build${cfg.includeEmbeddedBackend ? ' && npm run build:desktop-server' : ''} && npx electron-builder --linux rpm --config electron-builder.yml --publish never`,
    },
    {
      id: 'rpm-install',
      stepNumber: 4,
      titleEn: 'Install & verify the .rpm natively via dnf',
      titleKm: 'ដំឡើងឯកសារ .rpm លើ Fedora តាម dnf',
      noteEn: 'Registers CyberVerse inside your GNOME/KDE Applications menu and adds the CLI launcher.',
      noteKm: 'ដាក់ icon CyberVerse ចូលក្នុងម៉ឺនុយ Applications របស់ Fedora ស្វ័យប្រវត្តិ។',
      command: `sudo dnf install -y ./release/${rpmArtifact} && which ${cfg.executableName}`,
    },
    {
      id: 'rpm-manage',
      stepNumber: 5,
      titleEn: 'Upgrade, uninstall, or run portable AppImage fallback',
      titleKm: 'Update, លុបចេញ ឬបើក AppImage ដោយផ្ទាល់',
      noteEn: 'Reinstall over an older build, remove cleanly with dnf, or run the portable AppImage.',
      noteKm: 'ប្រើ dnf reinstall/remove ឬបើក .AppImage ដោយផ្ទាល់បើមិនចង់ដំឡើង។',
      command: `sudo dnf reinstall -y ./release/${rpmArtifact}  # Remove: sudo dnf remove -y ${cfg.executableName}  |  AppImage: chmod +x ./release/${appImageArtifact} && ./release/${appImageArtifact}`,
    },
  ];
}

export interface TargetDownloadSpec {
  id: string;
  platform: 'fedora' | 'ubuntu' | 'windows' | 'macos' | 'config' | 'ci';
  titleEn: string;
  titleKm: string;
  formats: string;
  artifactExample: string;
  filename: string;
  mimeType: string;
  content: string;
}

export function buildDebianScript(rawConfig: DesktopPackagerConfig): string {
  const cfg = normalizePackagerConfig(rawConfig);
  const backendStep = cfg.includeEmbeddedBackend
    ? '\necho "[4/5] Bundling embedded local backend..."\nnpm run build:desktop-server\n'
    : '\necho "[4/5] Skipping embedded backend bundle..."\n';

  return [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    `# ${cfg.productName} v${cfg.version} — Ubuntu / Debian (.deb / .AppImage) Builder`,
    '',
    'if [[ ! -f "package.json" || ! -f "electron-builder.yml" ]]; then',
    `  echo "ERROR: Run inside the ${cfg.productName} project folder (containing package.json)."`,
    '  exit 1',
    'fi',
    '',
    'echo "[1/5] Installing app dependencies..."',
    'npm install --no-audit --no-fund --legacy-peer-deps',
    '',
    'echo "[2/5] Installing Electron & electron-builder..."',
    'npm install -D electron electron-builder --no-save --no-audit --no-fund --legacy-peer-deps',
    '',
    'echo "[3/5] Building production web UI..."',
    'npm run build',
    backendStep,
    'echo "[5/5] Packaging Debian/Ubuntu targets (deb AppImage)..."',
    'npx electron-builder --linux deb AppImage --config electron-builder.yml --publish never',
    '',
    'echo "Install on Ubuntu / Debian with:"',
    `echo "  sudo apt install -y ./release/${cfg.productName}-${cfg.version}-linux-x64.deb"`,
  ].join('\n');
}

export function buildTargetDownloadBundles(rawConfig: DesktopPackagerConfig): TargetDownloadSpec[] {
  const cfg = normalizePackagerConfig(rawConfig);
  return [
    {
      id: 'target-fedora-rpm',
      platform: 'fedora',
      titleEn: 'Fedora Workstation Script',
      titleKm: 'Script សម្រាប់ Fedora',
      formats: '.rpm · .AppImage',
      artifactExample: `${cfg.productName}-${cfg.version}-linux-x64.rpm`,
      filename: 'build-fedora.sh',
      mimeType: 'text/x-shellscript',
      content: buildFedoraScript(cfg),
    },
    {
      id: 'target-ubuntu-deb',
      platform: 'ubuntu',
      titleEn: 'Ubuntu / Debian Script',
      titleKm: 'Script សម្រាប់ Ubuntu / Debian',
      formats: '.deb · .AppImage',
      artifactExample: `${cfg.productName}-${cfg.version}-linux-x64.deb`,
      filename: 'build-ubuntu-deb.sh',
      mimeType: 'text/x-shellscript',
      content: buildDebianScript(cfg),
    },
    {
      id: 'target-windows-exe',
      platform: 'windows',
      titleEn: 'Windows 10 / 11 Script',
      titleKm: 'Script សម្រាប់ Windows',
      formats: cfg.winTargets.map((t) => (t === 'nsis' ? 'Setup .exe' : 'Portable .exe')).join(' · '),
      artifactExample: `${cfg.productName}-Setup-${cfg.version}-win-x64.exe`,
      filename: 'build-windows.ps1',
      mimeType: 'text/plain',
      content: buildWindowsScript(cfg),
    },
    {
      id: 'target-macos-dmg',
      platform: 'macos',
      titleEn: 'macOS Apple Silicon & Intel',
      titleKm: 'Script សម្រាប់ macOS',
      formats: `${cfg.macTargets.map((t) => `.${t}`).join(' · ')} (${cfg.macArchs.join('/')})`,
      artifactExample: `${cfg.productName}-${cfg.version}-mac-arm64.dmg`,
      filename: 'build-macos.sh',
      mimeType: 'text/x-shellscript',
      content: buildMacScript(cfg),
    },
    {
      id: 'target-builder-yml',
      platform: 'config',
      titleEn: 'Electron Builder Config',
      titleKm: 'Config សម្រាប់ Electron Builder',
      formats: 'electron-builder.yml',
      artifactExample: 'electron-builder.yml',
      filename: 'electron-builder.yml',
      mimeType: 'text/yaml',
      content: buildElectronBuilderYaml(cfg),
    },
    {
      id: 'target-gh-ci',
      platform: 'ci',
      titleEn: 'GitHub Actions Workflow',
      titleKm: 'GitHub Actions Workflow (Cloud Build)',
      formats: 'Win + Linux + macOS',
      artifactExample: '.github/workflows/build-desktop.yml',
      filename: 'build-desktop.yml',
      mimeType: 'text/yaml',
      content: buildGithubWorkflowYaml(cfg),
    },
  ];
}

export function generateAllPackagerFiles(rawConfig: DesktopPackagerConfig): GeneratedPackagerFile[] {
  return [
    {
      id: 'electron-builder',
      label: 'electron-builder.yml',
      filename: 'electron-builder.yml',
      path: 'electron-builder.yml',
      language: 'yaml',
      content: buildElectronBuilderYaml(rawConfig),
    },
    {
      id: 'github-workflow',
      label: 'GitHub Actions Workflow',
      filename: 'build-desktop.yml',
      path: '.github/workflows/build-desktop.yml',
      language: 'yaml',
      content: buildGithubWorkflowYaml(rawConfig),
    },
    {
      id: 'fedora-script',
      label: 'Fedora / Linux Script',
      filename: 'build-fedora.sh',
      path: 'scripts/build-fedora.sh',
      language: 'bash',
      content: buildFedoraScript(rawConfig),
    },
    {
      id: 'windows-script',
      label: 'Windows .exe Script',
      filename: 'build-windows.ps1',
      path: 'scripts/build-windows.ps1',
      language: 'powershell',
      content: buildWindowsScript(rawConfig),
    },
    {
      id: 'macos-script',
      label: 'macOS .app / .dmg Script',
      filename: 'build-macos.sh',
      path: 'scripts/build-macos.sh',
      language: 'bash',
      content: buildMacScript(rawConfig),
    },
  ];
}
