"""
TVMaze API scraper for TV series metadata
"""

import requests
from typing import Dict, Optional, Any
from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class TVMazeScraper(BaseFetcher):
    """Fetches TV series metadata from TVMaze API"""
    
    def __init__(self):
        self.name = "TVMaze"
        self.base_url = "https://api.tvmaze.com"
        self.priority = 30  # Lower priority than TheTVDB
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Check if this fetcher can handle the file"""
        media_type = file_info.get('media_type', '').lower()
        return media_type in ['series', 'anime']
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Fetch metadata from TVMaze
        
        Args:
            file_info: File identification result
            
        Returns:
            Metadata dictionary or None
        """
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            year = parsed.get('year')
            season = parsed.get('season')
            episode = parsed.get('episode')
            
            if not title:
                return None
            
            # Search for show
            search_url = f"{self.base_url}/search/shows"
            params = {"q": title}
            if year:
                params["q"] = f"{title} {year}"
            
            response = requests.get(search_url, params=params, timeout=10)
            response.raise_for_status()
            results = response.json()
            
            if not results:
                return None
            
            # Get the first result (best match)
            show_data = results[0].get('show', results[0])
            show_id = show_data.get('id')
            
            if not show_id:
                return None
            
            # Get show details
            show_url = f"{self.base_url}/shows/{show_id}"
            response = requests.get(show_url, timeout=10)
            response.raise_for_status()
            show = response.json()
            
            # Build metadata
            metadata = {
                'title': show.get('name', title),
                'year': show.get('premiered', '').split('-')[0] if show.get('premiered') else year,
                'plot': self._clean_html(show.get('summary', '')),
                'rating': show.get('rating', {}).get('average'),
                'genres': show.get('genres', []),
                'network': show.get('network', {}).get('name') if show.get('network') else None,
                'status': show.get('status'),
                'runtime': show.get('runtime'),
                'language': show.get('language'),
                'tvmaze_id': show_id,
                'url': show.get('url'),
                'image_url': show.get('image', {}).get('original') if show.get('image') else None,
            }
            
            # Get episode info if available
            if season and episode:
                episode_data = self._get_episode(show_id, season, episode)
                if episode_data:
                    metadata['episode_title'] = episode_data.get('name')
                    metadata['episode_plot'] = self._clean_html(episode_data.get('summary', ''))
                    metadata['episode_airdate'] = episode_data.get('airdate')
                    metadata['episode_image'] = episode_data.get('image', {}).get('original') if episode_data.get('image') else None
            
            return metadata
            
        except requests.exceptions.RequestException as e:
            logger.warning(f"TVMaze API error: {e}")
            return None
        except Exception as e:
            logger.error(f"Error fetching from TVMaze: {e}")
            return None
    
    def _get_episode(self, show_id: int, season: int, episode: int) -> Optional[Dict[str, Any]]:
        """Get specific episode information"""
        try:
            url = f"{self.base_url}/shows/{show_id}/episodebynumber"
            params = {"season": season, "number": episode}
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.debug(f"Error fetching episode from TVMaze: {e}")
            return None
    
    def _clean_html(self, text: Optional[str]) -> str:
        """Remove HTML tags from text"""
        if not text:
            return ""
        import re
        return re.sub(r'<[^>]+>', '', text).strip()
    
    def normalize_metadata(self, metadata: Dict[str, Any]) -> Dict[str, Any]:
        """Normalize metadata to standard format"""
        normalized = {
            'title': metadata.get('title'),
            'year': int(metadata.get('year', 0)) if metadata.get('year') else None,
            'plot': metadata.get('plot'),
            'rating': float(metadata.get('rating', 0)) if metadata.get('rating') else None,
            'genres': metadata.get('genres', []),
            'network': metadata.get('network'),
            'status': metadata.get('status'),
            'runtime': metadata.get('runtime'),
            'language': metadata.get('language'),
            'poster_url': metadata.get('image_url'),
            'episode_title': metadata.get('episode_title'),
            'episode_plot': metadata.get('episode_plot'),
            'episode_airdate': metadata.get('episode_airdate'),
            'episode_image': metadata.get('episode_image'),
        }
        return {k: v for k, v in normalized.items() if v is not None}
    
    def get_priority(self) -> int:
        """Get fetcher priority (lower = higher priority)"""
        return self.priority

