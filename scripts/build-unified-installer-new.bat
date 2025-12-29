@echo off
REM ============================================================
REM Unified Installer Build Script
REM Creates a single EXE installer for both Frontend and Backend
REM ============================================================

setlocal enabledelayedexpansion

echo.
echo ============================================================
echo   Building Unified Installer (Frontend + Backend)
echo ============================================================
echo.

REM Get the project root directory (parent of scripts folder)
set "PROJECT_ROOT=%~dp0.."
cd /d "%PROJECT_ROOT%"

REM Set paths
set "BACKEND_DIR=%PROJECT_ROOT%\backend"
set "FRONTEND_DIR=%PROJECT_ROOT%\frontend"
set "SCRIPTS_DIR=%PROJECT_ROOT%\scripts"

echo Project Root: %PROJECT_ROOT%
echo Backend Dir: %BACKEND_DIR%
echo Frontend Dir: %FRONTEND_DIR%
echo.

REM ============================================================
REM Step 1: Check Prerequisites
REM ============================================================
echo [Step 1/5] Checking prerequisites...
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://www.python.org/
    pause
    exit /b 1
)
echo [OK] Python found

REM Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js found

REM Check npm
npm --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm is not installed or not in PATH
    pause
    exit /b 1
)
echo [OK] npm found
echo.

REM ============================================================
REM Step 2: Install/Check Backend Dependencies
REM ============================================================
echo [Step 2/5] Setting up backend dependencies...
echo.

cd /d "%BACKEND_DIR%"

REM Check if requirements.txt exists
if not exist "requirements.txt" (
    echo ERROR: requirements.txt not found in backend directory
    pause
    exit /b 1
)

REM Install backend dependencies
echo Installing Python dependencies...
pip install -q -r requirements.txt
if errorlevel 1 (
    echo ERROR: Failed to install backend dependencies
    pause
    exit /b 1
)

REM Check if PyInstaller is installed
python -m pip show pyinstaller >nul 2>&1
if errorlevel 1 (
    echo PyInstaller not found. Installing...
    pip install pyinstaller
    if errorlevel 1 (
        echo ERROR: Failed to install PyInstaller
        pause
        exit /b 1
    )
)
echo [OK] Backend dependencies ready
echo.

REM ============================================================
REM Step 3: Build Backend EXE
REM ============================================================
echo [Step 3/5] Building backend executable...
echo.

REM Check if backend-server.spec exists
if not exist "backend-server.spec" (
    echo ERROR: backend-server.spec not found
    pause
    exit /b 1
)

REM Clean previous build
if exist "dist\backend-server.exe" (
    echo Cleaning previous backend build...
    rmdir /s /q dist 2>nul
    rmdir /s /q build 2>nul
)

REM Build the EXE
echo Building backend-server.exe with PyInstaller...
pyinstaller backend-server.spec --clean --noconfirm
if errorlevel 1 (
    echo.
    echo ERROR: Failed to build backend-server.exe
    pause
    exit /b 1
)

REM Verify backend EXE was created
if not exist "dist\backend-server.exe" (
    echo.
    echo ERROR: backend-server.exe was not created
    echo Expected location: %BACKEND_DIR%\dist\backend-server.exe
    pause
    exit /b 1
)

echo [OK] Backend executable built: dist\backend-server.exe
echo.

REM ============================================================
REM Step 4: Install/Check Frontend Dependencies
REM ============================================================
echo [Step 4/5] Setting up frontend dependencies...
echo.

cd /d "%FRONTEND_DIR%"

REM Check if package.json exists
if not exist "package.json" (
    echo ERROR: package.json not found in frontend directory
    pause
    exit /b 1
)

REM Install frontend dependencies
echo Installing Node.js dependencies...
call npm ci --loglevel=warn
if errorlevel 1 (
    echo WARNING: npm ci failed, trying npm install...
    call npm install --loglevel=warn
    if errorlevel 1 (
        echo ERROR: Failed to install frontend dependencies
        pause
        exit /b 1
    )
)
echo [OK] Frontend dependencies ready
echo.

REM ============================================================
REM Step 5: Build Frontend and Create Installer
REM ============================================================
echo [Step 5/5] Building frontend and creating installer...
echo.

REM Verify backend EXE exists before building frontend
cd /d "%PROJECT_ROOT%"
if not exist "%BACKEND_DIR%\dist\backend-server.exe" (
    echo ERROR: Backend EXE not found. Cannot proceed with installer.
    echo Expected: %BACKEND_DIR%\dist\backend-server.exe
    pause
    exit /b 1
)

cd /d "%FRONTEND_DIR%"

REM Build frontend with Vite
echo Building frontend (Vite)...
call npm run build
if errorlevel 1 (
    echo.
    echo ERROR: Failed to build frontend
    pause
    exit /b 1
)

REM Verify dist folder was created
if not exist "dist\index.html" (
    echo ERROR: Frontend build failed - dist\index.html not found
    pause
    exit /b 1
)
echo [OK] Frontend built successfully

REM Create installer with electron-builder
echo.
echo Creating unified installer (this may take a few minutes)...
call npm run package
if errorlevel 1 (
    echo.
    echo ERROR: Failed to create installer
    pause
    exit /b 1
)

REM ============================================================
REM Success - Show Results
REM ============================================================
cd /d "%PROJECT_ROOT%"

echo.
echo ============================================================
echo   Build Complete!
echo ============================================================
echo.
echo The unified installer includes:
echo   - Frontend (Electron + React)
echo   - Backend (backend-server.exe)
echo.
echo Installer location:
for %%F in ("%FRONTEND_DIR%\dist-installer\Rename...arrr-Setup-*.exe") do (
    echo   %%F
    echo.
    echo File size: 
    for %%A in ("%%F") do echo   %%~zA bytes
)
echo.
echo You can now distribute this single installer to users.
echo The installer will install both frontend and backend together.
echo.
pause





