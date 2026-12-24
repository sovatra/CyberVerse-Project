const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const IS_DEV = !app.isPackaged && process.env.ELECTRON_DEV === 'true';

let embeddedServer = null;
let appOrigin = IS_DEV ? 'http://localhost:3000' : '';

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
  if (appOrigin && origin.startsWith(appOrigin)) return true;
  if (origin.startsWith('file://')) return true;
  return false;
}

async function bootEmbeddedBackend() {
  const bundlePath = path.join(__dirname, 'server.bundle.cjs');
  if (!fs.existsSync(bundlePath)) {
    throw new Error(`Missing embedded backend bundle at ${bundlePath}. Run "npm run build:desktop-server" before packaging.`);
  }

  process.env.CYBERVERSE_EMBEDDED = '1';
  process.env.NODE_ENV = 'production';
  process.env.HOST = '127.0.0.1';
  process.env.PORT = '0';
  process.env.DIST_DIR = path.join(__dirname, '..', 'dist');

  const backend = require(bundlePath);
  if (typeof backend.startServer !== 'function') {
    throw new Error('Embedded server bundle does not export startServer().');
  }

  const started = await backend.startServer();
  embeddedServer = started.server;
  appOrigin = `http://127.0.0.1:${started.port}`;
  return appOrigin;
}

function createMainWindow(targetUrl) {
  const iconPath = path.join(__dirname, '..', 'public', 'icons', 'icon-512.png');
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'CyberVerse — AEGIS ZERO & Endpoint Defense',
    backgroundColor: '#070B14',
    autoHideMenuBar: true,
    show: false,
    ...(fs.existsSync(iconPath) ? { icon: iconPath } : {}),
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

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (appOrigin && url.startsWith(appOrigin)) {
      return;
    }
    if (isSafeExternalUrl(url)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  void win.loadURL(targetUrl);
}

app.whenReady().then(async () => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.cyberverse.desktop');
  }

  let targetUrl = 'http://localhost:3000';
  if (!IS_DEV) {
    try {
      targetUrl = await bootEmbeddedBackend();
    } catch (err) {
      dialog.showErrorBox(
        'CyberVerse Startup Error',
        err instanceof Error ? err.message : String(err)
      );
      app.quit();
      return;
    }
  }

  session.defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    return isTrustedAppOrigin(requestingOrigin) && ALLOWED_DESKTOP_PERMISSIONS.has(permission);
  });
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback, details) => {
    const origin = details?.requestingUrl || '';
    const allowed = isTrustedAppOrigin(origin) && ALLOWED_DESKTOP_PERMISSIONS.has(permission);
    callback(allowed);
  });

  Menu.setApplicationMenu(null);
  createMainWindow(targetUrl);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow(targetUrl);
    }
  });
});

app.on('before-quit', () => {
  if (embeddedServer) {
    try {
      embeddedServer.close();
    } catch {
      // ignore close error on shutdown
    }
    embeddedServer = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
