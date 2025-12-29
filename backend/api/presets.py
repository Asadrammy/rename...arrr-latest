"""
API routes for preset management
"""

from fastapi import APIRouter, HTTPException
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import sys
from pathlib import Path

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from core.preset_manager import PresetManager
from utils.logger import logger

router = APIRouter(prefix="/api/presets", tags=["presets"])

# Initialize preset manager
preset_manager = PresetManager()


class PresetRequest(BaseModel):
    """Request body for creating/updating a preset"""
    name: str
    media_type: str
    format_string: str
    settings: Optional[Dict[str, Any]] = None


@router.get("/")
async def get_presets(media_type: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Get all presets, optionally filtered by media type
    
    Args:
        media_type: Optional media type filter
        
    Returns:
        List of presets
    """
    try:
        presets = preset_manager.get_presets(media_type)
        return presets
    except Exception as e:
        logger.error(f"Error getting presets: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{preset_name}")
async def get_preset(preset_name: str) -> Dict[str, Any]:
    """
    Get a specific preset by name
    
    Args:
        preset_name: Name of the preset
        
    Returns:
        Preset dictionary
    """
    try:
        preset = preset_manager.get_preset(preset_name)
        if not preset:
            raise HTTPException(status_code=404, detail=f"Preset '{preset_name}' not found")
        return preset
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting preset: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/")
async def create_preset(request: PresetRequest) -> Dict[str, Any]:
    """
    Create or update a preset
    
    Args:
        request: Preset data
        
    Returns:
        Created preset
    """
    try:
        preset_id = preset_manager.save_preset(
            name=request.name,
            media_type=request.media_type,
            format_string=request.format_string,
            settings=request.settings
        )
        preset = preset_manager.get_preset(request.name)
        return preset
    except Exception as e:
        logger.error(f"Error creating preset: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{preset_name}")
async def delete_preset(preset_name: str) -> Dict[str, Any]:
    """
    Delete a preset
    
    Args:
        preset_name: Name of the preset to delete
        
    Returns:
        Success message
    """
    try:
        preset = preset_manager.get_preset(preset_name)
        if not preset:
            raise HTTPException(status_code=404, detail=f"Preset '{preset_name}' not found")
        
        preset_manager.delete_preset(preset_name)
        return {"success": True, "message": f"Preset '{preset_name}' deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting preset: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{preset_name}/format")
async def format_with_preset(
    preset_name: str,
    file_info: Dict[str, Any],
    media_type: Optional[str] = None
) -> Dict[str, Any]:
    """
    Format a file using a preset
    
    Args:
        preset_name: Name of the preset to use
        file_info: File identification result
        media_type: Optional media type override
        
    Returns:
        Dictionary with filename_format and folder_format
    """
    try:
        result = preset_manager.format_with_preset(preset_name, file_info, media_type)
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Error formatting with preset: {e}")
        raise HTTPException(status_code=500, detail=str(e))

