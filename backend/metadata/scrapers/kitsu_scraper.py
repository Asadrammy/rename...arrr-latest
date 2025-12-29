"""
Kitsu API scraper for anime metadata
"""

import requests
from typing import Dict, Optional, Any
from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class KitsuScraper(BaseFetcher):
    """Fetches anime metadata from Kitsu API"""
    
    def __init__(self):
        self.name = "Kitsu"
        self.base_url = "https://kitsu.io/api/edge"
        self.priority = 25  # Higher priority for anime
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Check if this fetcher can handle the file - only handle anime, not regular TV series"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'anime'
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Fetch metadata from Kitsu
        
        Args:
            file_info: File identification result
            
        Returns:
            Metadata dictionary or None
        """
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            season = parsed.get('season')
            episode = parsed.get('episode')
            
            if not title:
                return None
            
            # Search for anime
            search_url = f"{self.base_url}/anime"
            params = {
                "filter[text]": title,
                "page[limit]": 1
            }
            
            response = requests.get(search_url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            if not data.get('data'):
                return None
            
            anime_data = data['data'][0]
            attributes = anime_data.get('attributes', {})
            
            # Build metadata
            metadata = {
                'title': attributes.get('canonicalTitle') or attributes.get('titles', {}).get('en'),
                'year': attributes.get('startDate', '').split('-')[0] if attributes.get('startDate') else None,
                'plot': attributes.get('synopsis', ''),
                'rating': float(attributes.get('averageRating', 0)) / 10 if attributes.get('averageRating') else None,
                'genres': [rel.get('attributes', {}).get('name') for rel in attributes.get('genres', {}).get('data', [])],
                'status': attributes.get('status'),
                'episode_count': attributes.get('episodeCount'),
                'episode_length': attributes.get('episodeLength'),
                'age_rating': attributes.get('ageRating'),
                'kitsu_id': anime_data.get('id'),
                'poster_url': attributes.get('posterImage', {}).get('original') if attributes.get('posterImage') else None,
                'cover_url': attributes.get('coverImage', {}).get('original') if attributes.get('coverImage') else None,
            }
            
            # Get episode info if available
            if season and episode:
                episode_data = self._get_episode(anime_data.get('id'), season, episode)
                if episode_data:
                    ep_attrs = episode_data.get('attributes', {})
                    metadata['episode_title'] = ep_attrs.get('canonicalTitle') or ep_attrs.get('titles', {}).get('en')
                    metadata['episode_plot'] = ep_attrs.get('synopsis', '')
                    metadata['episode_airdate'] = ep_attrs.get('airdate')
                    metadata['episode_image'] = ep_attrs.get('thumbnail', {}).get('original') if ep_attrs.get('thumbnail') else None
            
            return metadata
            
        except requests.exceptions.RequestException as e:
            logger.warning(f"Kitsu API error: {e}")
            return None
        except Exception as e:
            logger.error(f"Error fetching from Kitsu: {e}")
            return None
    
    def _get_episode(self, anime_id: str, season: int, episode: int) -> Optional[Dict[str, Any]]:
        """Get specific episode information"""
        try:
            # Kitsu uses episode numbers, not season/episode
            # We'll try to find the episode by number
            url = f"{self.base_url}/anime/{anime_id}/episodes"
            params = {
                "filter[number]": episode,
                "page[limit]": 1
            }
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            if data.get('data'):
                return data['data'][0]
            return None
        except Exception as e:
            logger.debug(f"Error fetching episode from Kitsu: {e}")
            return None
    
    def normalize_metadata(self, metadata: Dict[str, Any]) -> Dict[str, Any]:
        """Normalize metadata to standard format"""
        normalized = {
            'title': metadata.get('title'),
            'year': int(metadata.get('year', 0)) if metadata.get('year') else None,
            'plot': metadata.get('plot'),
            'rating': float(metadata.get('rating', 0)) if metadata.get('rating') else None,
            'genres': metadata.get('genres', []),
            'status': metadata.get('status'),
            'episode_count': metadata.get('episode_count'),
            'episode_length': metadata.get('episode_length'),
            'age_rating': metadata.get('age_rating'),
            'poster_url': metadata.get('poster_url'),
            'cover_url': metadata.get('cover_url'),
            'episode_title': metadata.get('episode_title'),
            'episode_plot': metadata.get('episode_plot'),
            'episode_airdate': metadata.get('episode_airdate'),
            'episode_image': metadata.get('episode_image'),
        }
        return {k: v for k, v in normalized.items() if v is not None}
    
    def get_priority(self) -> int:
        """Get fetcher priority (lower = higher priority)"""
        return self.priority

