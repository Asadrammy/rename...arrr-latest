@echo off
REM Build script for backend installer using NSIS

echo ====================================
echo Building Backend Installer
echo ====================================

cd /d "%~dp0"

REM Check if backend EXE exists
if not exist "..\backend\dist\backend-server.exe" (
    echo ERROR: backend-server.exe not found!
    echo Please run scripts\build-backend-exe.bat first
    pause
    exit /b 1
)

REM Check if NSIS is installed
where makensis >nul 2>&1
if errorlevel 1 (
    echo ERROR: NSIS (makensis) not found!
    echo Please install NSIS from https://nsis.sourceforge.io/
    echo Make sure to add it to your PATH
    pause
    exit /b 1
)

REM Create output directory
if not exist "..\backend\dist-installer" mkdir "..\backend\dist-installer"

REM Build installer
echo.
echo Creating NSIS installer...
makensis build-backend-installer.nsi

if errorlevel 1 (
    echo.
    echo ERROR: Failed to build backend installer
    pause
    exit /b 1
)

echo.
echo ====================================
echo Backend installer built successfully!
echo Location: backend\dist-installer\Renamearrr-Backend-Setup.exe
echo ====================================
pause










