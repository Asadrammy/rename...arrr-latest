# Installer Build Guide

This guide explains how to create Windows installers for both the frontend and backend of Rename...arrr.

## Overview

The project has two installers:

1. **Frontend Installer** - Electron app with bundled backend (recommended)
   - Includes both frontend and backend
   - Backend starts automatically when the app launches
   - Created using `electron-builder`

2. **Backend Installer** - Standalone backend server
   - For users who want to run the backend separately
   - Created using NSIS (Nullsoft Scriptable Install System)

## Prerequisites

### For Frontend Installer
- Node.js 18+ and npm
- All frontend dependencies installed (`npm run install-frontend`)
- Backend EXE must be built first (`npm run build:backend-exe`)

### For Backend Installer
- Python 3.8+ with pip
- PyInstaller (`pip install pyinstaller`)
- NSIS (Nullsoft Scriptable Install System) - Download from https://nsis.sourceforge.io/
  - Make sure `makensis.exe` is in your PATH
- Backend EXE must be built first (`npm run build:backend-exe`)

## Building Installers

### Option 1: Build Everything (Recommended)

This builds both backend EXE and frontend installer:

```bash
npm run build:all-installers
```

Or use the batch file directly:
```bash
scripts\build-all-installers.bat
```

### Option 2: Build Separately

#### Step 1: Build Backend EXE

```bash
npm run build:backend-exe
```

Or:
```bash
scripts\build-backend-exe.bat
```

This creates: `backend\dist\backend-server.exe`

#### Step 2: Build Frontend Installer

```bash
npm run build:frontend-installer
```

Or:
```bash
scripts\build-frontend-installer.bat
```

This creates: `frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe`

#### Step 3: Build Backend Installer (Optional)

```bash
npm run build:backend-installer
```

Or:
```bash
scripts\build-backend-installer.bat
```

This creates: `backend\dist-installer\Renamearrr-Backend-Setup.exe`

## Installer Details

### Frontend Installer (Electron)

- **Output**: `frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe`
- **Type**: NSIS installer (created by electron-builder)
- **Includes**:
  - Electron app with React frontend
  - Backend server executable (bundled)
  - All required resources

**Features**:
- Installs to `%ProgramFiles%\Rename...arrr\` (typically `C:\Program Files\Rename...arrr\`)
- Creates desktop and Start Menu shortcuts
- Backend starts automatically when app launches
- Uninstaller included

**Configuration**: See `frontend/electron-builder.yml`

### Backend Installer (Standalone)

- **Output**: `backend\dist-installer\Renamearrr-Backend-Setup.exe`
- **Type**: NSIS installer
- **Includes**:
  - `backend-server.exe` (standalone executable)

**Features**:
- Installs to `%ProgramFiles%\Renamearrr\Backend\`
- Optional desktop shortcut
- Optional Start Menu shortcuts
- Uninstaller included

**Configuration**: See `scripts/build-backend-installer.nsi`

## Manual Build Steps

If you prefer to build manually:

### Backend EXE (PyInstaller)

```bash
cd backend
pip install pyinstaller
pip install -r requirements.txt
pyinstaller backend-server.spec --clean
```

The EXE will be at: `backend\dist\backend-server.exe`

### Frontend Installer (Electron Builder)

```bash
cd frontend
npm run build          # Build React app
npm run package        # Create installer with electron-builder
```

The installer will be at: `frontend\dist-installer\`

### Backend Installer (NSIS)

```bash
cd scripts
makensis build-backend-installer.nsi
```

The installer will be at: `backend\dist-installer\`

## Troubleshooting

### Backend EXE Build Fails

- Ensure all Python dependencies are installed: `pip install -r requirements.txt`
- Check that PyInstaller is installed: `pip install pyinstaller`
- Verify `server_main.py` exists in the backend directory

### Frontend Installer Build Fails

- Ensure backend EXE exists: `backend\dist\backend-server.exe`
- Build frontend first: `cd frontend && npm run build`
- Check that `electron-builder` is installed: `npm list electron-builder`

### Backend Installer Build Fails

- Ensure NSIS is installed and `makensis` is in PATH
- Verify backend EXE exists: `backend\dist\backend-server.exe`
- Check NSIS script syntax: `scripts\build-backend-installer.nsi`

### Backend Doesn't Start in Production

- Verify `backend-server.exe` is bundled in the installer
- Check that Electron main.js has the correct path to backend executable
- Review console logs for backend startup errors

## Distribution

### Frontend Installer (Recommended for End Users)
- Single installer file
- Everything bundled
- Easiest to use

### Separate Installers (For Advanced Users)
- Frontend installer: `frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe`
- Backend installer: `backend\dist-installer\Renamearrr-Backend-Setup.exe`

Users would need to:
1. Install backend first
2. Install frontend
3. Configure frontend to connect to backend (if running separately)

## Notes

- The frontend installer automatically bundles the backend, so users don't need to install them separately
- The standalone backend installer is useful for server deployments or CLI-only usage
- All installers require administrator privileges on Windows
- The installers are configured for x64 (64-bit) Windows














