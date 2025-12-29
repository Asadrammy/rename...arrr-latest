"""
TMDB (TheMovieDB) scraper - Movies and TV series metadata
"""

import requests
from typing import Dict, Optional, Any
from urllib.parse import quote

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger
from utils.config import Config


class TMDBScraper(BaseFetcher):
    """Scraper for TheMovieDB"""
    
    API_BASE = "https://api.themoviedb.org/3"
    IMAGE_BASE = "https://image.tmdb.org/t/p/original"
    
    def __init__(self):
        super().__init__("tmdb")
        self.config = Config()
        self.api_key = self.config.get('tmdb_api_key')
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch movies and TV series"""
        media_type = file_info.get('media_type', '').lower()
        return media_type in ('movie', 'series')
    
    def get_priority(self) -> int:
        """TMDB has medium priority (API, not scraper)"""
        return 30
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch metadata from TMDB"""
        try:
            if not self.api_key:
                logger.warning("TMDB API key not configured")
                return None
            
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            year = parsed.get('year')
            media_type = file_info.get('media_type', '').lower()
            
            if not title:
                return None
            
            # Search for media
            if media_type == 'movie':
                return self._search_movie(title, year)
            else:
                return self._search_tv(title, year)
                
        except Exception as e:
            logger.error(f"Error fetching from TMDB: {e}")
            return None
    
    def _search_movie(self, title: str, year: Optional[int] = None) -> Optional[Dict[str, Any]]:
        """Search for movie"""
        try:
            url = f"{self.API_BASE}/search/movie"
            params = {
                'api_key': self.api_key,
                'query': title,
                'language': 'en-US'
            }
            if year:
                params['year'] = year
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            results = data.get('results', [])
            
            if not results:
                return None
            
            # Get first result
            movie_id = results[0].get('id')
            return self._get_movie_details(movie_id)
            
        except Exception as e:
            logger.warning(f"Error searching TMDB for movie: {e}")
            return None
    
    def _get_movie_details(self, movie_id: int) -> Optional[Dict[str, Any]]:
        """Get movie details"""
        try:
            url = f"{self.API_BASE}/movie/{movie_id}"
            params = {
                'api_key': self.api_key,
                'language': 'en-US'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            metadata = {
                'title': data.get('title'),
                'original_title': data.get('original_title'),
                'year': self._extract_year(data.get('release_date')),
                'plot': data.get('overview'),
                'rating': data.get('vote_average'),
                'genres': [g.get('name') for g in data.get('genres', [])],
                'poster_url': f"{self.IMAGE_BASE}{data.get('poster_path', '')}" if data.get('poster_path') else None,
                'fanart_url': f"{self.IMAGE_BASE}{data.get('backdrop_path', '')}" if data.get('backdrop_path') else None,
            }
            
            return metadata if metadata.get('title') else None
            
        except Exception as e:
            logger.warning(f"Error getting TMDB movie details: {e}")
            return None
    
    def _search_tv(self, title: str, year: Optional[int] = None) -> Optional[Dict[str, Any]]:
        """Search for TV series"""
        try:
            url = f"{self.API_BASE}/search/tv"
            params = {
                'api_key': self.api_key,
                'query': title,
                'language': 'en-US'
            }
            if year:
                params['first_air_date_year'] = year
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            results = data.get('results', [])
            
            if not results:
                return None
            
            # Get first result
            tv_id = results[0].get('id')
            return self._get_tv_details(tv_id)
            
        except Exception as e:
            logger.warning(f"Error searching TMDB for TV: {e}")
            return None
    
    def _get_tv_details(self, tv_id: int) -> Optional[Dict[str, Any]]:
        """Get TV series details"""
        try:
            url = f"{self.API_BASE}/tv/{tv_id}"
            params = {
                'api_key': self.api_key,
                'language': 'en-US'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            metadata = {
                'title': data.get('name'),
                'original_title': data.get('original_name'),
                'year': self._extract_year(data.get('first_air_date')),
                'plot': data.get('overview'),
                'rating': data.get('vote_average'),
                'genres': [g.get('name') for g in data.get('genres', [])],
                'studio': data.get('networks', [{}])[0].get('name') if data.get('networks') else None,
                'poster_url': f"{self.IMAGE_BASE}{data.get('poster_path', '')}" if data.get('poster_path') else None,
                'fanart_url': f"{self.IMAGE_BASE}{data.get('backdrop_path', '')}" if data.get('backdrop_path') else None,
            }
            
            return metadata if metadata.get('title') else None
            
        except Exception as e:
            logger.warning(f"Error getting TMDB TV details: {e}")
            return None

