"""
AniList scraper - Anime metadata using AniList GraphQL API
"""

import requests
from typing import Dict, Optional, Any

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class AniListScraper(BaseFetcher):
    """Fetches anime metadata from AniList GraphQL API"""
    
    API_URL = "https://graphql.anilist.co"
    
    # GraphQL query for anime search and details
    SEARCH_QUERY = """
    query ($search: String) {
        Media(search: $search, type: ANIME) {
            id
            title {
                romaji
                english
                native
            }
            description
            startDate {
                year
                month
                day
            }
            endDate {
                year
                month
                day
            }
            averageScore
            genres
            studios {
                nodes {
                    name
                }
            }
            coverImage {
                large
                medium
            }
            bannerImage
            format
            status
        }
    }
    """
    
    def __init__(self):
        super().__init__("anilist")
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'User-Agent': 'RenameArrr/1.0'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Check if this is anime"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'anime'
    
    def get_priority(self) -> int:
        """AniList has medium priority for anime"""
        return 16  # After AniDB and Kitsu, before MyAnimeList
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch anime metadata from AniList"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            
            if not title:
                return None
            
            # Search and get anime details
            return self._search_and_get_details(title)
            
        except Exception as e:
            logger.error(f"Error fetching from AniList: {e}")
            return None
    
    def _search_and_get_details(self, title: str) -> Optional[Dict[str, Any]]:
        """Search for anime and get details using GraphQL"""
        try:
            variables = {
                'search': title
            }
            
            payload = {
                'query': self.SEARCH_QUERY,
                'variables': variables
            }
            
            response = self.session.post(self.API_URL, json=payload, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            if 'errors' in data:
                logger.warning(f"AniList API errors: {data['errors']}")
                return None
            
            media = data.get('data', {}).get('Media')
            if not media:
                return None
            
            # Extract title (prefer English, fallback to romaji)
            title_obj = media.get('title', {})
            title_english = title_obj.get('english') or title_obj.get('romaji')
            title_native = title_obj.get('native')
            
            # Extract year from start date
            start_date = media.get('startDate', {})
            year = start_date.get('year')
            
            # Extract genres
            genres = media.get('genres', [])
            
            # Extract studios
            studios = media.get('studios', {}).get('nodes', [])
            studio_name = studios[0].get('name') if studios else None
            
            # Extract rating (averageScore is out of 100, convert to 10)
            rating = media.get('averageScore')
            if rating:
                rating = rating / 10.0
            
            # Extract images
            cover_image = media.get('coverImage', {})
            poster_url = cover_image.get('large') or cover_image.get('medium')
            banner_url = media.get('bannerImage')
            
            # Clean description (remove HTML tags)
            description = media.get('description', '')
            if description:
                import re
                description = re.sub(r'<[^>]+>', '', description)
            
            return {
                'title': title_english,
                'original_title': title_native,
                'year': year,
                'plot': description,
                'rating': rating,
                'genres': genres,
                'studio': studio_name,
                'poster_url': poster_url,
                'banner_url': banner_url,
                'anilist_id': media.get('id'),
                'source': 'anilist'
            }
            
        except Exception as e:
            logger.warning(f"Error querying AniList: {e}")
            return None

