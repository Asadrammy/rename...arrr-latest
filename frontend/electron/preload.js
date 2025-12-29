/**
 * Electron preload script
 * Provides safe bridge between renderer and main process
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process
// to use the API endpoints
contextBridge.exposeInMainWorld('electronAPI', {
  // Add any Electron-specific APIs here if needed
  platform: process.platform,
  versions: process.versions,
  
  // File dialog API
  showOpenDialog: (options) => ipcRenderer.invoke('dialog:openFile', options),
  
  // Reload window
  reload: () => ipcRenderer.invoke('window:reload'),
  
  // Autostart
  setAutostart: (enabled) => ipcRenderer.invoke('autostart:set', enabled),
  
  // Minimize to tray
  setMinimizeToTray: (enabled) => ipcRenderer.invoke('tray:setMinimizeToTray', enabled),
  
  // Check if we're in Electron
  isElectron: true,
  
  // Open external URL
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  
  // Open file path with default application
  openPath: (filePath) => ipcRenderer.invoke('shell:openPath', filePath),
  
  // Check if file exists
  fileExists: (filePath) => ipcRenderer.invoke('fs:fileExists', filePath)
});

