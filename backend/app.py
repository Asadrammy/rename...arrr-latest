"""
FastAPI backend application for Rename...arrr
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
from pathlib import Path
import sys

# Add backend to path
backend_path = Path(__file__).parent
sys.path.insert(0, str(backend_path))

from utils.config import Config
from utils.logger import setup_logger
from api import files, metadata, nfo, images, library, subtitles, watch, tmdb, sfv

# Initialize
config = Config()
logger = setup_logger()

# Create FastAPI app
app = FastAPI(
    title="Rename...arrr API",
    description="Backend API for Rename...arrr media file management",
    version="1.0.0"
)

# CORS middleware (allow Electron frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://localhost:8080", "http://127.0.0.1:5173"],  # React dev servers and Electron
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Rename...arrr API", "status": "running"}


@app.get("/api/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy"}


@app.get("/api/config")
async def get_config():
    """Get application configuration"""
    return config.config


@app.post("/api/config")
async def update_config(new_config: dict):
    """Update application configuration"""
    try:
        # Deep merge nested dictionaries
        def deep_merge(base: dict, update: dict) -> dict:
            result = base.copy()
            for key, value in update.items():
                if key in result and isinstance(result[key], dict) and isinstance(value, dict):
                    result[key] = deep_merge(result[key], value)
                else:
                    result[key] = value
            return result
        
        config.config = deep_merge(config.config, new_config)
        config.save()
        return {"status": "success", "message": "Configuration updated"}
    except Exception as e:
        logger.error(f"Error updating config: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/license/usage")
async def get_license_usage():
    """Get license usage information"""
    from utils.license import LicenseManager
    license_manager = LicenseManager()
    return license_manager.get_usage_info()


# Include API routers
app.include_router(files.router)
app.include_router(metadata.router)
app.include_router(nfo.router)
app.include_router(images.router)
app.include_router(library.router)
app.include_router(subtitles.router)
app.include_router(watch.router)
app.include_router(tmdb.router)
app.include_router(sfv.router)
from api import presets
app.include_router(presets.router)


if __name__ == "__main__":
    port = config.get("api_port", 8000)
    host = config.get("api_host", "127.0.0.1")
    
    logger.info(f"Starting Rename...arrr API server on {host}:{port}")
    uvicorn.run(app, host=host, port=port, log_level="info")

