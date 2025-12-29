# Installation Guide - Troubleshooting Slow npm Install

## Why is npm install slow?

npm install can be slow, especially with Electron because:
1. **Electron downloads Chromium** (~100-200MB) - this takes time
2. **Many dependencies** - React, Vite, Electron, and their dependencies
3. **Network speed** - Downloading from npm registry
4. **Windows file system** - Can be slower than Linux/Mac

## Solutions

### Option 1: Use npm with optimizations (Recommended)

The `.npmrc` files are already configured. Just run:

```bash
npm run install-frontend
```

### Option 2: Use Yarn (Faster alternative)

Yarn is often faster than npm:

```bash
# Install Yarn globally (if not installed)
npm install -g yarn

# Install frontend dependencies with Yarn
cd frontend
yarn install
```

### Option 3: Use pnpm (Fastest, but requires installation)

pnpm is the fastest package manager:

```bash
# Install pnpm globally
npm install -g pnpm

# Install frontend dependencies with pnpm
cd frontend
pnpm install
```

### Option 4: Install Electron separately

If Electron is the main bottleneck:

```bash
cd frontend
npm install --ignore-scripts
npm install electron --save-dev
```

### Option 5: Use npm cache and offline mode

```bash
# Clear npm cache
npm cache clean --force

# Install with cache
npm install --prefer-offline
```

## Expected Installation Times

- **Fast connection**: 2-5 minutes
- **Slow connection**: 5-15 minutes
- **Very slow connection**: 15-30 minutes

## What to do while waiting

The deprecation warnings you see are **normal** and **harmless**. They're just warnings about old packages that will be updated automatically.

You can:
1. ✅ **Let it run** - It will complete eventually
2. ✅ **Check progress** - Look for "Installing..." messages
3. ✅ **Don't cancel** - Canceling mid-install can corrupt node_modules

## Verify Installation

After installation completes, check:

```bash
cd frontend
ls node_modules  # Should show many folders
```

If installation fails:
1. Delete `frontend/node_modules` folder
2. Delete `frontend/package-lock.json` (if exists)
3. Run `npm install` again

## Quick Start (After Installation)

Once installation is complete:

```bash
# From project root
npm start
```

This will start both backend and frontend.

## Still Having Issues?

1. **Check Node.js version**: `node --version` (should be 18+)
2. **Check npm version**: `npm --version` (should be 9+)
3. **Check internet connection**
4. **Try different registry**: `npm config set registry https://registry.npmjs.org/`
5. **Use VPN** if npm registry is blocked in your region

