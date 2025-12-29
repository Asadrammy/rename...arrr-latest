"""
API routes for image operations
"""

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
from pathlib import Path
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
import sys
import os

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from images.downloader import ImageDownloader
from images.organizer import ImageOrganizer
from metadata.scrapers.theposterdb_scraper import ThePosterDBScraper
from utils.logger import logger

router = APIRouter(prefix="/api/images", tags=["images"])

# Initialize services
downloader = ImageDownloader()
organizer = ImageOrganizer()
posterdb_scraper = ThePosterDBScraper()


class OrganizeImagesRequest(BaseModel):
    """Request body for organizing images"""
    metadata: Dict[str, Any] = Field(..., description="Media metadata with image URLs")
    media_path: str = Field(..., description="Path to media file or directory")
    image_types: Optional[List[str]] = Field(default=None, description="List of image types to download")


@router.post("/download")
async def download_image(
    url: str,
    output_path: str
) -> Dict[str, Any]:
    """
    Download a single image
    
    Args:
        url: Image URL
        output_path: Path to save image
        
    Returns:
        Operation result
    """
    try:
        output = Path(output_path)
        success = downloader.download(url, output)
        
        if not success:
            raise HTTPException(status_code=500, detail="Failed to download image")
        
        return {
            'success': True,
            'output_path': str(output)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error downloading image: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/download/multiple")
async def download_images(
    image_urls: Dict[str, Optional[str]],
    base_path: str,
    image_types: Optional[List[str]] = None
) -> Dict[str, bool]:
    """
    Download multiple images
    
    Args:
        image_urls: Dictionary of image_type -> URL
        base_path: Base directory for images
        image_types: List of image types to download
        
    Returns:
        Dictionary of image_type -> success status
    """
    try:
        base = Path(base_path)
        results = downloader.download_multiple(image_urls, base, image_types)
        return results
    except Exception as e:
        logger.error(f"Error downloading images: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/organize")
async def organize_images(request: OrganizeImagesRequest) -> Dict[str, Any]:
    """
    Download and organize images for media
    
    Args:
        request: Request body containing metadata, media_path, and image_types
        
    Returns:
        Dictionary with image_type -> success status and details
    """
    try:
        path = Path(request.media_path)
        if not path.exists():
            raise HTTPException(status_code=404, detail=f"Path not found: {request.media_path}")
        
        # Check what image URLs are available in metadata
        image_urls = {
            'poster': request.metadata.get('poster_url') or request.metadata.get('poster') or request.metadata.get('image_url'),
            'fanart': request.metadata.get('fanart_url') or request.metadata.get('fanart') or request.metadata.get('backdrop_url') or request.metadata.get('backdrop'),
            'banner': request.metadata.get('banner_url') or request.metadata.get('banner'),
            'thumb': request.metadata.get('thumb_url') or request.metadata.get('thumbnail') or request.metadata.get('thumb'),
        }
        
        # Filter out None/empty URLs
        for key in list(image_urls.keys()):
            url = image_urls[key]
            if not url or not isinstance(url, str) or url.strip() == '':
                image_urls[key] = None
        
        # Log what URLs we have
        image_types = request.image_types or ['poster', 'fanart']
        logger.info(f"Organizing images for: {request.media_path}")
        logger.info(f"Requested image types: {image_types}")
        logger.info(f"Metadata source: {request.metadata.get('source', 'unknown')}")
        logger.info(f"Metadata keys: {list(request.metadata.keys())}")
        
        for img_type in image_types:
            url = image_urls.get(img_type)
            if url:
                logger.info(f"Found {img_type} URL: {url[:100]}...")  # Log first 100 chars
            else:
                logger.warning(f"No {img_type} URL found in metadata")
                # Log what keys exist for debugging
                possible_keys = {
                    'poster': ['poster_url', 'poster', 'image_url'],
                    'fanart': ['fanart_url', 'fanart', 'backdrop_url', 'backdrop'],
                }
                keys_to_check = possible_keys.get(img_type, [])
                for key in keys_to_check:
                    value = request.metadata.get(key)
                    if value:
                        logger.debug(f"  Found key '{key}' but value is: {type(value).__name__} = {str(value)[:50]}")
        
        # If images are missing, try to fetch from ThePosterDB
        missing_types = [img_type for img_type in image_types if not image_urls.get(img_type)]
        if missing_types:
            logger.info(f"Missing image URLs for {missing_types}, trying ThePosterDB...")
            try:
                # Extract title from metadata or file path
                title = request.metadata.get('title') or request.metadata.get('original_title')
                if not title:
                    # Try to get from parsed_info if available
                    parsed_info = request.metadata.get('parsed_info', {})
                    title = parsed_info.get('title')
                
                if title:
                    media_type = request.metadata.get('media_type', 'movie')
                    logger.info(f"Fetching images from ThePosterDB for: {title} ({media_type})")
                    posterdb_images = posterdb_scraper.fetch_images(title, media_type, missing_types)
                    
                    # Merge found images into metadata
                    for img_type, url in posterdb_images.items():
                        if url and img_type in missing_types:
                            logger.info(f"Found {img_type} URL from ThePosterDB: {url[:100]}...")
                            request.metadata[f'{img_type}_url'] = url
                            image_urls[img_type] = url
                else:
                    logger.warning("Cannot fetch from ThePosterDB: title not found in metadata")
            except Exception as e:
                logger.warning(f"Error fetching images from ThePosterDB: {e}")
        
        results = organizer.organize_images(request.metadata, path, request.image_types)
        
        # Extract paths and success status
        # Results now contain dicts with 'success' and 'path' keys
        successful = []
        failed = []
        image_paths = {}
        
        for img_type, result in results.items():
            if isinstance(result, dict):
                if result.get('success'):
                    successful.append(img_type)
                    image_paths[img_type] = result.get('path')
                else:
                    failed.append(img_type)
            else:
                # Backward compatibility: if result is just a boolean
                if result:
                    successful.append(img_type)
                else:
                    failed.append(img_type)
        
        # Determine base path (directory where images are saved)
        base_path = path.parent if path.is_file() else path
        
        # Return results with additional details including paths
        return {
            'results': results,
            'successful': successful,
            'failed': failed,
            'total': len(results),
            'success_count': len(successful),
            'image_paths': image_paths,
            'base_path': str(base_path)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error organizing images: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/local/check")
async def check_local_images(
    file_path: str = Query(..., description="Path to media file")
) -> Dict[str, Any]:
    """
    Check for local image files in the same directory as the media file.
    Similar to Tiny Media Manager, checks for standard image filenames.
    
    Args:
        file_path: Path to the media file
        
    Returns:
        Dictionary with image_type -> local_path if found, None otherwise
    """
    try:
        # Decode the file path (handle URL encoding)
        import urllib.parse
        decoded_path = urllib.parse.unquote(file_path)
        media_path = Path(decoded_path)
        
        logger.debug(f"Checking local images for: {media_path}")
        
        if not media_path.exists():
            logger.warning(f"Media file not found: {media_path}")
            # Return empty result instead of 404, so frontend can fall back to remote URLs
            return {
                'file_path': str(media_path),
                'base_directory': str(media_path.parent) if media_path.parent else '',
                'images': {},
                'found_count': 0,
                'error': 'File not found'
            }
        
        # Get the directory containing the media file
        base_dir = media_path.parent if media_path.is_file() else media_path
        
        found_images = {}
        
        # PRIORITY 1: Check for file-specific images first
        # Look for images named after the file (e.g., "Game of Thrones S02E05...poster.jpg")
        if media_path.is_file():
            file_stem = media_path.stem  # Filename without extension
            file_specific_names = {
                'poster': [
                    f'{file_stem}-poster.jpg', f'{file_stem}.poster.jpg', f'{file_stem}_poster.jpg',
                    f'{file_stem}-poster.png', f'{file_stem}.poster.png', f'{file_stem}_poster.png'
                ],
                'fanart': [
                    f'{file_stem}-fanart.jpg', f'{file_stem}.fanart.jpg', f'{file_stem}_fanart.jpg',
                    f'{file_stem}-fanart.png', f'{file_stem}.fanart.png'
                ],
                'banner': [
                    f'{file_stem}-banner.jpg', f'{file_stem}.banner.jpg', f'{file_stem}_banner.jpg'
                ],
                'thumb': [
                    f'{file_stem}-thumb.jpg', f'{file_stem}.thumb.jpg', f'{file_stem}_thumb.jpg'
                ]
            }
            
            for img_type, filenames in file_specific_names.items():
                for filename in filenames:
                    image_path = base_dir / filename
                    if image_path.exists() and image_path.is_file():
                        found_images[img_type] = str(image_path)
                        break  # Found one, move to next type
        
        # PRIORITY 2: Check for generic directory-level images (like Tiny Media Manager)
        # Only check if we didn't find file-specific images
        generic_image_filenames = {
            'poster': ['poster.jpg', 'poster.png', 'poster.webp', 'folder.jpg', 'cover.jpg'],
            'fanart': ['fanart.jpg', 'fanart.png', 'fanart.webp', 'backdrop.jpg'],
            'banner': ['banner.jpg', 'banner.png', 'banner.webp'],
            'thumb': ['thumb.jpg', 'thumb.png', 'thumb.webp', 'thumbnail.jpg'],
        }
        
        # Only add generic images if we didn't find file-specific ones
        for img_type, filenames in generic_image_filenames.items():
            if img_type not in found_images:  # Only if we didn't find a file-specific image
                for filename in filenames:
                    image_path = base_dir / filename
                    if image_path.exists() and image_path.is_file():
                        found_images[img_type] = str(image_path)
                        break  # Found one, move to next type
        
        return {
            'file_path': str(media_path),
            'base_directory': str(base_dir),
            'images': found_images,
            'found_count': len(found_images)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error checking local images: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/local/serve")
async def serve_local_image(
    file_path: str = Query(..., description="Path to the image file")
) -> FileResponse:
    """
    Serve a local image file.
    
    Args:
        file_path: Path to the image file
        
    Returns:
        FileResponse with the image
    """
    try:
        image_path = Path(file_path)
        
        # Security check: ensure file exists and is a file
        if not image_path.exists():
            raise HTTPException(status_code=404, detail=f"Image not found: {file_path}")
        
        if not image_path.is_file():
            raise HTTPException(status_code=400, detail=f"Path is not a file: {file_path}")
        
        # Check if it's an image file
        valid_extensions = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'}
        if image_path.suffix.lower() not in valid_extensions:
            raise HTTPException(status_code=400, detail=f"File is not a valid image: {file_path}")
        
        # Determine media type
        media_type_map = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.webp': 'image/webp',
            '.gif': 'image/gif',
            '.bmp': 'image/bmp',
        }
        media_type = media_type_map.get(image_path.suffix.lower(), 'image/jpeg')
        
        return FileResponse(
            path=str(image_path),
            media_type=media_type,
            filename=image_path.name
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error serving local image: {e}")
        raise HTTPException(status_code=500, detail=str(e))

