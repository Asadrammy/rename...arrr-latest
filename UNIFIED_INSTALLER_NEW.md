# Unified Installer - New Build Script

This guide explains how to build a single EXE installer that includes both the frontend and backend of Rename...arrr.

## Quick Start

To build the unified installer:

```bash
npm run build:unified-installer-new
```

Or run the script directly:

```bash
scripts\build-unified-installer-new.bat
```

## What This Script Does

The new unified installer script performs the following steps:

1. **Checks Prerequisites**
   - Verifies Python 3.8+ is installed
   - Verifies Node.js 18+ and npm are installed

2. **Sets Up Backend**
   - Installs Python dependencies from `backend/requirements.txt`
   - Installs PyInstaller if not already installed
   - Builds `backend-server.exe` using PyInstaller

3. **Sets Up Frontend**
   - Installs Node.js dependencies from `frontend/package.json`
   - Builds the React frontend using Vite

4. **Creates Installer**
   - Packages everything using electron-builder
   - Creates a single NSIS installer (`.exe` file)
   - Includes both frontend (Electron app) and backend (backend-server.exe)

## Output

After a successful build, the installer will be located at:

```
frontend\dist-installer\Rename...arrr-Setup-1.0.0.exe
```

## Requirements

Before building, ensure you have:

- **Python 3.8+** with pip
- **Node.js 18+** and npm
- **Internet connection** (for downloading dependencies)

The script will automatically:
- Install missing Python packages
- Install missing Node.js packages
- Install PyInstaller if needed

## What's Included in the Installer

The unified installer includes:

1. **Frontend**: Complete Electron + React application
   - All frontend assets and resources
   - Electron runtime

2. **Backend**: Python backend packaged as executable
   - `backend-server.exe` (includes all Python dependencies)
   - Automatically started when the Electron app launches

## Installation Process

When users run the installer:

1. They can choose the installation directory
2. Desktop and Start Menu shortcuts are created
3. The application can be launched immediately after installation
4. The backend server starts automatically when the app launches

## Differences from Previous Scripts

This new script:

- ✅ **Self-contained**: Does not depend on other build scripts
- ✅ **Comprehensive**: Checks prerequisites and installs dependencies automatically
- ✅ **Clear output**: Provides detailed progress information
- ✅ **Error handling**: Stops on errors with clear messages
- ✅ **Clean builds**: Removes previous build artifacts before building

## Troubleshooting

### Python not found
- Install Python from https://www.python.org/
- Make sure Python is added to your system PATH

### Node.js not found
- Install Node.js from https://nodejs.org/
- Make sure Node.js is added to your system PATH

### Build fails
- Check that all dependencies are installed correctly
- Ensure you have write permissions in the project directory
- Check the error messages for specific issues

### Backend EXE not found
- The script should build it automatically
- If it fails, check that `backend/backend-server.spec` exists
- Verify that all Python dependencies are installed

### Frontend build fails
- Ensure Node.js dependencies are installed: `cd frontend && npm install`
- Check that Vite is working: `cd frontend && npm run build`

## Notes

- The build process may take several minutes
- The installer file will be quite large (includes all dependencies)
- First-time builds will take longer due to dependency installation





