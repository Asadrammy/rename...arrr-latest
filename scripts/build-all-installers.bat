@echo off
REM Build script for both backend EXE and frontend installer

echo ====================================
echo Building All Installers
echo ====================================
echo.

REM Step 1: Build backend EXE
echo [1/2] Building backend EXE...
call "%~dp0build-backend-exe.bat"
if errorlevel 1 (
    echo.
    echo ERROR: Backend build failed!
    pause
    exit /b 1
)

echo.
echo [2/2] Building frontend installer...
call "%~dp0build-frontend-installer.bat"
if errorlevel 1 (
    echo.
    echo ERROR: Frontend installer build failed!
    pause
    exit /b 1
)

echo.
echo ====================================
echo All installers built successfully!
echo ====================================
echo.
echo Backend EXE: backend\dist\backend-server.exe
echo Frontend Installer: frontend\dist-installer\
echo.
pause














