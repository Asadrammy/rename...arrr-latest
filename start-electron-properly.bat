@echo off
echo ========================================
echo   Starting Rename...arrr Electron App
echo ========================================
echo.

REM Check if backend is running
echo Checking backend server...
curl -s http://127.0.0.1:8000/api/health >nul 2>&1
if errorlevel 1 (
    echo [WARNING] Backend server not detected at http://127.0.0.1:8000
    echo Please start backend server in another terminal:
    echo   cd backend
    echo   python app.py
    echo.
) else (
    echo [OK] Backend server is running
    echo.
)

REM Kill any existing Electron processes
echo Cleaning up any existing Electron processes...
taskkill /F /IM electron.exe >nul 2>&1
timeout /t 1 /nobreak >nul

REM Start Vite dev server in background
echo Starting Vite dev server...
cd frontend
start /B npm run dev:react

REM Wait for Vite to be ready
echo Waiting for Vite dev server to be ready...
:wait_vite
timeout /t 2 /nobreak >nul
curl -s http://localhost:5173 >nul 2>&1
if errorlevel 1 (
    echo Still waiting for Vite...
    goto wait_vite
)

echo [OK] Vite dev server is ready!
echo.

REM Start Electron
echo Starting Electron...
npm run electron

pause

