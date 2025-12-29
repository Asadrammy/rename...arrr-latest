"""
Discogs scraper - Music metadata using Discogs API
"""

import requests
from typing import Dict, Optional, Any
from urllib.parse import quote

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger
from utils.config import Config


class DiscogsScraper(BaseFetcher):
    """Fetches music metadata from Discogs API"""
    
    API_BASE = "https://api.discogs.com"
    
    def __init__(self):
        super().__init__("discogs")
        self.config = Config()
        self.api_key = self.config.get('discogs_api_key')
        self.api_secret = self.config.get('discogs_api_secret')
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'RenameArrr/1.0'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch music files"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'music'
    
    def get_priority(self) -> int:
        """Discogs has medium priority for music"""
        return 25
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch music metadata from Discogs"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            artist = parsed.get('artist')
            album = parsed.get('album')
            
            if not title:
                return None
            
            # Search for release
            release_id = self._search_release(title, artist, album)
            if not release_id:
                return None
            
            # Get release details
            return self._get_release_details(release_id)
            
        except Exception as e:
            logger.error(f"Error fetching from Discogs: {e}")
            return None
    
    def _search_release(self, title: str, artist: Optional[str] = None, album: Optional[str] = None) -> Optional[int]:
        """Search for a release and return ID"""
        try:
            query_parts = [title]
            if artist:
                query_parts.append(artist)
            if album:
                query_parts.append(album)
            
            query = ' '.join(query_parts)
            url = f"{self.API_BASE}/database/search"
            params = {
                'q': query,
                'type': 'release',
                'per_page': 1
            }
            
            if self.api_key and self.api_secret:
                params['key'] = self.api_key
                params['secret'] = self.api_secret
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            if data.get('results') and len(data['results']) > 0:
                return data['results'][0].get('id')
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching Discogs: {e}")
            return None
    
    def _get_release_details(self, release_id: int) -> Optional[Dict[str, Any]]:
        """Get detailed release information"""
        try:
            url = f"{self.API_BASE}/releases/{release_id}"
            params = {}
            
            if self.api_key and self.api_secret:
                params['key'] = self.api_key
                params['secret'] = self.api_secret
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            # Extract artist info
            artists = data.get('artists', [])
            artist_name = artists[0].get('name') if artists else None
            
            # Extract track info
            tracklist = data.get('tracklist', [])
            track_title = None
            if tracklist:
                track_title = tracklist[0].get('title')
            
            # Extract year
            year = data.get('year')
            
            # Extract genres/styles
            genres = data.get('genres', [])
            styles = data.get('styles', [])
            
            return {
                'title': track_title or data.get('title'),
                'artist': artist_name,
                'album': data.get('title'),
                'year': year,
                'genres': genres + styles,
                'discogs_id': release_id,
                'source': 'discogs'
            }
            
        except Exception as e:
            logger.warning(f"Error getting Discogs details: {e}")
            return None

