/**
 * Electron main process
 * Handles window creation and app lifecycle
 */

const { app, BrowserWindow, dialog, ipcMain, Tray, Menu, nativeImage, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

// Check if we're in development mode
// In Electron, we're always in dev mode unless built
const isDev = !app.isPackaged;

let mainWindow;
let backendProcess = null;
let tray = null;
let minimizeToTray = false;

// Function to get config path
function getConfigPath() {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'config.json');
}

// Function to load config
function loadConfig() {
  const configPath = getConfigPath();
  if (fs.existsSync(configPath)) {
    try {
      const configData = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(configData);
    } catch (e) {
      console.error('Error loading config:', e);
    }
  }
  return {};
}

// Function to save config
function saveConfig(config) {
  const configPath = getConfigPath();
  try {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
  } catch (e) {
    console.error('Error saving config:', e);
  }
}

// Function to update autostart setting
function updateAutostart(enabled) {
  app.setLoginItemSettings({
    openAtLogin: enabled,
    name: 'Rename...arrr',
    path: process.execPath,
    args: []
  });
}

// Function to initialize system tray
function createTray() {
  // Don't create tray if one already exists
  if (tray && !tray.isDestroyed()) {
    return;
  }
  
  // Try to find an icon file - check multiple possible locations
  let iconPath = null;
  const possibleIconPaths = [
    path.join(__dirname, '../build/icon.png'),
    path.join(__dirname, '../resources/icon.png'),
    path.join(__dirname, '../assets/icon.png'),
    process.resourcesPath ? path.join(process.resourcesPath, 'icon.png') : null,
    app.getAppPath() ? path.join(app.getAppPath(), 'icon.png') : null
  ].filter(p => p !== null);
  
  for (const testPath of possibleIconPaths) {
    try {
      if (fs.existsSync(testPath)) {
        iconPath = testPath;
        break;
      }
    } catch (e) {
      // Path doesn't exist, continue
    }
  }
  
  // If no icon file found, create a simple icon using nativeImage
  let trayIcon = null;
  if (iconPath) {
    try {
      trayIcon = nativeImage.createFromPath(iconPath);
    } catch (e) {
      console.warn('Error loading tray icon from path:', e);
    }
  }
  
  // Fallback: create a simple 16x16 icon with app initial
  if (!trayIcon || trayIcon.isEmpty()) {
    // Create a simple icon using a data URL (1x1 transparent pixel scaled to 16x16)
    // This is a minimal fallback - in production, provide a proper icon
    try {
      // Create a simple colored square as fallback
      const size = 16;
      const image = nativeImage.createEmpty();
      // Use a simple approach: create a bitmap
      // Note: This is a workaround - proper icon file is recommended
      console.warn('No tray icon file found. Using fallback. Consider providing an icon.png file.');
      // For now, we'll skip tray creation if no icon is available
      // The tray will work once an icon file is provided
      return;
    } catch (e) {
      console.error('Error creating fallback tray icon:', e);
      return;
    }
  }
  
  try {
    tray = new Tray(trayIcon);
    
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
          } else {
            createWindow();
          }
        }
      },
      {
        label: 'Quit',
        click: () => {
          appQuitting = true;
          app.quit();
        }
      }
    ]);
    
    tray.setToolTip('Rename...arrr');
    tray.setContextMenu(contextMenu);
    
    tray.on('click', () => {
      if (mainWindow) {
        mainWindow.show();
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
      }
    });
  } catch (error) {
    console.error('Error creating system tray:', error);
    tray = null;
  }
}

