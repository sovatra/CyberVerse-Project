const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('node:path');

const IS_DEV = !app.isPackaged && process.env.ELECTRON_DEV === 'true';

const ALLOWED_DESKTOP_PERMISSIONS = new Set([
  'clipboard-sanitized-write',
  'notifications',
  'usb',
  'serial',
  'fileSystem',
]);

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isTrustedAppOrigin(origin) {
  if (!origin) return false;
  if (origin.startsWith('file://')) return true;
  if (IS_DEV && origin.startsWith('http://localhost:3000')) return true;
  return origin.startsWith('https://');
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'CyberVerse — Global Security Systems & Endpoint Defense',
    backgroundColor: '#0B1120',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  // Open external links in the user's default system browser rather than inside the app frame.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (IS_DEV && url.startsWith('http://localhost:3000')) {
      return;
    }
    if (url.startsWith('file://')) {
      return;
    }
    if (isSafeExternalUrl(url)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  if (IS_DEV) {
    void win.loadURL('http://localhost:3000');
  } else {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.cyberverse.desktop');
  }

  // Enforce explicit, least-privilege permissions for real device access.
  session.defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    return isTrustedAppOrigin(requestingOrigin) && ALLOWED_DESKTOP_PERMISSIONS.has(permission);
  });
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback, details) => {
    const origin = details?.requestingUrl || '';
    const allowed = isTrustedAppOrigin(origin) && ALLOWED_DESKTOP_PERMISSIONS.has(permission);
    callback(allowed);
  });

  Menu.setApplicationMenu(null);
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
