"""
API routes for watch folder management
"""

from fastapi import APIRouter, HTTPException
from pathlib import Path
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import sys

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from utils.logger import logger

router = APIRouter(prefix="/api/watch", tags=["watch"])

# Initialize watch folder manager (singleton)
# Handle import error gracefully
try:
    from core.watch_folder_manager import WatchFolderManager
    watch_manager = WatchFolderManager()
    WATCH_AVAILABLE = True
except ImportError as e:
    watch_manager = None
    WATCH_AVAILABLE = False
    logger.warning(f"Watch folder feature unavailable: {e}")


# Request models
class AddWatchFolderRequest(BaseModel):
    """Request body for adding a watch folder"""
    folder_path: str = Field(..., description="Directory path to watch")
    auto_identify: bool = Field(default=True, description="Automatically identify new files")
    auto_generate_names: bool = Field(default=False, description="Automatically generate names")
    auto_rename: bool = Field(default=False, description="Automatically rename files")
    preset: str = Field(default="series", description="Preset to use (series, movies, animes, etc.)")


class RemoveWatchFolderRequest(BaseModel):
    """Request body for removing a watch folder"""
    folder_path: str = Field(..., description="Directory path to stop watching")


@router.post("/add")
async def add_watch_folder(request: AddWatchFolderRequest) -> Dict[str, Any]:
    """
    Add a folder to watch for new files
    
    Args:
        request: Request body containing folder path and options
        
    Returns:
        Success status and watch folder info
    """
    if not WATCH_AVAILABLE or watch_manager is None:
        raise HTTPException(
            status_code=503,
            detail="Watch folder feature is not available. Please install watchdog: pip install watchdog>=3.0.0"
        )
    try:
        success = watch_manager.add_watch_folder(
            folder_path=request.folder_path,
            auto_identify=request.auto_identify,
            auto_generate_names=request.auto_generate_names,
            auto_rename=request.auto_rename,
            preset=request.preset
        )
        
        if not success:
            raise HTTPException(status_code=400, detail=f"Failed to add watch folder: {request.folder_path}")
        
        return {
            "status": "success",
            "message": f"Now watching folder: {request.folder_path}",
            "folder_path": request.folder_path
        }
    except Exception as e:
        logger.error(f"Error adding watch folder: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/remove")
async def remove_watch_folder(request: RemoveWatchFolderRequest) -> Dict[str, Any]:
    """
    Stop watching a folder
    
    Args:
        request: Request body containing folder path
        
    Returns:
        Success status
    """
    if not WATCH_AVAILABLE or watch_manager is None:
        raise HTTPException(
            status_code=503,
            detail="Watch folder feature is not available. Please install watchdog: pip install watchdog>=3.0.0"
        )
    try:
        success = watch_manager.remove_watch_folder(request.folder_path)
        
        if not success:
            raise HTTPException(status_code=404, detail=f"Watch folder not found: {request.folder_path}")
        
        return {
            "status": "success",
            "message": f"Stopped watching folder: {request.folder_path}"
        }
    except Exception as e:
        logger.error(f"Error removing watch folder: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/list")
async def list_watch_folders() -> List[Dict[str, Any]]:
    """
    Get list of currently watched folders
    
    Returns:
        List of watch folder information
    """
    if not WATCH_AVAILABLE or watch_manager is None:
        # Return empty list instead of error for better UX
        return []
    try:
        folders = watch_manager.get_watch_folders()
        return folders
    except Exception as e:
        logger.error(f"Error listing watch folders: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status")
async def get_watch_status() -> Dict[str, Any]:
    """
    Get overall watch folder status
    
    Returns:
        Status information
    """
    if not WATCH_AVAILABLE or watch_manager is None:
        return {
            "total_folders": 0,
            "active_folders": 0,
            "folders": [],
            "available": False,
            "error": "Watch folder feature is not available. Please install watchdog: pip install watchdog>=3.0.0"
        }
    try:
        folders = watch_manager.get_watch_folders()
        return {
            "total_folders": len(folders),
            "active_folders": sum(1 for f in folders if f.get('is_watching', False)),
            "folders": folders,
            "available": True
        }
    except Exception as e:
        logger.error(f"Error getting watch status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/detected-files")
async def get_detected_files(limit: int = 50) -> List[Dict[str, Any]]:
    """
    Get list of recently detected files from watch folders
    
    Args:
        limit: Maximum number of files to return (default: 50)
        
    Returns:
        List of detected file information
    """
    if not WATCH_AVAILABLE or watch_manager is None:
        return []
    try:
        files = watch_manager.get_detected_files(limit=limit)
        return files
    except Exception as e:
        logger.error(f"Error getting detected files: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/detected-files/clear")
async def clear_detected_files() -> Dict[str, Any]:
    """
    Clear the list of detected files
    
    Returns:
        Success status
    """
    if not WATCH_AVAILABLE or watch_manager is None:
        raise HTTPException(
            status_code=503,
            detail="Watch folder feature is not available. Please install watchdog: pip install watchdog>=3.0.0"
        )
    try:
        watch_manager.clear_detected_files()
        return {
            "status": "success",
            "message": "Detected files cleared"
        }
    except Exception as e:
        logger.error(f"Error clearing detected files: {e}")
        raise HTTPException(status_code=500, detail=str(e))

