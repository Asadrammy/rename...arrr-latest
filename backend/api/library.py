"""
API routes for library management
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

from core.media_manager import MediaManager
from utils.logger import logger
from utils.license import LicenseManager

router = APIRouter(prefix="/api/library", tags=["library"])

# Initialize services
media_manager = MediaManager()
license_manager = LicenseManager()


# Request models
class ScanLibraryRequest(BaseModel):
    """Request body for scanning a library directory"""
    directory: str = Field(..., description="Directory path to scan")
    recursive: bool = Field(default=True, description="Scan subdirectories")
    media_types: Optional[List[str]] = Field(default=None, description="Filter by media types")


class LibraryStatusRequest(BaseModel):
    """Request body for getting library status"""
    directory: str = Field(..., description="Library directory path")
    recursive: bool = Field(default=True, description="Scan subdirectories")


@router.post("/scan")
async def scan_library(request: ScanLibraryRequest) -> List[Dict[str, Any]]:
    """
    Scan directory for media files (counts as a task)
    
    Args:
        request: Request body containing directory, recursive, and optional media_types
        
    Returns:
        List of identified files
    """
    try:
        # Check license limit for tasks
        can_perform, message = license_manager.can_perform_task()
        if not can_perform:
            raise HTTPException(status_code=403, detail=message)
        
        # Strip whitespace from directory path
        directory_path = request.directory.strip()
        path = Path(directory_path)
        if not path.exists():
            raise HTTPException(status_code=404, detail=f"Directory not found: {directory_path}")
        
        results = media_manager.scan_directory(path, request.recursive, request.media_types)
        
        # Record task usage
        license_manager.record_task()
        
        return results
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error scanning library: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/status")
async def get_library_status(request: LibraryStatusRequest) -> Dict[str, Any]:
    """
    Get library status (NFO files, images, metadata)
    
    Args:
        request: Request body containing directory and recursive flag
        
    Returns:
        Status dictionary
    """
    try:
        # Strip whitespace from directory path
        directory_path = request.directory.strip()
        path = Path(directory_path)
        if not path.exists():
            raise HTTPException(status_code=404, detail=f"Directory not found: {directory_path}")
        
        status = media_manager.get_library_status(path, request.recursive)
        return status
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting library status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/status-detailed")
async def get_library_status_detailed(request: LibraryStatusRequest) -> List[Dict[str, Any]]:
    """
    Get detailed status per file in library
    
    Args:
        request: Request body containing directory and recursive flag
        
    Returns:
        List of detailed file status dictionaries
    """
    try:
        # Strip whitespace from directory path
        directory_path = request.directory.strip()
        path = Path(directory_path)
        if not path.exists():
            raise HTTPException(status_code=404, detail=f"Directory not found: {directory_path}")
        
        detailed_status = media_manager.get_detailed_status(path, request.recursive)
        return detailed_status
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting detailed library status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch/fetch-metadata")
async def batch_fetch_metadata(
    file_infos: List[Dict[str, Any]],
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """
    Batch fetch metadata for multiple files (counts as a task)
    
    Args:
        file_infos: List of file identification results
        use_cache: Whether to use cached metadata
        
    Returns:
        List of results with metadata
    """
    try:
        # Check license limit for tasks
        can_perform, message = license_manager.can_perform_task()
        if not can_perform:
            raise HTTPException(status_code=403, detail=message)
        
        results = media_manager.batch_fetch_metadata(file_infos, use_cache)
        
        # Record task usage
        license_manager.record_task()
        
        return results
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error batch fetching metadata: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch/generate-nfo")
async def batch_generate_nfo(
    files_with_metadata: List[Dict[str, Any]],
    format: str = "kodi"
) -> List[Dict[str, Any]]:
    """
    Batch generate NFO files (counts as a task)
    
    Args:
        files_with_metadata: List of {file_info, metadata} dicts
        format: NFO format
        
    Returns:
        List of operation results
    """
    try:
        # Check license limit for tasks
        can_perform, message = license_manager.can_perform_task()
        if not can_perform:
            raise HTTPException(status_code=403, detail=message)
        
        results = media_manager.batch_generate_nfo(files_with_metadata, format)
        
        # Record task usage
        license_manager.record_task()
        
        return results
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error batch generating NFO: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch/download-images")
async def batch_download_images(
    files_with_metadata: List[Dict[str, Any]],
    image_types: Optional[List[str]] = None
) -> List[Dict[str, Any]]:
    """
    Batch download images (counts as a task)
    
    Args:
        files_with_metadata: List of {file_info, metadata} dicts
        image_types: Types of images to download
        
    Returns:
        List of operation results
    """
    try:
        # Check license limit for tasks
        can_perform, message = license_manager.can_perform_task()
        if not can_perform:
            raise HTTPException(status_code=403, detail=message)
        
        results = media_manager.batch_download_images(files_with_metadata, image_types)
        
        # Record task usage
        license_manager.record_task()
        
        return results
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error batch downloading images: {e}")
        raise HTTPException(status_code=500, detail=str(e))

