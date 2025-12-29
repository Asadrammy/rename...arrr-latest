# Build Scripts

This directory contains scripts for building installers for Rename...arrr.

## Quick Start

Build unified installer (recommended - includes both frontend and backend):
```bash
build-unified-installer.bat
```

Or use npm:
```bash
npm run build:unified-installer
```

Build everything separately:
```bash
build-all-installers.bat
```

Or use npm:
```bash
npm run build:all-installers
```

## Scripts

### `build-backend-exe.bat`
Builds the backend server executable using PyInstaller.
- **Output**: `backend\dist\backend-server.exe`
- **Requirements**: Python, PyInstaller, backend dependencies

### `build-frontend-installer.bat`
Builds the frontend installer using electron-builder.
- **Output**: `frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe`
- **Requirements**: Backend EXE must exist first
- **Includes**: Frontend + Backend (bundled)

### `build-backend-installer.bat`
Builds a standalone backend installer using NSIS.
- **Output**: `backend\dist-installer\Renamearrr-Backend-Setup.exe`
- **Requirements**: NSIS (makensis), Backend EXE must exist first

### `build-unified-installer.bat` ⭐ RECOMMENDED
Builds a single installer that includes both frontend and backend.
- **Output**: `frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe`
- **Includes**: Frontend (Electron + React) + Backend (backend-server.exe)
- **Requirements**: Python, PyInstaller, Node.js, npm, electron-builder
- **Use this for**: End-user distribution (single installer with everything)

### `build-all-installers.bat`
Builds everything in the correct order.
- Runs `build-backend-exe.bat` first
- Then runs `build-frontend-installer.bat`

### `build-backend-installer.nsi`
NSIS script for the standalone backend installer.
- Used by `build-backend-installer.bat`
- Edit this file to customize the installer

## Notes

- All scripts pause at the end so you can see the output
- Check the main documentation: `docs\INSTALLER_BUILD_GUIDE.md`
- **Unified installer** (`build-unified-installer.bat`) is recommended for end users - it includes everything in one package
- Frontend installer automatically bundles the backend via electron-builder extraResources
- Backend installer is optional (for standalone server deployments)
- The unified installer will automatically start the backend server when the Electron app launches








