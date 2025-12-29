@echo off
REM Build script for unified installer (Frontend + Backend)
REM This creates a single installer that includes both frontend and backend

echo ====================================
echo Building Unified Installer
echo (Frontend + Backend)
echo ====================================
echo.

cd /d "%~dp0.."

REM Step 1: Build backend EXE
echo [1/3] Building backend EXE...
call "%~dp0build-backend-exe.bat"
if errorlevel 1 (
    echo.
    echo ERROR: Backend build failed!
    pause
    exit /b 1
)

REM Ensure we're back in project root (build-backend-exe.bat changes to backend/)
cd /d "%~dp0.."

REM Verify backend EXE exists
if not exist "backend\dist\backend-server.exe" (
    echo.
    echo ERROR: backend-server.exe not found after build!
    echo Expected location: backend\dist\backend-server.exe
    echo Current directory: %CD%
    pause
    exit /b 1
)

echo.
echo [2/3] Building frontend (Vite)...
cd frontend
call npm run build
if errorlevel 1 (
    echo.
    echo ERROR: Failed to build frontend
    cd ..
    pause
    exit /b 1
)

echo.
echo [3/3] Creating unified installer (includes frontend + backend)...
call npm run package
if errorlevel 1 (
    echo.
    echo ERROR: Failed to create installer
    cd ..
    pause
    exit /b 1
)

cd ..

echo.
echo ====================================
echo Unified installer built successfully!
echo ====================================
echo.
echo The installer includes:
echo   - Frontend (Electron + React)
echo   - Backend (backend-server.exe)
echo.
echo Installer location: frontend\dist-installer\Rename...arrr-Setup-*.exe
echo.
echo You can now distribute this single installer to users.
echo.
pause

