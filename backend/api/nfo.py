"""
API routes for NFO generation
"""

from fastapi import APIRouter, HTTPException
from pathlib import Path
from typing import Dict, Any, Optional
from pydantic import BaseModel, Field
import sys

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from nfo.kodi_generator import KodiNFOGenerator
from nfo.plex_generator import PlexNFOGenerator
from nfo.emby_generator import EmbyNFOGenerator
from utils.logger import logger

router = APIRouter(prefix="/api/nfo", tags=["nfo"])

# Initialize generators
kodi_generator = KodiNFOGenerator()
plex_generator = PlexNFOGenerator()
emby_generator = EmbyNFOGenerator()


class GenerateNFORequest(BaseModel):
    """Request body for generating NFO file"""
    metadata: Dict[str, Any] = Field(..., description="Media metadata dictionary")
    output_path: str = Field(..., description="Path to save NFO file")
    format: str = Field(default="kodi", description="NFO format (kodi, plex, emby)")


@router.post("/generate")
async def generate_nfo(request: GenerateNFORequest) -> Dict[str, Any]:
    """
    Generate NFO file
    
    Args:
        request: Request body containing metadata, output_path, and format
        
    Returns:
        Operation result
    """
    try:
        metadata = request.metadata
        output_path = request.output_path
        format = request.format
        
        output = Path(output_path)
        
        # Select generator
        format_lower = format.lower()
        if format_lower == 'kodi':
            generator = kodi_generator
        elif format_lower == 'plex':
            generator = plex_generator
        elif format_lower == 'emby':
            generator = emby_generator
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported format: {format}. Supported: kodi, plex, emby")
        
        # Add media type to metadata if not present
        if 'media_type' not in metadata:
            # Try to infer from file_info if present
            file_info = metadata.get('file_info', {})
            metadata['media_type'] = file_info.get('media_type', 'movie')
        
        # Generate NFO
        success = generator.generate(metadata, output)
        
        if not success:
            raise HTTPException(status_code=500, detail="Failed to generate NFO")
        
        return {
            'success': True,
            'output_path': str(output),
            'format': format
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating NFO: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/generate/auto")
async def generate_nfo_auto(
    file_path: str,
    metadata: Optional[Dict[str, Any]] = None,
    format: str = "kodi"
) -> Dict[str, Any]:
    """
    Generate NFO file automatically next to media file
    
    Args:
        file_path: Path to media file
        metadata: Media metadata (optional, will fetch if not provided)
        format: NFO format
        
    Returns:
        Operation result
    """
    try:
        media_path = Path(file_path)
        if not media_path.exists():
            raise HTTPException(status_code=404, detail=f"File not found: {file_path}")
        
        # NFO file goes next to media file
        nfo_path = media_path.with_suffix('.nfo')
        
        # If metadata not provided, we'd need to fetch it
        # For now, require metadata
        if not metadata:
            raise HTTPException(status_code=400, detail="Metadata required")
        
        # Generate NFO
        return await generate_nfo(metadata, str(nfo_path), format)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating NFO auto: {e}")
        raise HTTPException(status_code=500, detail=str(e))

