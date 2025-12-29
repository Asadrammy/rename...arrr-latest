"""
AniDB scraper - Direct website scraping for anime metadata
"""

import re
import requests
from bs4 import BeautifulSoup
from typing import Dict, Optional, Any
from urllib.parse import quote, urljoin

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class AniDBScraper(BaseFetcher):
    """Scraper for AniDB anime database"""
    
    BASE_URL = "https://anidb.net"
    SEARCH_URL = "https://anidb.net/search"
    
    def __init__(self):
        super().__init__("anidb")
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Check if this is anime - only handle anime, not regular TV series"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'anime'
    
    def get_priority(self) -> int:
        """AniDB has high priority for anime (scraper = lower number)"""
        return 10
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch anime metadata from AniDB"""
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
            logger.error(f"Error fetching from AniDB: {e}")
            return None
    
    def _search_anime(self, title: str) -> Optional[str]:
        """Search for anime and return ID"""
        try:
            # Clean title
            search_title = re.sub(r'[^\w\s]', '', title).strip()
            
            # Try direct search
            search_url = f"{self.SEARCH_URL}?adb.search={quote(search_title)}"
            response = self.session.get(search_url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Look for anime results
            results = soup.find_all('a', href=re.compile(r'/anime/\d+'))
            if results:
                # Get first result
                href = results[0].get('href', '')
                match = re.search(r'/anime/(\d+)', href)
                if match:
                    return match.group(1)
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching AniDB: {e}")
            return None
    
    def _get_anime_details(self, anime_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed anime information"""
        try:
            url = f"{self.BASE_URL}/anime/{anime_id}"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            metadata = {
                'title': None,
                'original_title': None,
                'year': None,
                'plot': None,
                'rating': None,
                'genres': [],
                'poster_url': None,
                'fanart_url': None,
            }
            
            # Extract title
            title_elem = soup.find('h1', class_='anime-title') or soup.find('h1')
            if title_elem:
                metadata['title'] = title_elem.get_text(strip=True)
            
            # Extract plot/description
            desc_elem = soup.find('div', class_='description') or soup.find('div', {'id': 'description'})
            if desc_elem:
                metadata['plot'] = desc_elem.get_text(strip=True)
            
            # Extract year
            year_elem = soup.find(string=re.compile(r'\b(19|20)\d{2}\b'))
            if year_elem:
                year_match = re.search(r'\b(19|20\d{2})\b', year_elem)
                if year_match:
                    metadata['year'] = int(year_match.group(1))
            
            # Extract poster
            poster_elem = soup.find('img', class_='poster') or soup.find('img', {'id': 'poster'})
            if poster_elem:
                poster_url = poster_elem.get('src') or poster_elem.get('data-src')
                if poster_url:
                    metadata['poster_url'] = urljoin(self.BASE_URL, poster_url)
            
            # Extract genres - filter out maintenance tags and descriptions
            # AniDB has different tag types: genres, maintenance tags, content indicators, etc.
            genre_elems = soup.find_all('a', href=re.compile(r'/tag/\d+'))
            genres = []
            
            # Maintenance tag patterns to exclude
            maintenance_patterns = [
                r'no description set',
                r'cast missing',
                r'maintenance',
                r'content indicator',
                r'element',
                r'origin',
            ]
            
            # Common genre keywords (to help identify real genres)
            genre_keywords = [
                'action', 'adventure', 'comedy', 'drama', 'fantasy', 'horror',
                'mystery', 'romance', 'sci-fi', 'thriller', 'sports', 'slice of life',
                'mecha', 'supernatural', 'magical', 'school', 'shounen', 'shoujo',
                'seinen', 'josei', 'ecchi', 'harem', 'isekai', 'yuri', 'yaoi',
                'manga', 'manhua', 'manhwa', 'violence', 'gore', 'psychological'
            ]
            
            for elem in genre_elems:
                genre_text = elem.get_text(strip=True)
                
                # Skip if empty
                if not genre_text:
                    continue
                
                # Extract just the first line/word (genre name, not description)
                if '\n' in genre_text:
                    genre_text = genre_text.split('\n')[0].strip()
                
                # Remove descriptions (usually after first sentence or colon)
                if '.' in genre_text and len(genre_text) > 30:
                    genre_text = genre_text.split('.')[0].strip()
                if ':' in genre_text and len(genre_text) > 30:
                    genre_text = genre_text.split(':')[0].strip()
                
                # Skip maintenance tags
                genre_lower = genre_text.lower()
                if any(re.search(pattern, genre_lower) for pattern in maintenance_patterns):
                    continue
                
                # Skip if it's too long (likely a description, not a genre name)
                if len(genre_text) > 30:
                    continue
                
                # Skip if it's all uppercase (often maintenance tags like "CAST MISSING")
                if genre_text.isupper() and len(genre_text) > 5:
                    continue
                
                # Prefer tags that match genre keywords or are short (likely genres)
                is_likely_genre = (
                    any(keyword in genre_lower for keyword in genre_keywords) or
                    len(genre_text) <= 20
                )
                
                if is_likely_genre and genre_text not in genres:
                    genres.append(genre_text)
                
                # Limit to 10 genres
                if len(genres) >= 10:
                    break
            
            metadata['genres'] = genres
            
            return metadata if metadata.get('title') else None
            
        except Exception as e:
            logger.error(f"Error getting AniDB details: {e}")
            return None