// Function to start backend server
function startBackendServer() {
  if (isDev) {
    // In dev mode, backend is started separately
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    try {
      // Get the backend executable path
      // In production, extraResources are placed in process.resourcesPath
      // On Windows: app.asar.unpacked or resources folder
      // Try multiple possible locations
      const possiblePaths = [];
      
      // Primary location: process.resourcesPath (standard for extraResources)
      if (process.resourcesPath) {
        possiblePaths.push(process.resourcesPath);
      }
      
      // Alternative locations
      const appPath = app.getAppPath();
      if (appPath) {
        // Check parent directory of app.asar
        possiblePaths.push(path.join(appPath, '..', '..', 'resources'));
        possiblePaths.push(path.join(appPath, '..', 'resources'));
      }
      
      // Fallback to __dirname
      possiblePaths.push(path.join(__dirname, '..', '..', 'resources'));
      possiblePaths.push(path.join(__dirname, '..', '..'));
      
      // Find backend executable
      let backendPath = null;
      const backendName = process.platform === 'win32' ? 'backend-server.exe' : 'backend-server';
      
      console.log('🔍 Searching for backend executable...');
      for (const basePath of possiblePaths) {
        const testPath = path.join(basePath, backendName);
        console.log(`  Checking: ${testPath}`);
        if (fs.existsSync(testPath)) {
          backendPath = testPath;
          console.log(`✅ Found backend at: ${backendPath}`);
          break;
        }
      }
      
      if (!backendPath) {
        const error = new Error(`Backend executable not found. Searched in:\n${possiblePaths.map(p => `  - ${path.join(p, backendName)}`).join('\n')}`);
        console.error('❌ ' + error.message);
        reject(error);
        return;
      }

      console.log(`🚀 Starting backend server from: ${backendPath}`);
      
      // Start the backend server
      backendProcess = spawn(backendPath, [], {
        cwd: path.dirname(backendPath),
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: false
      });

      // Track if backend process exited unexpectedly
      let processExited = false;
      let exitCode = null;
      let isResolved = false;
      let isRejected = false;

      // Log backend output
      backendProcess.stdout.on('data', (data) => {
        const output = data.toString().trim();
        if (output) {
          console.log(`[Backend] ${output}`);
        }
      });

      backendProcess.stderr.on('data', (data) => {
        const output = data.toString().trim();
        if (output) {
          console.error(`[Backend Error] ${output}`);
        }
      });

      backendProcess.on('error', (error) => {
        console.error('❌ Failed to start backend server:', error);
        if (!isResolved && !isRejected) {
          isRejected = true;
          reject(error);
        }
      });

      backendProcess.on('exit', (code, signal) => {
        processExited = true;
        exitCode = code;
        if (code !== 0 && code !== null && !isResolved && !isRejected) {
          console.error(`❌ Backend process exited with code ${code}, signal ${signal}`);
          isRejected = true;
          reject(new Error(`Backend process exited unexpectedly with code ${code}`));
        }
      });

      // Wait for backend to be ready (check health endpoint)
      let attempts = 0;
      const maxAttempts = 60; // 30 seconds total (60 * 500ms)
      const checkBackend = () => {
        attempts++;
        
        // Check if already resolved or rejected
        if (isResolved || isRejected) {
          return;
        }
        
        // Check if process exited
        if (processExited && exitCode !== 0) {
          isRejected = true;
          reject(new Error(`Backend process exited before becoming ready (exit code: ${exitCode})`));
          return;
        }
        
        if (attempts > maxAttempts) {
          if (!isResolved && !isRejected) {
            const error = new Error(`Backend server did not become ready after ${maxAttempts * 0.5} seconds`);
            console.error('❌ ' + error.message);
            if (backendProcess && !processExited) {
              backendProcess.kill();
              backendProcess = null;
            }
            isRejected = true;
            reject(error);
          }
          return;
        }

        const req = http.get('http://127.0.0.1:8000/api/health', (res) => {
          if (res.statusCode === 200 && !isResolved && !isRejected) {
            console.log('✅ Backend server is ready!');
            isResolved = true;
            resolve();
          } else if (!isResolved && !isRejected) {
            setTimeout(checkBackend, 500);
          }
        });
        
        req.on('error', (err) => {
          // Connection refused is expected until backend starts
          if (!isResolved && !isRejected) {
            if (attempts % 10 === 0) {
              console.log(`⏳ Waiting for backend... (attempt ${attempts}/${maxAttempts})`);
            }
            setTimeout(checkBackend, 500);
          }
        });
        
        req.setTimeout(2000, () => {
          req.destroy();
          setTimeout(checkBackend, 500);
        });
      };

      // Start checking after a short delay
      setTimeout(checkBackend, 1000);
    } catch (error) {
      console.error('❌ Error starting backend:', error);
      reject(error);
    }
  });
}

// Function to stop backend server
function stopBackendServer() {
  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }
}

