"""
MyAnimeList scraper - Anime metadata using MyAnimeList API
"""

import requests
from typing import Dict, Optional, Any
from urllib.parse import quote

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger
from utils.config import Config


class MyAnimeListScraper(BaseFetcher):
    """Fetches anime metadata from MyAnimeList API"""
    
    API_BASE = "https://api.myanimelist.net/v2"
    
    def __init__(self):
        super().__init__("myanimelist")
        self.config = Config()
        self.client_id = self.config.get('myanimelist_client_id')
        self.session = requests.Session()
        # MyAnimeList requires Client-ID header
        if self.client_id:
            self.session.headers.update({
                'X-MAL-CLIENT-ID': self.client_id
            })
        else:
            # Try without auth (limited functionality)
            self.session.headers.update({
                'User-Agent': 'RenameArrr/1.0'
            })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Check if this is anime"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'anime'
    
    def get_priority(self) -> int:
        """MyAnimeList has medium priority for anime"""
        return 18  # After AniDB and Kitsu
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch anime metadata from MyAnimeList"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            
            if not title:
                return None
            
            # Search for anime
            anime_id = self._search_anime(title)
            if not anime_id:
                return None
            
            # Get anime details
            return self._get_anime_details(anime_id)
            
        except Exception as e:
            logger.error(f"Error fetching from MyAnimeList: {e}")
            return None
    
    def _search_anime(self, title: str) -> Optional[int]:
        """Search for anime and return ID"""
        try:
            url = f"{self.API_BASE}/anime"
            params = {
                'q': title,
                'limit': 1,
                'fields': 'id,title,main_picture'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            if data.get('data') and len(data['data']) > 0:
                return data['data'][0]['node'].get('id')
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching MyAnimeList: {e}")
            return None
    
    def _get_anime_details(self, anime_id: int) -> Optional[Dict[str, Any]]:
        """Get detailed anime information"""
        try:
            url = f"{self.API_BASE}/anime/{anime_id}"
            params = {
                'fields': 'id,title,alternative_titles,main_picture,start_date,end_date,synopsis,mean,rank,popularity,genres,studios,source,status'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            # Extract year from start_date
            year = None
            start_date = data.get('start_date')
            if start_date:
                year = int(start_date.split('-')[0]) if '-' in start_date else None
            
            # Extract genres
            genres = []
            genre_list = data.get('genres', [])
            for genre in genre_list:
                genres.append(genre.get('name'))
            
            # Extract studios
            studios = []
            studio_list = data.get('studios', [])
            for studio in studio_list:
                studios.append(studio.get('name'))
            
            # Extract alternative titles
            alt_titles = data.get('alternative_titles', {})
            original_title = alt_titles.get('en', alt_titles.get('synonyms', [None])[0])
            
            # Extract poster
            main_picture = data.get('main_picture', {})
            poster_url = main_picture.get('large') or main_picture.get('medium')
            
            return {
                'title': data.get('title'),
                'original_title': original_title,
                'year': year,
                'plot': data.get('synopsis'),
                'rating': data.get('mean'),
                'genres': genres,
                'studio': studios[0] if studios else None,
                'poster_url': poster_url,
                'myanimelist_id': anime_id,
                'source': 'myanimelist'
            }
            
        except Exception as e:
            logger.warning(f"Error getting MyAnimeList details: {e}")
            return None

