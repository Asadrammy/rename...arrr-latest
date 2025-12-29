"""
HD-Trailers.net scraper - Trailer URL fetching
"""

import requests
from bs4 import BeautifulSoup
from typing import Dict, Optional, Any, List
from urllib.parse import quote, urljoin
import re

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class HDTrailersScraper(BaseFetcher):
    """Scraper for HD-Trailers.net"""
    
    BASE_URL = "https://www.hd-trailers.net"
    SEARCH_URL = "https://www.hd-trailers.net/search.php"
    
    def __init__(self):
        super().__init__("hdtrailers")
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch trailers for movies"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'movie'
    
    def get_priority(self) -> int:
        """HD-Trailers has lower priority (specialized service)"""
        return 45
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch trailer URLs from HD-Trailers.net"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            year = parsed.get('year')
            
            if not title:
                return None
            
            # Search for trailers
            trailer_urls = self._search_trailers(title, year)
            if not trailer_urls:
                return None
            
            # Return metadata with trailer URLs
            # This fetcher primarily adds trailer URLs to existing metadata
            # So we return a minimal metadata dict focused on trailers
            metadata = {
                'trailer_urls': trailer_urls,
                'trailer_count': len(trailer_urls),
                'source': self.name
            }
            
            return metadata
            
        except Exception as e:
            logger.error(f"Error fetching from HD-Trailers.net: {e}")
            return None
    
    def _search_trailers(self, title: str, year: Optional[int] = None) -> List[str]:
        """Search HD-Trailers.net and return trailer URLs"""
        trailer_urls = []
        
        try:
            # HD-Trailers.net search
            search_params = f"q={quote(title)}"
            url = f"{self.SEARCH_URL}?{search_params}"
            
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Find movie links in search results
            # Look for links to movie pages
            movie_links = soup.find_all('a', href=re.compile(r'/movie/'))
            
            if not movie_links:
                return trailer_urls
            
            # Try to match by title and year
            matched_link = None
            for link in movie_links:
                link_text = link.get_text(strip=True).lower()
                title_lower = title.lower()
                
                # Check if title matches
                if title_lower in link_text or link_text in title_lower:
                    # If year is provided, check for year match
                    if year:
                        parent_text = ''
                        parent = link.find_parent(['div', 'li', 'td'])
                        if parent:
                            parent_text = parent.get_text()
                        if str(year) in parent_text:
                            matched_link = link
                            break
                    else:
                        matched_link = link
                        break
            
            # Use first result if no exact match
            if not matched_link and movie_links:
                matched_link = movie_links[0]
            
            if matched_link:
                movie_url = matched_link.get('href', '')
                if not movie_url.startswith('http'):
                    movie_url = urljoin(self.BASE_URL, movie_url)
                
                # Get trailer URLs from movie page
                trailer_urls = self._get_trailer_urls(movie_url)
            
            return trailer_urls
            
        except Exception as e:
            logger.warning(f"Error searching HD-Trailers.net: {e}")
            return trailer_urls
    
    def _get_trailer_urls(self, movie_url: str) -> List[str]:
        """Get trailer URLs from movie page"""
        trailer_urls = []
        
        try:
            response = self.session.get(movie_url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Look for trailer links - could be YouTube, Vimeo, or direct video links
            # Common patterns:
            # - YouTube: youtube.com/watch?v= or youtu.be/
            # - Vimeo: vimeo.com/
            # - Direct: .mp4, .mov, etc.
            
            # Find all links that might be trailers
            all_links = soup.find_all('a', href=True)
            
            for link in all_links:
                href = link.get('href', '')
                link_text = link.get_text(strip=True).lower()
                
                # Check if it's a trailer link
                is_trailer = (
                    'trailer' in link_text or
                    'watch' in link_text or
                    'video' in link_text or
                    re.search(r'youtube|youtu\.be|vimeo', href, re.I)
                )
                
                if is_trailer:
                    # Normalize URL
                    if not href.startswith('http'):
                        href = urljoin(self.BASE_URL, href)
                    
                    # Extract YouTube/Vimeo URLs
                    youtube_match = re.search(r'(?:youtube\.com/watch\?v=|youtu\.be/)([a-zA-Z0-9_-]+)', href)
                    if youtube_match:
                        video_id = youtube_match.group(1)
                        trailer_urls.append(f"https://www.youtube.com/watch?v={video_id}")
                    elif 'vimeo.com' in href:
                        trailer_urls.append(href)
                    elif href.endswith(('.mp4', '.mov', '.webm', '.mkv')):
                        # Direct video link
                        trailer_urls.append(href)
            
            # Also look for embedded videos
            iframes = soup.find_all('iframe', src=True)
            for iframe in iframes:
                src = iframe.get('src', '')
                if 'youtube' in src or 'vimeo' in src:
                    if src not in trailer_urls:
                        # Extract YouTube/Vimeo URL
                        youtube_match = re.search(r'(?:youtube\.com/embed/|youtu\.be/)([a-zA-Z0-9_-]+)', src)
                        if youtube_match:
                            video_id = youtube_match.group(1)
                            trailer_urls.append(f"https://www.youtube.com/watch?v={video_id}")
                        elif 'vimeo.com' in src:
                            trailer_urls.append(src)
            
            # Remove duplicates
            return list(set(trailer_urls))
            
        except Exception as e:
            logger.warning(f"Error getting trailer URLs from {movie_url}: {e}")
            return trailer_urls
    
    def normalize_metadata(self, metadata: Dict[str, Any]) -> Dict[str, Any]:
        """
        Normalize metadata - preserve trailer URLs
        """
        normalized = super().normalize_metadata(metadata)
        
        # Add trailer URLs to normalized metadata
        if 'trailer_urls' in metadata:
            normalized['trailer_urls'] = metadata['trailer_urls']
            normalized['trailer_count'] = metadata.get('trailer_count', len(metadata['trailer_urls']))
        
        return normalized