function createWindow() {
  // Get icon path - try multiple locations
  let iconPath = null;
  const possibleIconPaths = [
    path.join(__dirname, '../build/icon.png'),
    path.join(__dirname, '../resources/icon.png'),
    process.resourcesPath ? path.join(process.resourcesPath, 'icon.png') : null,
    app.getAppPath() ? path.join(app.getAppPath(), 'build/icon.png') : null
  ].filter(p => p !== null);
  
  for (const testPath of possibleIconPaths) {
    try {
      if (fs.existsSync(testPath)) {
        iconPath = testPath;
        break;
      }
    } catch (e) {
      // Path doesn't exist, continue
    }
  }
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false // Allow loading from localhost in dev
    },
    icon: iconPath,
    title: 'Rename...arrr',
    show: false // Don't show until ready
  });

  // Load the React app
  if (isDev) {
    // Development: Load from Vite dev server
    const http = require('http');
    
    // Function to check if Vite server is ready
    const checkViteServer = () => {
      return new Promise((resolve) => {
        const req = http.get('http://localhost:5173', (res) => {
          resolve(res.statusCode === 200);
        });
        req.on('error', () => resolve(false));
        req.setTimeout(2000, () => {
          req.destroy();
          resolve(false);
        });
      });
    };

    // Function to wait for Vite and load
    const waitAndLoad = async (retries = 30) => {
      const isReady = await checkViteServer();
      
      if (isReady) {
        // Show window first
        mainWindow.show();
        
        // Open DevTools immediately for debugging
        mainWindow.webContents.openDevTools();
        
        // Load the URL (loadURL doesn't return a promise)
        const url = 'http://localhost:5173';
        mainWindow.loadURL(url);
      } else if (retries > 0) {
        // Wait 1 second and try again
        setTimeout(() => waitAndLoad(retries - 1), 1000);
      } else {
        console.error('❌ Vite dev server not available after 30 attempts');
        // Show window anyway with error message
        mainWindow.loadURL('http://localhost:5173').catch((err) => {
          console.error('Failed to load URL:', err);
          mainWindow.webContents.executeJavaScript(`
            document.body.innerHTML = '<div style="padding: 20px; font-family: Arial; background: #f0f0f0;"><h1 style="color: red;">Error</h1><p>Could not connect to Vite dev server at http://localhost:5173</p><p>Please make sure Vite is running.</p><p>Check the terminal for errors.</p></div>';
          `);
        });
        mainWindow.show();
        mainWindow.webContents.openDevTools();
      }
    };

    // Start waiting for Vite
    waitAndLoad();
    
    // Handle page load errors
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
      console.error('❌ Failed to load page:', {
        errorCode,
        errorDescription,
        validatedURL,
        errorCodes: {
          '-102': 'ERR_CONNECTION_REFUSED',
          '-105': 'ERR_NAME_NOT_RESOLVED',
          '-106': 'ERR_INTERNET_DISCONNECTED'
        }[errorCode.toString()]
      });
      
      // Show window even on error so user can see what's wrong
      mainWindow.show();
      mainWindow.webContents.openDevTools();
      
      // Retry loading
      if (errorCode === -106 || errorCode === -105 || errorCode === -102) {
        console.log('Retrying to load in 2 seconds...');
        setTimeout(() => {
          console.log('Retrying loadURL...');
          mainWindow.loadURL('http://localhost:5173');
        }, 2000);
      }
    });
    
    // Log console messages from renderer
    mainWindow.webContents.on('console-message', (event, level, message) => {
      console.log(`[Renderer ${level}]:`, message);
    });
    
    // Log when page starts loading
    mainWindow.webContents.on('did-start-loading', () => {
      console.log('🔄 Page started loading...');
    });
  } else {
    // Production: Load from built files
    // When packaged, files are in app.asar, __dirname points to app.asar/dist or app.asar/electron
    // We need to load from dist/index.html relative to app root
    const fs = require('fs');
    let indexPath;
    
    // Try different possible paths
    const possiblePaths = [
      path.join(__dirname, '..', 'dist', 'index.html'),  // From electron/main.js -> ../dist/index.html
      path.join(process.resourcesPath, 'app', 'dist', 'index.html'),  // Alternative path
      path.join(app.getAppPath(), 'dist', 'index.html'),  // Using app.getAppPath()
    ];
    
    // Find the first path that exists
    for (const testPath of possiblePaths) {
      console.log('Checking path:', testPath);
      try {
        if (fs.existsSync(testPath)) {
          indexPath = testPath;
          console.log('Found index.html at:', indexPath);
          break;
        }
      } catch (e) {
        console.log('Error checking path:', e.message);
      }
    }
    
    if (!indexPath) {
      console.error('Could not find index.html in any expected location');
      console.log('__dirname:', __dirname);
      console.log('process.resourcesPath:', process.resourcesPath);
      console.log('app.getAppPath():', app.getAppPath());
      mainWindow.show();
      mainWindow.webContents.executeJavaScript(`
        document.write('<html><body style="padding: 20px; font-family: Arial;"><h1 style="color: red;">Error</h1><p>Application files not found.</p><p>__dirname: ${__dirname}</p><p>Please reinstall the application.</p></body></html>');
      `);
      return;
    }
    
    console.log('Loading production app from:', indexPath);
    mainWindow.loadFile(indexPath).catch((err) => {
      console.error('Failed to load index.html:', err);
      mainWindow.show();
      mainWindow.webContents.executeJavaScript(`
        document.write('<html><body style="padding: 20px; font-family: Arial;"><h1 style="color: red;">Load Error</h1><p>${err.message}</p><p>Path: ${indexPath}</p></body></html>');
      `);
    });
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });
  }

  // Handle window close - minimize to tray if enabled
  mainWindow.on('close', (event) => {
    if (minimizeToTray && !appQuitting) {
      event.preventDefault();
      mainWindow.hide();
      
      // Show notification on first minimize (Windows only)
      if (tray && !tray.isDestroyed() && process.platform === 'win32') {
        try {
          tray.displayBalloon({
            title: 'Rename...arrr',
            content: 'Rename...arrr is running in the system tray. Click the tray icon to restore.',
            iconType: 'info'
          });
        } catch (e) {
          // displayBalloon may not be available on all platforms
          console.log('Balloon notification not available');
        }
      }
    } else {
      mainWindow = null;
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  
  // Add keyboard shortcuts for reload (F5 or Ctrl+R)
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown') {
      // F5 or Ctrl+R to reload
      if (input.key === 'F5' || (input.control && input.key === 'r')) {
        event.preventDefault();
        mainWindow.reload();
      }
      // Ctrl+Shift+R for hard reload
      if (input.control && input.shift && input.key === 'R') {
        event.preventDefault();
        mainWindow.webContents.reloadIgnoringCache();
      }
    }
  });
}

