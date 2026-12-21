# Build CyberVerse Windows Setup Installer (`.exe`)

See **[`BUILD_CROSS_PLATFORM.md`](./BUILD_CROSS_PLATFORM.md)** for full **Windows (`.exe`)**, **macOS (`.dmg`)**, **Linux (`.AppImage` / `.deb`)**, **iPhone/iPad/Android PWA**, and **custom domain** instructions.

## Quick Windows PowerShell Commands
```powershell
npm install
npm install -D electron electron-builder
$env:ELECTRON_BUILD="true"
npm run build
npx electron-builder --win nsis --config electron-builder.yml
```
Output: `release\CyberVerse-Setup-0.0.0-win-x64.exe`
