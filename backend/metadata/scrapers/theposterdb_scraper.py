"""
ThePosterDB scraper - Image downloads (posters, fanart, banners)
"""

import requests
from typing import Dict, Optional, Any, List
from urllib.parse import quote

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class ThePosterDBScraper(BaseFetcher):
    """Scraper for ThePosterDB image database"""
    
    BASE_URL = "https://theposterdb.com"
    API_BASE = "https://api.theposterdb.com"
    
    def __init__(self):
        super().__init__("theposterdb")
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch images for any media type"""
        return True
    
    def get_priority(self) -> int:
        """ThePosterDB has medium priority (for images)"""
        return 50
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Fetch images from ThePosterDB
        Returns only image URLs, not full metadata
        """
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            media_type = file_info.get('media_type', '').lower()
            
            if not title:
                return None
            
            # Search for images
            images = self._search_images(title, media_type)
            
            if images:
                return {
                    'poster_url': images.get('poster'),
                    'fanart_url': images.get('fanart'),
                    'banner_url': images.get('banner'),
                    'thumb_url': images.get('thumb'),
                }
            
            return None
            
        except Exception as e:
            logger.error(f"Error fetching from ThePosterDB: {e}")
            return None
    
    def _search_images(self, title: str, media_type: str) -> Optional[Dict[str, str]]:
        """Search for images"""
        try:
            # Try API first
            api_images = self._search_api(title, media_type)
            if api_images:
                return api_images
            
            # Fallback to scraping (simplified)
            return None
            
        except Exception as e:
            logger.warning(f"Error searching ThePosterDB: {e}")
            return None
    
    def _search_api(self, title: str, media_type: str) -> Optional[Dict[str, str]]:
        """Search via API"""
        try:
            # ThePosterDB API endpoint
            search_url = f"{self.API_BASE}/posters/search"
            params = {
                'query': title,
                'type': 'movie' if media_type == 'movie' else 'series'
            }
            
            response = self.session.get(search_url, params=params, timeout=10)
            if response.status_code == 200:
                data = response.json()
                results = data.get('data', [])
                
                if results:
                    # Get first result
                    result = results[0]
                    return {
                        'poster': result.get('poster'),
                        'fanart': result.get('fanart'),
                        'banner': result.get('banner'),
                    }
            
            return None
            
        except (requests.exceptions.ConnectionError, OSError) as e:
            # Handle DNS resolution errors and connection issues gracefully
            error_str = str(e)
            if 'getaddrinfo failed' in error_str or 'NameResolutionError' in error_str:
                logger.debug(f"ThePosterDB API unavailable (DNS/network issue): {self.API_BASE}")
            else:
                logger.debug(f"Connection error to ThePosterDB API: {e}")
            return None
        except requests.exceptions.Timeout:
            logger.debug(f"Timeout connecting to ThePosterDB API")
            return None
        except Exception as e:
            logger.debug(f"Error searching ThePosterDB API: {e}")
            return None
    
    def fetch_images(self, title: str, media_type: str, image_types: List[str] = None) -> Dict[str, Optional[str]]:
        """
        Fetch specific image types
        
        Args:
            title: Media title
            media_type: Media type (movie/series/anime)
            image_types: List of image types to fetch (poster, fanart, banner, thumb)
            
        Returns:
            Dictionary of image_type -> URL
        """
        if image_types is None:
            image_types = ['poster', 'fanart', 'banner']
        
        images = {}
        metadata = self._search_images(title, media_type)
        
        if metadata:
            for img_type in image_types:
                # Try both 'poster' and 'poster_url' format
                images[img_type] = metadata.get(img_type) or metadata.get(f'{img_type}_url')
        
        return images

