"""
API routes for file operations
"""

from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import JSONResponse
from pathlib import Path
from typing import List, Optional, Dict, Any
import json

from pathlib import Path
import sys

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from core.file_identifier import FileIdentifier
from core.renamer import Renamer
from utils.database import Database
from utils.logger import logger
from utils.license import LicenseManager

from pydantic import BaseModel, Field, field_validator

router = APIRouter(prefix="/api/files", tags=["files"])

# Request models


class FileIdentifyRequest(BaseModel):
    """Request body for identifying a single file"""
    file_path: str
    filename: Optional[str] = None


class GenerateNameRequest(BaseModel):
    """Request body for generating a new filename"""
    file_info: Dict[str, Any] = Field(..., description="File identification result with file_path or path")
    format_string: Optional[str] = None
    media_type: Optional[str] = None
    naming_syntax: Optional[str] = None
    
    @field_validator('file_info')
    @classmethod
    def validate_file_info(cls, v):
        """Ensure file_info contains file_path or path"""
        if not isinstance(v, dict):
            raise ValueError("file_info must be a dictionary")
        if 'file_path' not in v and 'path' not in v:
            raise ValueError("file_info must contain 'file_path' or 'path'")
        return v


# Initialize services
file_identifier = FileIdentifier()
renamer = Renamer()
db = Database()
license_manager = LicenseManager()


@router.post("/identify")
async def identify_file(request: FileIdentifyRequest) -> Dict[str, Any]:
    """
    Identify a single file
    
        Args:
            request: Request body containing file_path (and optional filename)
        
    Returns:
        File identification result
    """
    try:
        path = Path(request.file_path)
        if not path.exists():
            # Let FastAPI propagate a clean 404 response
            raise HTTPException(status_code=404, detail=f"File not found: {request.file_path}")

        result = file_identifier.identify(path)

        # Cache the result
        parsed = result.get('parsed_info', {})
        db.cache_media(
            file_path=str(path),
            media_type=result.get('media_type'),
            title=parsed.get('title'),
            year=parsed.get('year'),
            season=parsed.get('season'),
            episode=parsed.get('episode'),
            metadata=result,
            file_hash=result.get('file_hash')
        )

        return result
    except HTTPException:
        # Re-raise HTTP exceptions (e.g. 404) without wrapping
        raise
    except Exception as e:
        logger.error(f"Error identifying file {request.file_path}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/identify/batch")
async def identify_files(file_paths: List[str]) -> List[Dict[str, Any]]:
    """
    Identify multiple files
    
    Args:
        file_paths: List of file paths
        
    Returns:
        List of identification results
    """
    try:
        paths = [Path(fp) for fp in file_paths]
        results = file_identifier.identify_batch(paths)
        
        # Cache results
        for result in results:
            if 'error' not in result:
                parsed = result.get('parsed_info', {})
                db.cache_media(
                    file_path=result['file_path'],
                    media_type=result.get('media_type'),
                    title=parsed.get('title'),
                    year=parsed.get('year'),
                    season=parsed.get('season'),
                    episode=parsed.get('episode'),
                    metadata=result,
                    file_hash=result.get('file_hash')
                )
        
        return results
    except Exception as e:
        logger.error(f"Error identifying files: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/generate-name")
async def generate_name(request: GenerateNameRequest) -> Dict[str, Any]:
    """
    Generate new filename for a file
    
    Args:
        request: Request body containing file_info, format_string, media_type, and naming_syntax
        
    Returns:
        Dictionary with new_name
    """
    try:
        # Extract fields from request
        file_info = request.file_info
        format_string = request.format_string
        media_type = request.media_type
        naming_syntax = request.naming_syntax
        
        # Ensure file_info is a dict (Pydantic should handle this, but be safe)
        if not isinstance(file_info, dict):
            file_info = dict(file_info) if hasattr(file_info, '__dict__') else {}
        
        # Debug logging
        logger.info(f"Received generate-name request: file_path={file_info.get('file_path')}, path={file_info.get('path')}")
        logger.info(f"Full file_info keys: {list(file_info.keys())}")
        logger.info(f"file_info type: {type(file_info)}")
        
        # Verify file_path exists (this should be caught by Pydantic validation, but double-check)
        if not file_info.get('file_path') and not file_info.get('path'):
            logger.error(f"Missing file_path in file_info. Keys: {list(file_info.keys())}")
            raise HTTPException(status_code=400, detail="file_info must contain 'file_path' or 'path'")
        
        # Create renamer with appropriate syntax
        use_advanced = naming_syntax != 'custom' if naming_syntax else True
        renamer_instance = Renamer(use_advanced=use_advanced)
        
        new_name = renamer_instance.generate_new_name(file_info, format_string, media_type)
        return {
            'new_name': new_name,
            'original_name': file_info.get('file_name', ''),
            'format_string': format_string or 'default'
        }
    except Exception as e:
        logger.error(f"Error generating name: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/rename")
