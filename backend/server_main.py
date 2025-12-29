"""
Server entry point for PyInstaller executable
This file is used when building the backend-server.exe
"""

import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent
sys.path.insert(0, str(backend_path))

# Import and run the app
from app import app
from utils.config import Config
from utils.logger import setup_logger
import uvicorn

# Initialize
config = Config()
logger = setup_logger()

if __name__ == "__main__":
    port = config.get("api_port", 8000)
    host = config.get("api_host", "127.0.0.1")
    
    logger.info(f"Starting Rename...arrr API server on {host}:{port}")
    uvicorn.run(app, host=host, port=port, log_level="info")














