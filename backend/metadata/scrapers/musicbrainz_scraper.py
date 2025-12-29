"""
MusicBrainz scraper - Music metadata using MusicBrainz API
"""

import requests
import time
from typing import Dict, Optional, Any, List
from urllib.parse import quote

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger
from utils.config import Config


class MusicBrainzScraper(BaseFetcher):
    """Fetches music metadata from MusicBrainz API"""
    
    API_BASE = "https://musicbrainz.org/ws/2"
    
    def __init__(self):
        super().__init__("musicbrainz")
        self.config = Config()
        self.user_agent = self.config.get('musicbrainz_user_agent', 'RenameArrr/1.0')
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': self.user_agent
        })
        self.last_request_time = 0
        self.min_request_interval = 1.0  # MusicBrainz rate limit: 1 request per second
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch music files"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'music'
    
    def get_priority(self) -> int:
        """MusicBrainz has high priority for music"""
        return 20
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch music metadata from MusicBrainz"""
        try:
            # Rate limiting
            self._rate_limit()
            
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            artist = parsed.get('artist')
            
            if not title:
                return None
            
            # Search for recording
            recording_id = self._search_recording(title, artist)
            if not recording_id:
                return None
            
            # Get recording details
            return self._get_recording_details(recording_id)
            
        except Exception as e:
            logger.error(f"Error fetching from MusicBrainz: {e}")
            return None
    
    def _rate_limit(self):
        """Enforce rate limiting"""
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        if time_since_last < self.min_request_interval:
            time.sleep(self.min_request_interval - time_since_last)
        self.last_request_time = time.time()
    
    def _search_recording(self, title: str, artist: Optional[str] = None) -> Optional[str]:
        """Search for a recording and return MBID"""
        try:
            query_parts = [f'recording:"{title}"']
            if artist:
                query_parts.append(f'artist:"{artist}"')
            
            query = ' AND '.join(query_parts)
            url = f"{self.API_BASE}/recording"
            params = {
                'query': query,
                'limit': 1,
                'fmt': 'json'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            if data.get('recordings') and len(data['recordings']) > 0:
                return data['recordings'][0].get('id')
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching MusicBrainz: {e}")
            return None
    
    def _get_recording_details(self, recording_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed recording information"""
        try:
            url = f"{self.API_BASE}/recording/{recording_id}"
            params = {
                'inc': 'artists+releases+tags',
                'fmt': 'json'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            # Extract artist info
            artists = data.get('artist-credit', [])
            artist_name = None
            if artists:
                artist_name = artists[0].get('name', '')
            
            # Extract release info
            releases = data.get('releases', [])
            album = None
            year = None
            if releases:
                release = releases[0]
                album = release.get('title')
                date = release.get('date')
                if date:
                    year = int(date.split('-')[0]) if '-' in date else None
            
            # Extract tags/genres
            tags = data.get('tags', [])
            genres = [tag.get('name') for tag in tags[:5]] if tags else []
            
            return {
                'title': data.get('title'),
                'artist': artist_name,
                'album': album,
                'year': year,
                'genres': genres,
                'musicbrainz_id': recording_id,
                'source': 'musicbrainz'
            }
            
        except Exception as e:
            logger.warning(f"Error getting MusicBrainz details: {e}")
            return None

