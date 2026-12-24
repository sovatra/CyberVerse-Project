# Build CyberVerse Windows Setup Installer (`.exe`)

See **[`BUILD_CROSS_PLATFORM.md`](./BUILD_CROSS_PLATFORM.md)** for full **Windows (`.exe`)**, **macOS (`.dmg`)**, **Linux (`.AppImage` / `.deb`)**, **iPhone/iPad/Android PWA**, and **custom domain** instructions.

## Quick Windows PowerShell Commands
```powershell
npm install
npm install -D electron electron-builder
npm run build
npm run build:desktop-server
$env:CSC_IDENTITY_AUTO_DISCOVERY="false"
npx electron-builder --win nsis portable --config electron-builder.yml --publish never
```
Output: `release\CyberVerse-Setup-1.0.0-win-x64.exe` & `release\CyberVerse-Portable-1.0.0-win-x64.exe`
