@echo off
REM Build script for backend EXE using PyInstaller

echo ====================================
echo Building Backend EXE
echo ====================================

cd /d "%~dp0..\backend"

REM Check if PyInstaller is installed
python -m pip show pyinstaller >nul 2>&1
if errorlevel 1 (
    echo PyInstaller not found. Installing...
    pip install pyinstaller
)

REM Check if requirements are installed
echo Checking dependencies...
pip install -q -r requirements.txt

REM Build the EXE
echo.
echo Building backend-server.exe...
pyinstaller backend-server.spec --clean

if errorlevel 1 (
    echo.
    echo ERROR: Failed to build backend-server.exe
    pause
    exit /b 1
)

echo.
echo ====================================
echo Backend EXE built successfully!
echo Location: backend\dist\backend-server.exe
echo ====================================
pause














