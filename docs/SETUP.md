# Setup Guide - Rename...arrr

## Project Structure

```
renamearrr/
├── frontend/              # Electron + React frontend
│   ├── electron/          # Electron main process
│   │   ├── main.js        # Main Electron process
│   │   └── preload.js     # Preload script
│   ├── src/               # React application
│   │   ├── App.jsx        # Main React component
│   │   ├── App.css        # Styles
│   │   ├── main.jsx       # React entry point
│   │   └── index.css       # Global styles
│   ├── index.html         # HTML template
│   ├── vite.config.js     # Vite configuration
│   └── package.json       # Frontend dependencies
│
├── backend/               # Python FastAPI backend
│   ├── api/               # API routes (to be created)
│   ├── core/              # Core logic
│   │   └── file_parser.py # File parsing
│   ├── media/             # Media processing
│   │   └── mediainfo_extractor.py
│   ├── metadata/          # Metadata fetchers (to be created)
│   ├── nfo/               # NFO generators (to be created)
│   ├── utils/             # Utilities
│   │   ├── config.py      # Configuration
│   │   ├── database.py    # Database
│   │   ├── license.py     # License system
│   │   └── logger.py      # Logging
│   ├── app.py             # FastAPI application
│   └── requirements.txt   # Python dependencies
│
├── doc/                   # Documentation
│   ├── ARCHITECTURE.md
│   ├── ARCHITECTURE_DISCUSSION.md
│   ├── ROADMAP.md
│   └── PROGRESS.md
│
├── start.js               # Node.js runner (starts both)
├── package.json          # Root package.json
└── README.md
```

## Technology Stack

- **Frontend**: Electron + React + Vite
- **Backend**: Python + FastAPI + Uvicorn
- **Communication**: HTTP REST API
- **Database**: SQLite
- **Runner**: Node.js

## Installation Steps

### 1. Install Prerequisites

- **Node.js** 18+ and npm: https://nodejs.org/
- **Python** 3.8+: https://www.python.org/
- **pip**: Usually comes with Python

### 2. Install Dependencies

**Option A: Install everything at once**
```bash
npm run install-all
```

**Option B: Install separately**
```bash
# Install backend dependencies
npm run install-backend
# OR manually:
cd backend
pip install -r requirements.txt

# Install frontend dependencies
npm run install-frontend
# OR manually:
cd frontend
npm install
```

### 3. Run the Application

**One command to start everything:**
```bash
npm start
```

This will:
1. Start FastAPI backend on `http://127.0.0.1:8000`
2. Start React dev server on `http://localhost:5173`
3. Launch Electron app

## Development

### Backend Development

```bash
cd backend
python app.py
```

Backend API will be available at:
- API: `http://127.0.0.1:8000`
- Docs: `http://127.0.0.1:8000/docs` (Swagger UI)
- ReDoc: `http://127.0.0.1:8000/redoc`

### Frontend Development

```bash
cd frontend
npm run dev:react
```

React app will be available at `http://localhost:5173`

### Electron Development

```bash
cd frontend
npm start
```

This starts both React dev server and Electron.

## API Endpoints

Current endpoints:
- `GET /` - Root endpoint
- `GET /api/health` - Health check
- `GET /api/config` - Get configuration
- `POST /api/config` - Update configuration

More endpoints will be added as development progresses.

## Troubleshooting

### Backend won't start
- Check Python is installed: `python --version`
- Check dependencies: `pip list`
- Install dependencies: `npm run install-backend`

### Frontend won't start
- Check Node.js is installed: `node --version`
- Check dependencies: `cd frontend && npm list`
- Install dependencies: `npm run install-frontend`

### Port already in use
- Backend (8000): Change port in `backend/utils/config.py`
- Frontend (5173): Change port in `frontend/vite.config.js`

## Next Steps

1. ✅ Project structure created
2. ✅ Basic FastAPI backend setup
3. ✅ Basic Electron + React frontend setup
4. ⏳ Add API routes for file operations
5. ⏳ Build React UI components
6. ⏳ Connect frontend to backend
7. ⏳ Implement core features

