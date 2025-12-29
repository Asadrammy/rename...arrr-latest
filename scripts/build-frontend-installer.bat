@echo off
REM Build script for frontend installer using electron-builder

echo ====================================
echo Building Frontend Installer
echo ====================================

cd /d "%~dp0.."

REM Check if backend EXE exists
if not exist "backend\dist\backend-server.exe" (
    echo ERROR: backend-server.exe not found!
    echo Please run scripts\build-backend-exe.bat first
    pause
    exit /b 1
)

REM Build frontend
echo.
echo Building frontend (Vite)...
cd frontend
call npm run build
if errorlevel 1 (
    echo ERROR: Failed to build frontend
    pause
    exit /b 1
)

REM Create installer
echo.
echo Creating installer...
call npm run package
if errorlevel 1 (
    echo ERROR: Failed to create installer
    pause
    exit /b 1
)

echo.
echo ====================================
echo Frontend installer built successfully!
echo Location: frontend\dist-installer\
echo ====================================
pause