// IPC handlers
ipcMain.handle('dialog:openFile', async (event, options) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Media Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpg', 'mpeg', 'ts', 'm2ts', 'mp3', 'flac', 'wav', 'aac', 'ogg', 'm4a', 'wma', 'opus'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    ...options
  });
  
  if (result.canceled) {
    return { canceled: true, filePaths: [] };
  }
  
  return {
    canceled: false,
    filePaths: result.filePaths
  };
});

// Reload window handler
ipcMain.handle('window:reload', async () => {
  if (mainWindow) {
    mainWindow.reload();
    return { success: true };
  }
  return { success: false };
});

// Autostart handler
ipcMain.handle('autostart:set', async (event, enabled) => {
  try {
    updateAutostart(enabled);
    const config = loadConfig();
    config.autostart = enabled;
    saveConfig(config);
    return { success: true };
  } catch (error) {
    console.error('Error setting autostart:', error);
    return { success: false, error: error.message };
  }
});

// Minimize to tray handler
ipcMain.handle('tray:setMinimizeToTray', async (event, enabled) => {
  try {
    minimizeToTray = enabled;
    const config = loadConfig();
    config.minimize_to_tray = enabled;
    saveConfig(config);
    
    // Create/destroy tray based on setting
    if (enabled && !tray) {
      createTray();
    } else if (!enabled && tray && !tray.isDestroyed()) {
      tray.destroy();
      tray = null;
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error setting minimize to tray:', error);
    return { success: false, error: error.message };
  }
});

// Open external URL handler
ipcMain.handle('shell:openExternal', async (event, url) => {
  try {
    await shell.openExternal(url);
    return { success: true };
  } catch (error) {
    console.error('Error opening external URL:', error);
    return { success: false, error: error.message };
  }
});

// Open file path with default application handler
ipcMain.handle('shell:openPath', async (event, filePath) => {
  console.log('=== shell:openPath DEBUG ===');
  console.log('Original path:', filePath);
  console.log('Path type:', typeof filePath);
  console.log('Platform:', process.platform);
  
  try {
    // Normalize path for Windows
    let normalizedPath = filePath;
    if (process.platform === 'win32') {
      // Replace forward slashes with backslashes (but preserve UNC paths and URLs)
      if (!normalizedPath.startsWith('\\\\') && !normalizedPath.startsWith('http://') && !normalizedPath.startsWith('https://')) {
        normalizedPath = normalizedPath.replace(/\//g, '\\');
      }
    }
    
    console.log('Normalized path:', normalizedPath);
    
    // Check if file exists first
    if (!fs.existsSync(normalizedPath)) {
      console.error('File does not exist:', normalizedPath);
      return { success: false, error: `File not found: ${normalizedPath}` };
    }
    
    // Check if it's actually a file (not a directory)
    const stats = fs.statSync(normalizedPath);
    if (!stats.isFile()) {
      console.error('Path is not a file:', normalizedPath);
      return { success: false, error: `Path is not a file: ${normalizedPath}` };
    }
    
    console.log('File exists and is valid, opening with default application...');
    const result = await shell.openPath(normalizedPath);
    // shell.openPath returns an empty string on success, or an error message on failure
    if (result === '') {
      console.log('✅ File opened successfully with default application');
      console.log('Note: If the media player shows "Cannot render", this is a codec/format issue, not a path issue.');
      return { success: true };
    } else {
      console.error('❌ Error opening file:', result);
      return { success: false, error: result };
    }
  } catch (error) {
    console.error('❌ Exception opening file path:', error);
    console.error('Error stack:', error.stack);
    return { success: false, error: error.message };
  } finally {
    console.log('======================');
  }
});

// Check if file exists handler
ipcMain.handle('fs:fileExists', async (event, filePath) => {
  try {
    let normalizedPath = filePath;
    if (process.platform === 'win32') {
      if (!normalizedPath.startsWith('\\\\') && !normalizedPath.startsWith('http://') && !normalizedPath.startsWith('https://')) {
        normalizedPath = normalizedPath.replace(/\//g, '\\');
      }
    }
    
    if (!fs.existsSync(normalizedPath)) {
      return { exists: false, isFile: false };
    }
    
    const stats = fs.statSync(normalizedPath);
    return { exists: true, isFile: stats.isFile(), isDirectory: stats.isDirectory() };
  } catch (error) {
    console.error('Error checking file existence:', error);
    return { exists: false, isFile: false, error: error.message };
  }
});

console.log('IPC handlers registered, including shell:openPath and fs:fileExists');

// Wait for Electron to be ready
app.whenReady().then(async () => {
  console.log('🚀 Electron app is ready');
  console.log('isDev:', isDev);
  console.log('app.isPackaged:', app.isPackaged);
  console.log('process.resourcesPath:', process.resourcesPath);
  console.log('__dirname:', __dirname);
  
  // Load config and apply settings
  const config = loadConfig();
  minimizeToTray = config.minimize_to_tray || false;
  
  // Apply autostart setting (will be managed by IPC, but check on startup)
  if (config.autostart) {
    updateAutostart(true);
  }
  
  // Create tray if minimize to tray is enabled
  if (minimizeToTray) {
    createTray();
  }
  
  // Start backend server first (in production)
  if (!isDev) {
    try {
      console.log('🚀 Starting backend server...');
      await startBackendServer();
      console.log('✅ Backend server started successfully');
    } catch (error) {
      console.error('❌ Failed to start backend server:', error);
      const errorMessage = `Failed to start backend server:\n\n${error.message}\n\nThe application will continue, but API features will not work.\n\nPlease check:\n- Backend executable exists in resources folder\n- Port 8000 is not in use\n- Antivirus is not blocking the backend`;
      dialog.showErrorBox('Backend Error', errorMessage);
      // Still create window so user can see the error in the UI
      // The frontend will show connection errors which is expected
    }
  }
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}).catch((err) => {
  console.error('Error in app.whenReady():', err);
});

// Track if app is quitting (to distinguish from minimize)
let appQuitting = false;

app.on('before-quit', () => {
  console.log('App is quitting');
  appQuitting = true;
  stopBackendServer();
  if (tray && !tray.isDestroyed()) {
    tray.destroy();
  }
});

// Log app events
app.on('window-all-closed', () => {
  console.log('All windows closed');
  if (!minimizeToTray || appQuitting) {
    stopBackendServer();
    if (process.platform !== 'darwin') {
      app.quit();
    }
  }
});

// Cleanup on exit
process.on('exit', () => {
  stopBackendServer();
});

