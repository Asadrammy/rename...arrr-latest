"""
Image organizer - Organizes images by type and saves to correct locations
"""

from pathlib import Path
from typing import Dict, Optional, List, Any
import shutil

from images.downloader import ImageDownloader
from utils.logger import logger


class ImageOrganizer:
    """Organizes images for media files"""
    
    # Standard image filenames for different media types
    IMAGE_NAMES = {
        'movie': {
            'poster': 'poster.jpg',
            'fanart': 'fanart.jpg',
            'banner': 'banner.jpg',
            'thumb': 'thumb.jpg',
        },
        'series': {
            'poster': 'poster.jpg',
            'fanart': 'fanart.jpg',
            'banner': 'banner.jpg',
            'thumb': 'thumb.jpg',
            'season_poster': 'season{season:02d}-poster.jpg',
            'season_banner': 'season{season:02d}-banner.jpg',
        },
        'anime': {
            'poster': 'poster.jpg',
            'fanart': 'fanart.jpg',
            'banner': 'banner.jpg',
            'thumb': 'thumb.jpg',
        }
    }
    
    def __init__(self):
        self.downloader = ImageDownloader()
        self.logger = logger
    
    def organize_images(
        self,
        metadata: Dict[str, Any],
        media_path: Path,
        image_types: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Download and organize images for a media file
        
        Args:
            metadata: Media metadata with image URLs
            media_path: Path to media file or directory
            image_types: List of image types to download
            
        Returns:
            Dictionary of image_type -> {'success': bool, 'path': str or None}
        """
        if image_types is None:
            image_types = ['poster', 'fanart']
        
        media_type = metadata.get('media_type', 'movie').lower()
        base_path = media_path.parent if media_path.is_file() else media_path
        
        # Get image URLs from metadata - try multiple possible keys
        image_urls = {
            'poster': metadata.get('poster_url') or metadata.get('poster') or metadata.get('image_url'),
            'fanart': metadata.get('fanart_url') or metadata.get('fanart') or metadata.get('backdrop_url') or metadata.get('backdrop'),
            'banner': metadata.get('banner_url') or metadata.get('banner'),
            'thumb': metadata.get('thumb_url') or metadata.get('thumbnail') or metadata.get('thumb'),
        }
        
        # Filter out None, empty strings, and invalid URLs
        for key in list(image_urls.keys()):
            url = image_urls[key]
            if not url or not isinstance(url, str) or url.strip() == '':
                image_urls[key] = None
        
        # Log what URLs we found
        found_urls = {k: v for k, v in image_urls.items() if v}
        missing_urls = [k for k in image_types if not image_urls.get(k)]
        
        if missing_urls:
            self.logger.warning(f"Missing image URLs for: {', '.join(missing_urls)}")
            # Log what's actually in metadata for debugging
            self.logger.debug(f"Metadata keys: {list(metadata.keys())}")
            for missing_type in missing_urls:
                # Check all possible keys to see what's in metadata
                possible_keys = {
                    'poster': ['poster_url', 'poster', 'image_url'],
                    'fanart': ['fanart_url', 'fanart', 'backdrop_url', 'backdrop'],
                    'banner': ['banner_url', 'banner'],
                    'thumb': ['thumb_url', 'thumbnail', 'thumb']
                }
                keys_to_check = possible_keys.get(missing_type, [])
                found_keys = [k for k in keys_to_check if metadata.get(k)]
                if found_keys:
                    self.logger.debug(f"Found keys for {missing_type} but values are empty: {found_keys}")
                else:
                    self.logger.debug(f"No keys found in metadata for {missing_type}")
        if found_urls:
            self.logger.info(f"Found image URLs: {list(found_urls.keys())}")
            for img_type, url in found_urls.items():
                self.logger.debug(f"  {img_type}: {url[:100]}...")  # Log first 100 chars
        
        # If no URLs found, return early with failure results
        if not found_urls:
            self.logger.error(f"No image URLs found in metadata. Available keys: {list(metadata.keys())}")
            return {
                img_type: {'success': False, 'path': None, 'error': 'No image URL found in metadata'}
                for img_type in image_types
            }
        
        # Download images (only those with valid URLs)
        results = self.downloader.download_multiple(image_urls, base_path, image_types)
        
        # Rename to standard names if needed
        self._rename_to_standard(base_path, media_type, results)
        
        # Build result dictionary with file paths
        result_with_paths = {}
        standard_names = self.IMAGE_NAMES.get(media_type, self.IMAGE_NAMES['movie'])
        
        for img_type, success in results.items():
            if success:
                standard_name = standard_names.get(img_type, f'{img_type}.jpg')
                file_path = base_path / standard_name
                # Verify file exists
                if not file_path.exists():
                    # Try to find the file with different extensions
                    found = False
                    for ext in ['.jpg', '.jpeg', '.png', '.webp']:
                        alt_path = base_path / f'{img_type}{ext}'
                        if alt_path.exists():
                            file_path = alt_path
                            found = True
                            break
                    if not found:
                        result_with_paths[img_type] = {
                            'success': False,
                            'path': None
                        }
                        continue
                
                result_with_paths[img_type] = {
                    'success': True,
                    'path': str(file_path)
                }
            else:
                result_with_paths[img_type] = {
                    'success': False,
                    'path': None
                }
        
        return result_with_paths
    
    def _rename_to_standard(
        self,
        base_path: Path,
        media_type: str,
        downloaded: Dict[str, bool]
    ):
        """Rename downloaded images to standard names"""
        try:
            standard_names = self.IMAGE_NAMES.get(media_type, self.IMAGE_NAMES['movie'])
            
            for img_type, success in downloaded.items():
                if not success:
                    continue
                
                standard_name = standard_names.get(img_type)
                if not standard_name:
                    continue
                
                # Find the downloaded file
                for ext in ['.jpg', '.jpeg', '.png', '.webp']:
                    possible_file = base_path / f'{img_type}{ext}'
                    if possible_file.exists():
                        target = base_path / standard_name
                        if possible_file != target:
                            possible_file.rename(target)
                            self.logger.info(f"Renamed {img_type} to {standard_name}")
                        break
                        
        except Exception as e:
            self.logger.warning(f"Error renaming images: {e}")

