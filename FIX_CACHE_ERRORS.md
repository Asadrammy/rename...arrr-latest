# Fixing Cache Errors

The errors you're seeing are likely from cached/hot-reload issues. Here's how to fix them:

## Quick Fix Steps

### 1. Clear Browser/Electron Cache
```bash
# Stop the frontend server (Ctrl+C)
# Then restart:
cd frontend
npm start
```

### 2. Hard Refresh in Electron
- Press `Ctrl+Shift+R` or `F5` to hard refresh
- Or close and reopen the Electron window

### 3. Clear Node Modules Cache (if needed)
```bash
cd frontend
rm -rf node_modules/.vite
# Or on Windows:
rmdir /s /q node_modules\.vite
npm start
```

### 4. Full Clean Restart
```bash
# Terminal 1: Backend
cd backend
python app.py

# Terminal 2: Frontend (after clearing cache)
cd frontend
# Clear Vite cache
rm -rf node_modules/.vite  # Linux/Mac
# OR
rmdir /s /q node_modules\.vite  # Windows

# Restart
npm start
```

## About the Errors

### Error 1: `logoImage is not defined`
- **Cause**: This reference doesn't exist in the current code
- **Fix**: Clear cache and restart (see above)
- **Status**: Code is correct, this is a cache issue

### Error 2: `filteredFiles is not defined`
- **Cause**: Variable was renamed to `filteredAndSortedFiles` but cache has old version
- **Fix**: Clear cache and restart (see above)
- **Status**: Code is correct, this is a cache issue

### Error 3: `ERR_CONNECTION_REFUSED`
- **Cause**: Backend server is not running
- **Fix**: Start backend server:
  ```bash
  cd backend
  python app.py
  ```
- **Status**: Expected if backend isn't running

## Verification

After clearing cache and restarting, you should see:
- ✅ No `logoImage` errors
- ✅ No `filteredFiles` errors
- ✅ Connection status shows "Connected ✓" (if backend is running)
- ✅ Application loads without errors

## If Errors Persist

1. **Check the actual source files**:
   - `frontend/src/components/TMMHeader.jsx` - Should NOT have `logoImage`
   - `frontend/src/components/TMMListView.jsx` - Should use `filteredAndSortedFiles`

2. **Verify backend is running**:
   - Check `http://127.0.0.1:8000/api/health` in browser
   - Should return `{"status": "healthy"}`

3. **Check console for actual line numbers**:
   - The error line numbers might be from compiled code
   - Source maps should show correct locations

## Expected Console Output (After Fix)

```
🚀 React app is starting...
✅ Root element found, rendering app...
✅ App rendered successfully!
API Status: {status: "healthy"}
```

No errors about `logoImage` or `filteredFiles` should appear.