async def rename_file(
    original_path: str,
    new_name: str,
    target_dir: Optional[str] = None,
    dry_run: bool = False,
    backup_original: bool = False
) -> Dict[str, Any]:
    """
    Rename a single file
    
    Args:
        original_path: Original file path
        new_name: New filename
        target_dir: Target directory (optional)
        dry_run: If True, don't actually rename
        backup_original: If True, create a backup of the original file
        
    Returns:
        Operation result
    """
    try:
        # Check license limit (skip for dry_run)
        if not dry_run:
            can_rename, message = license_manager.can_rename()
            if not can_rename:
                raise HTTPException(status_code=403, detail=message)
        
        path = Path(original_path)
        target = Path(target_dir) if target_dir else None
        
        result = renamer.rename_file(path, new_name, target, dry_run, backup_original)
        
        # Add to history and record usage if successful
        if result['success'] and not dry_run:
            file_info = file_identifier.identify(path) if path.exists() else {}
            db.add_rename_history(
                original_path=original_path,
                new_path=result['new_path'],
                media_type=file_info.get('media_type'),
                metadata=file_info
            )
            license_manager.record_rename()
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error renaming file: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/rename/batch")
async def rename_files(
    operations: List[Dict[str, Any]],
    dry_run: bool = False,
    stop_on_error: bool = False
) -> Dict[str, Any]:
    """
    Rename multiple files with improved error recovery
    
    Args:
        operations: List of {original_path, new_name, target_dir} dicts
        dry_run: If True, don't actually rename
        stop_on_error: If True, stop on first error; otherwise continue
        
    Returns:
        Dictionary with results and summary
    """
    try:
        # Check license limit (skip for dry_run)
        if not dry_run:
            can_rename, message = license_manager.can_rename()
            if not can_rename:
                raise HTTPException(status_code=403, detail=message)
        
        results = renamer.rename_batch(operations, dry_run, stop_on_error)
        
        # Add successful operations to history and record usage
        if not dry_run:
            for i, result in enumerate(results):
                if result['success']:
                    op = operations[i]
                    path = Path(op['original_path'])
                    # Use cached file info if available, otherwise identify
                    try:
                        cached = db.get_cached_media(op['original_path'])
                        if cached and cached.get('metadata_json'):
                            import json
                            metadata = json.loads(cached['metadata_json'])
                            file_info = metadata.get('file_info', {})
                        else:
                            file_info = file_identifier.identify(path) if path.exists() else {}
                    except Exception:
                        file_info = {}
                    
                    db.add_rename_history(
                        original_path=result['original_path'],
                        new_path=result['new_path'],
                        media_type=file_info.get('media_type'),
                        metadata=file_info
                    )
                    # Record each successful rename
                    license_manager.record_rename()
        
        # Calculate summary
        successful = sum(1 for r in results if r.get('success', False))
        failed = len(results) - successful
        
        return {
            'results': results,
            'summary': {
                'total': len(operations),
                'successful': successful,
                'failed': failed,
                'success_rate': (successful / len(operations) * 100) if operations else 0
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error renaming files: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
async def get_history(limit: int = 100, offset: int = 0) -> List[Dict[str, Any]]:
    """
    Get rename history
    
    Args:
        limit: Maximum number of entries
        offset: Offset for pagination
        
    Returns:
        List of history entries
    """
    try:
        history = db.get_rename_history(limit, offset)
        return history
    except Exception as e:
        logger.error(f"Error getting history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/undo/{history_id}")
async def undo_rename(history_id: int) -> Dict[str, Any]:
    """
    Undo a rename operation
    
    Args:
        history_id: History entry ID
        
    Returns:
        Operation result
    """
    try:
        history_entry = db.get_history_by_id(history_id)
        if not history_entry:
            raise HTTPException(status_code=404, detail="History entry not found")
        
        result = renamer.undo_rename(history_entry)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error undoing rename: {e}")
        raise HTTPException(status_code=500, detail=str(e))

