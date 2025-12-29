@echo off
echo ========================================
echo   Starting Rename...arrr Development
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
    echo Starting frontend anyway...
) else (
    echo [OK] Backend server is running
    echo.
)

REM Start frontend with Electron
echo Starting frontend (Vite + Electron)...
echo.
cd frontend
call npm start

pause














