# Unified Installer Guide

This guide explains how to build a single installer that includes both the frontend and backend of Rename...arrr.

## Quick Start

To build the unified installer (recommended for distribution):

```bash
npm run build:unified-installer
```

Or directly:

```bash
scripts\build-unified-installer.bat
```

## What's Included

The unified installer includes:

1. **Frontend**: Electron + React application
2. **Backend**: `backend-server.exe` (Python backend packaged as executable)

## Build Process

The unified installer build process:

1. **Builds the backend EXE** using PyInstaller
   - Output: `backend\dist\backend-server.exe`

2. **Builds the frontend** using Vite
   - Output: `frontend\dist\`

3. **Creates the installer** using electron-builder
   - Output: `frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe`
   - The backend EXE is automatically included as an extra resource

## Requirements

Before building, ensure you have:

- **Python** (with pip)
- **PyInstaller** (will be installed automatically if missing)
- **Node.js** and **npm**
- **Backend dependencies** (installed via `pip install -r backend/requirements.txt`)
- **Frontend dependencies** (installed via `npm install` in frontend directory)

## Installation

After building, the installer will be located at:

```
frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe
```

Users can run this installer to install both frontend and backend together. The Electron app will automatically start the backend server when launched.

## How It Works

The backend is included in the installer via the `electron-builder.yml` configuration:

```yaml
extraResources:
  - from: "../backend/dist/backend-server.exe"
    to: "backend-server.exe"
```

When the Electron app starts in production mode, it automatically:
1. Locates the `backend-server.exe` in the resources folder
2. Spawns it as a child process
3. Waits for it to be ready before showing the UI

See `frontend/electron/main.js` for the implementation details.

## Troubleshooting

### Backend EXE not found
- Ensure `build-backend-exe.bat` runs successfully first
- Check that `backend\dist\backend-server.exe` exists

### Frontend build fails
- Run `npm install` in the `frontend` directory
- Check for any build errors in the console

### Installer creation fails
- Ensure electron-builder is installed: `npm install -g electron-builder`
- Check that all required files are present

## Alternative: Separate Installers

If you need separate installers:

- **Backend only**: `npm run build:backend-installer`
- **Frontend only**: `npm run build:frontend-installer` (still includes backend via extraResources)

The unified installer is recommended for end users as it provides a single installation experience.

