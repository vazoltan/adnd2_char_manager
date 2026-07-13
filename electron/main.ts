import { app, BrowserWindow, shell } from 'electron';
import * as path from 'path';
import * as http from 'http';
import * as fs from 'fs';
import { createMiniApp } from './http-framework';
import Module from 'module';

// Intercept require('express') calls so route files find our mini framework
// without needing any shim files in node_modules (which electron-builder
// excludes from the asar despite the files config).
const _originalResolve = (Module as any)._resolveFilename;
(Module as any)._resolveFilename = function (
  request: string,
  parent: any,
  isMain: boolean,
  options: any
) {
  if (request === 'express') {
    return path.join(__dirname, 'http-framework.js');
  }
  return _originalResolve.call(this, request, parent, isMain, options);
};

// Resolve paths relative to app root
// In dev: app.getAppPath() = project root
// In prod: app.getAppPath() = resources/app.asar (inside asar)
// IMPORTANT: Cannot use __dirname + '..' because path.join resolves '..'
// against the real filesystem, escaping the asar boundary.
function resolveAppPath(...segments: string[]): string {
  return path.join(app.getAppPath(), ...segments);
}

let mainWindow: BrowserWindow | null = null;
let splashWindow: BrowserWindow | null = null;
let server: http.Server | null = null;

const PORT = 3001;

function createSplashWindow(): BrowserWindow {
  const splash = new BrowserWindow({
    width: 480,
    height: 360,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    icon: resolveAppPath('assets', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });
  splash.loadFile(path.join(__dirname, '..', 'splash.html'));
  return splash;
}

function createServer(): Promise<number> {
  return new Promise((resolve, reject) => {
    // Database path: use userData directory
    const dataDir = app.getPath('userData');
    fs.mkdirSync(dataDir, { recursive: true });
    process.env.DB_PATH = path.join(dataDir, 'adnd.db');

    // Initialize database
    const dbPath = resolveAppPath('server', 'dist', 'database');
    const { initializeDatabase } = require(dbPath);
    initializeDatabase();

    // Create mini HTTP app (replaces express) with static file serving + CORS
    const clientDist = resolveAppPath('client', 'dist');
    const { router, app: requestHandler } = createMiniApp(clientDist);

    // Load route files — they call require('express') which resolves to our shim
    // Each file exports a Router instance with .get/.post/.put/.delete/.patch handlers
    const charactersRouter = require(resolveAppPath('server', 'dist', 'routes', 'characters')).default;
    const equipmentRouter = require(resolveAppPath('server', 'dist', 'routes', 'equipment')).default;
    const combatRouter = require(resolveAppPath('server', 'dist', 'routes', 'combat')).default;
    const spellsRouter = require(resolveAppPath('server', 'dist', 'routes', 'spells')).default;
    const proficienciesRouter = require(resolveAppPath('server', 'dist', 'routes', 'proficiencies')).default;

    // Mount sub-routers with path prefixes (same as Express serverApp.use())
    router.use('/api/characters', charactersRouter);
    router.use('/api/equipment', equipmentRouter);
    router.use('/api/combat', combatRouter);
    router.use('/api/spells', spellsRouter);
    router.use('/api/proficiencies', proficienciesRouter);

    // Health check
    router.get('/api/health', (_req: any, res: any) => {
      res.json({ status: 'ok', message: 'AD&D 2E Character Manager API' });
    });

    let currentPort = PORT;

    const tryListen = (port: number) => {
      const srv = http.createServer(requestHandler);
      srv.listen(port, () => {
        server = srv;
        console.log(`⚔️  AD&D 2E Server running on http://localhost:${port}`);
        resolve(port);
      });
      srv.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`Port ${port} in use, trying ${port + 1}...`);
          tryListen(port + 1);
        } else {
          reject(err);
        }
      });
    };

    tryListen(currentPort);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    title: 'AD&D 2E Karakterkezelő',
    icon: resolveAppPath('assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    backgroundColor: '#1a1a2e',
    show: false,
  });

  const serverPort = server?.address();
  const port = typeof serverPort === 'object' && serverPort ? serverPort.port : PORT;
  mainWindow.loadURL(`http://localhost:${port}`);

  // Close splash when main window finishes loading (with 10s timeout)
  const dismissSplash = () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
    mainWindow?.show();
  };
  mainWindow.webContents.on('did-finish-load', dismissSplash);
  setTimeout(dismissSplash, 10000);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(async () => {
  try {
    // Set app version from root package.json before creating the server
    const rootPkg = require(resolveAppPath('package.json'));
    process.env.APP_VERSION = rootPkg.version;

    splashWindow = createSplashWindow();
    await createServer();
    createWindow();
  } catch (err) {
    console.error('Failed to start application:', err);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (server) {
    server.close();
  }
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
