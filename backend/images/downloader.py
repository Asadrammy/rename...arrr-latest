"""
Image downloader - Downloads posters, fanart, banners from various sources
"""

import requests
from requests.exceptions import Timeout, HTTPError, RequestException
from pathlib import Path
from typing import Dict, Optional, List
from urllib.parse import urlparse
import shutil

from utils.logger import logger


class ImageDownloader:
    """Downloads images from URLs"""
    
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def download(
        self,
        url: str,
        output_path: Path,
        timeout: int = 30
    ) -> bool:
        """
        Download an image from URL
        
        Args:
            url: Image URL
            output_path: Path to save image
            timeout: Request timeout in seconds
            
        Returns:
            True if successful
        """
        # Clean up any existing file if download fails
        def cleanup_file():
            if output_path.exists():
                try:
                    output_path.unlink()
                    logger.debug(f"Cleaned up failed download: {output_path}")
                except Exception as e:
                    logger.warning(f"Could not delete failed download: {output_path} - {e}")
        
        try:
            if not url:
                logger.warning(f"No URL provided for {output_path.name}")
                return False
            
            # Handle relative URLs
            if url.startswith('//'):
                url = 'https:' + url
            elif url.startswith('/'):
                # Relative URL - might need base URL, but for now just log
                logger.warning(f"Relative URL detected: {url}")
                return False
            
            # Ensure output directory exists
            output_path.parent.mkdir(parents=True, exist_ok=True)
            
            # Download image with better error handling
            response = self.session.get(url, timeout=timeout, stream=True, allow_redirects=True)
            response.raise_for_status()
            
            # Check content type
            content_type = response.headers.get('content-type', '').lower()
            if not content_type.startswith('image/'):
                logger.warning(f"URL does not appear to be an image (content-type: {content_type}): {url}")
                cleanup_file()
                return False
            
            # Save to file
            with open(output_path, 'wb') as f:
                shutil.copyfileobj(response.raw, f)
            
            # Verify file was created and has content
            if not output_path.exists():
                logger.error(f"Downloaded file doesn't exist: {output_path}")
                return False
            
            file_size = output_path.stat().st_size
            if file_size == 0:
                logger.error(f"Downloaded file is empty: {output_path}")
                cleanup_file()
                return False
            
            # Check minimum file size (images should be at least 1KB)
            if file_size < 1024:
                logger.warning(f"Downloaded file is suspiciously small ({file_size} bytes): {output_path}")
                # Check if it's actually an image by reading first bytes
                try:
                    with open(output_path, 'rb') as f:
                        header = f.read(12)
                        # Check for common image file signatures
                        is_image = (
                            header.startswith(b'\xff\xd8\xff') or  # JPEG
                            header.startswith(b'\x89PNG\r\n\x1a\n') or  # PNG
                            header.startswith(b'GIF87a') or  # GIF87a
                            header.startswith(b'GIF89a') or  # GIF89a
                            header.startswith(b'RIFF') and b'WEBP' in header[:12]  # WEBP
                        )
                        if not is_image:
                            logger.error(f"Downloaded file is not a valid image (detected as: {header[:4]}): {output_path}")
                            cleanup_file()
                            return False
                except Exception as e:
                    logger.warning(f"Could not verify image format: {e}")
                    cleanup_file()
                    return False
            
            logger.info(f"Downloaded image: {output_path} ({file_size} bytes)")
            return True
            
        except Timeout:
            logger.error(f"Timeout downloading image from {url}")
            cleanup_file()
            return False
        except HTTPError as e:
            status_code = e.response.status_code if hasattr(e, 'response') and e.response else 'unknown'
            logger.error(f"HTTP error downloading image from {url}: {status_code} - {e}")
            cleanup_file()
            return False
        except RequestException as e:
            logger.error(f"Request error downloading image from {url}: {e}")
            cleanup_file()
            return False
        except Exception as e:
            logger.error(f"Error downloading image from {url}: {e}")
            cleanup_file()
            return False
    
    def download_multiple(
        self,
        image_urls: Dict[str, Optional[str]],
        base_path: Path,
        image_types: Optional[List[str]] = None
    ) -> Dict[str, bool]:
        """
        Download multiple images
        
        Args:
            image_urls: Dictionary of image_type -> URL
            base_path: Base directory for images
            image_types: List of image types to download (optional)
            
        Returns:
            Dictionary of image_type -> success status
        """
        if image_types is None:
            image_types = ['poster', 'fanart', 'banner', 'thumb']
        
        results = {}
        
        for img_type in image_types:
            url = image_urls.get(img_type) or image_urls.get(f'{img_type}_url')
            if url and isinstance(url, str) and url.strip():
                # Determine file extension
                ext = self._get_extension_from_url(url) or '.jpg'
                output_path = base_path / f'{img_type}{ext}'
                
                logger.info(f"Downloading {img_type} from: {url[:100]}...")
                success = self.download(url, output_path)
                results[img_type] = success
                if not success:
                    logger.warning(f"Failed to download {img_type} from {url[:100]}...")
            else:
                logger.warning(f"No valid URL found for {img_type} in metadata (value: {url})")
                results[img_type] = False
        
        return results
    
    def _get_extension_from_url(self, url: str) -> Optional[str]:
        """Get file extension from URL"""
        try:
            parsed = urlparse(url)
            path = parsed.path
            if '.' in path:
                return '.' + path.split('.')[-1].lower()
        except:
            pass
        return None

