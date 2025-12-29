"""
API routes for subtitle operations
"""

from fastapi import APIRouter, HTTPException, Query
from pathlib import Path
from typing import List, Optional, Dict, Any
import sys

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from core.subtitle_manager import SubtitleManager
from media.mediainfo_extractor import MediaInfoExtractor
from utils.logger import logger

router = APIRouter(prefix="/api/subtitles", tags=["subtitles"])

# Initialize services
subtitle_manager = SubtitleManager()
mediainfo_extractor = MediaInfoExtractor()


@router.get("/find")
async def find_subtitles_get(file_path: str = Query(..., description="Path to media file")) -> Dict[str, Any]:
    """
    Find subtitle files for a media file (GET endpoint)
    
    Args:
        file_path: Path to media file (query parameter)
        
    Returns:
        Dictionary with list of subtitle files
    """
    try:
        media_file = Path(file_path)
        if not media_file.exists():
            raise HTTPException(status_code=404, detail=f"Media file not found: {file_path}")
        
        # Extract MediaInfo from media file to get embedded subtitle languages
        media_mediainfo = None
        try:
            media_mediainfo = mediainfo_extractor.extract(media_file)
        except Exception as e:
            logger.debug(f"Could not extract MediaInfo from media file {media_file}: {e}")
        
        subtitles = subtitle_manager.find_subtitles(media_file)
        
        # Get embedded subtitle languages from media file
        embedded_subtitle_languages = []
        if media_mediainfo and media_mediainfo.get('subtitles'):
            embedded_subtitle_languages = [
                sub.get('language') for sub in media_mediainfo['subtitles'] 
                if sub.get('language')
            ]
        
        subtitle_info = [
            subtitle_manager.get_subtitle_info(sub, embedded_subtitle_languages) 
            for sub in subtitles
        ]
        
        return {
            'media_file': str(media_file),
            'subtitles': subtitle_info,
            'count': len(subtitles)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error finding subtitles: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/find")
async def find_subtitles(media_file_path: str) -> Dict[str, Any]:
    """
    Find subtitle files for a media file (POST endpoint)
    
    Args:
        media_file_path: Path to media file
        
    Returns:
        Dictionary with list of subtitle files
    """
    try:
        media_file = Path(media_file_path)
        if not media_file.exists():
            raise HTTPException(status_code=404, detail=f"Media file not found: {media_file_path}")
        
        # Extract MediaInfo from media file to get embedded subtitle languages
        media_mediainfo = None
        try:
            media_mediainfo = mediainfo_extractor.extract(media_file)
        except Exception as e:
            logger.debug(f"Could not extract MediaInfo from media file {media_file}: {e}")
        
        subtitles = subtitle_manager.find_subtitles(media_file)
        
        # Get embedded subtitle languages from media file
        embedded_subtitle_languages = []
        if media_mediainfo and media_mediainfo.get('subtitles'):
            embedded_subtitle_languages = [
                sub.get('language') for sub in media_mediainfo['subtitles'] 
                if sub.get('language')
            ]
        
        subtitle_info = [
            subtitle_manager.get_subtitle_info(sub, embedded_subtitle_languages) 
            for sub in subtitles
        ]
        
        return {
            'media_file': str(media_file),
            'subtitles': subtitle_info,
            'count': len(subtitles)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error finding subtitles: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/rename")
async def rename_subtitle(
    subtitle_path: str,
    new_name: str,
    dry_run: bool = False
) -> Dict[str, Any]:
    """
    Rename a subtitle file
    
    Args:
        subtitle_path: Path to subtitle file
        new_name: New name (without extension)
        dry_run: If True, don't actually rename
        
    Returns:
        Operation result
    """
    try:
        subtitle_file = Path(subtitle_path)
        result = subtitle_manager.rename_subtitle(subtitle_file, new_name, dry_run)
        return result
    except Exception as e:
        logger.error(f"Error renaming subtitle: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/rename-for-media")
async def rename_subtitles_for_media(
    media_file_path: str,
    new_media_name: str,
    dry_run: bool = False
) -> List[Dict[str, Any]]:
    """
    Rename all subtitle files for a media file
    
    Args:
        media_file_path: Path to media file
        new_media_name: New name for media file (without extension)
        dry_run: If True, don't actually rename
        
    Returns:
        List of operation results
    """
    try:
        media_file = Path(media_file_path)
        if not media_file.exists():
            raise HTTPException(status_code=404, detail=f"Media file not found: {media_file_path}")
        
        results = subtitle_manager.rename_subtitles_for_media(media_file, new_media_name, dry_run)
        return results
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error renaming subtitles for media: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/move")
async def move_subtitle(
    subtitle_path: str,
    target_dir: str,
    new_name: Optional[str] = None,
    dry_run: bool = False
) -> Dict[str, Any]:
    """
    Move a subtitle file
    
    Args:
        subtitle_path: Path to subtitle file
        target_dir: Target directory
        new_name: Optional new name (without extension)
        dry_run: If True, don't actually move
        
    Returns:
        Operation result
    """
    try:
        subtitle_file = Path(subtitle_path)
        target = Path(target_dir)
        result = subtitle_manager.move_subtitle(subtitle_file, target, new_name, dry_run)
        return result
    except Exception as e:
        logger.error(f"Error moving subtitle: {e}")
        raise HTTPException(status_code=500, detail=str(e))

