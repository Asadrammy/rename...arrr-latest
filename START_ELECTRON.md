# Starting Electron App - Quick Guide

## 🚀 Quick Start

### Method 1: Using npm start (Recommended)
```bash
cd frontend
npm start
```
This automatically starts:
- ✅ Vite dev server (React frontend) on `http://localhost:5173`
- ✅ Electron app (waits for Vite to be ready, then opens Electron window)

### Method 2: Using start-dev.bat (Windows)
```bash
.\start-dev.bat
```
This script checks if backend is running and starts the frontend.

### Method 3: Manual Start (If needed)
```bash
# Terminal 1: Start Vite dev server
cd frontend
npm run dev:react

# Terminal 2: Start Electron (after Vite is ready)
cd frontend
npm run electron
```

---

## 📋 Prerequisites

### 1. Backend Server Must Be Running
```bash
cd backend
python app.py
```
**Verify:** Backend should be running on `http://127.0.0.1:8000`

### 2. Node Modules Installed
```bash
cd frontend
npm install
```

---

## ✅ What Should Happen

1. **Vite Dev Server Starts**
   - Runs on `http://localhost:5173`
   - Hot reload enabled for React development

2. **Electron Window Opens**
   - Waits for Vite server to be ready (checks every second, up to 30 seconds)
   - Opens Electron window
   - DevTools opens automatically (for debugging)
   - Loads React app from Vite dev server

3. **App Displays**
   - You should see the Rename...arrr interface
   - Connection status should show "Connected ✓" if backend is running

---

## 🔧 Configuration

### Electron Window Settings
- **Window Size:** 1200x800 (min: 800x600)
- **Title:** "Rename...arrr"
- **DevTools:** Opens automatically in development mode
- **Hot Reload:** Enabled (F5 or Ctrl+R to reload)

### Development Features
- **Auto-reload:** React changes hot-reload automatically
- **DevTools:** Press F12 or use Ctrl+Shift+I
- **Hard Reload:** Ctrl+Shift+R (reload ignoring cache)

---

## 🐛 Troubleshooting

### Problem: Electron window doesn't open
**Solution:**
- Check terminal for errors
- Verify Vite dev server is running on port 5173
- Check if port 5173 is already in use

### Problem: "Cannot connect to backend"
**Solution:**
- Make sure backend is running: `cd backend && python app.py`
- Check backend is on `http://127.0.0.1:8000`
- Verify no firewall blocking port 8000

### Problem: White screen or loading forever
**Solution:**
- Check browser console (DevTools)
- Check terminal for Vite/Electron errors
- Try hard reload: Ctrl+Shift+R
- Restart both Vite and Electron

### Problem: Port 5173 already in use
**Solution:**
```bash
# Find and kill process using port 5173
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Or change Vite port in vite.config.js
```

---

## 📝 Notes

- **Development Mode:** Electron loads from Vite dev server (hot reload)
- **Production Mode:** Electron loads from `dist/index.html` (built files)
- **Auto-restart:** Changes to `electron/main.js` require restarting Electron
- **React Changes:** Hot reload works automatically for React components

---

## 🎯 Testing Milestone 2

Once Electron is running:

1. **Open Library Manager Tab**
   - Click "Library Manager" tab
   
2. **Enter Test Library Path**
   ```
   D:\projects\rename\rename...arrr\test-library
   ```

3. **Scan Library**
   - Click "Scan Library" button
   - Verify files appear in table

See `docs/MILESTONE2_TESTING_GUIDE.md` for complete testing instructions.

---

**Happy Development! 🚀**














