"""
IMDb scraper - Movies and TV series metadata
"""

import requests
from bs4 import BeautifulSoup
from typing import Dict, Optional, Any, List
from urllib.parse import quote, urljoin
import re

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class IMDbScraper(BaseFetcher):
    """Scraper for IMDb"""
    
    BASE_URL = "https://www.imdb.com"
    SEARCH_URL = "https://www.imdb.com/find"
    
    def __init__(self):
        super().__init__("imdb")
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch movies and TV series"""
        media_type = file_info.get('media_type', '').lower()
        return media_type in ('movie', 'series')
    
    def get_priority(self) -> int:
        """IMDb has lower priority (scraping, slower)"""
        return 40
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch metadata from IMDb"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            year = parsed.get('year')
            
            if not title:
                return None
            
            # Search for title
            imdb_id = self._search_imdb(title, year)
            if not imdb_id:
                return None
            
            # Get details
            return self._get_details(imdb_id)
            
        except Exception as e:
            logger.error(f"Error fetching from IMDb: {e}")
            return None
    
    def _search_imdb(self, title: str, year: Optional[int] = None) -> Optional[str]:
        """Search IMDb and return ID"""
        try:
            url = f"{self.SEARCH_URL}?q={quote(title)}&s=tt&ttype=ft"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Find first result using modern IMDb HTML structure
            result_item = soup.find('li', class_='ipc-metadata-list-summary-item')
            if result_item:
                title_link = result_item.find('a', href=re.compile(r'/title/tt\d+'))
                if title_link:
                    href = title_link.get('href', '')
                    match = re.search(r'/title/(tt\d+)/', href)
                    if match:
                        return match.group(1)
            
            # Fallback: try to find any link with /title/tt pattern
            fallback_link = soup.find('a', href=re.compile(r'/title/tt\d+'))
            if fallback_link:
                href = fallback_link.get('href', '')
                match = re.search(r'/title/(tt\d+)/', href)
                if match:
                    return match.group(1)
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching IMDb: {e}")
            return None
    
    def _search_imdb_multiple(self, title: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Search IMDb and return multiple results with details"""
        results = []
        try:
            url = f"{self.SEARCH_URL}?q={quote(title)}&s=tt&ttype=ft"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Find all results using modern IMDb HTML structure
            # IMDb now uses <li class="ipc-metadata-list-summary-item">
            result_items = soup.find_all('li', class_='ipc-metadata-list-summary-item')[:limit]
            
            for result_item in result_items:
                # Find the title link - look for link with ref_=fn_t_ (title link) or any /title/tt link
                title_link = result_item.find('a', href=re.compile(r'/title/tt\d+.*ref_=fn_t'))
                if not title_link:
                    # Fallback to any /title/tt link
                    title_link = result_item.find('a', href=re.compile(r'/title/tt\d+'))
                
                if not title_link:
                    continue
                
                href = title_link.get('href', '')
                match = re.search(r'/title/(tt\d+)/', href)
                if not match:
                    continue
                
                imdb_id = match.group(1)
                title_text = title_link.get_text(strip=True)
                
                # If title is empty, try to find it in an h3 or other heading
                if not title_text:
                    h3 = result_item.find('h3')
                    if h3:
                        title_link_in_h3 = h3.find('a', href=re.compile(r'/title/tt\d+'))
                        if title_link_in_h3:
                            title_text = title_link_in_h3.get_text(strip=True)
                
                # Extract year from metadata spans
                # Year is in a span with class containing 'cli-title-metadata-item'
                year = None
                # Find all spans and check for year pattern
                all_spans = result_item.find_all('span')
                for span in all_spans:
                    span_text = span.get_text(strip=True)
                    # Check if this span contains only a 4-digit year (likely the year)
                    year_match = re.search(r'^(19|20\d{2})$', span_text)
                    if year_match:
                        try:
                            year = int(year_match.group(0))
                            break
                        except:
                            pass
                
                # If year not found, try searching all text for first 4-digit year
                if year is None:
                    result_text = result_item.get_text()
                    year_match = re.search(r'\b(19|20\d{2})\b', result_text)
                    if year_match:
                        try:
                            year = int(year_match.group(0))
                        except:
                            pass
                
                # Get type (Movie, TV Series, etc.)
                # Type information might be in the URL structure or metadata
                # For now, we'll leave it as None since it's not critical for search results
                media_type = None
                
                results.append({
                    'imdb_id': imdb_id,
                    'title': title_text,
                    'year': year,
                    'type': media_type,
                    'url': f"{self.BASE_URL}/title/{imdb_id}/"
                })
            
            return results
            
        except Exception as e:
            logger.warning(f"Error searching IMDb: {e}", exc_info=True)
            return results
    
    def _get_details(self, imdb_id: str) -> Optional[Dict[str, Any]]:
        """Get movie/TV details from IMDb"""
        try:
            url = f"{self.BASE_URL}/title/{imdb_id}/"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            metadata = {
                'title': None,
                'year': None,
                'plot': None,
                'rating': None,
                'genres': [],
                'directors': [],
                'actors': [],
            }
            
            # Extract title
            title_elem = soup.find('h1', class_='sc-b73cd867-0')
            if not title_elem:
                title_elem = soup.find('h1')
            if title_elem:
                metadata['title'] = title_elem.get_text(strip=True)
            
            # Extract year
            year_elem = soup.find('span', class_='sc-8c396aa2-2')
            if year_elem:
                year_text = year_elem.get_text(strip=True)
                year_match = re.search(r'\b(19|20\d{2})\b', year_text)
                if year_match:
                    metadata['year'] = int(year_match.group(1))
            
            # Extract plot
            plot_elem = soup.find('span', {'data-testid': 'plot-xl'})
            if not plot_elem:
                plot_elem = soup.find('div', class_='summary_text')
            if plot_elem:
                metadata['plot'] = plot_elem.get_text(strip=True)
            
            # Extract rating
            rating_elem = soup.find('span', class_='sc-7ab21ed2-1')
            if rating_elem:
                try:
                    metadata['rating'] = float(rating_elem.get_text(strip=True))
                except:
                    pass
            
            # Extract genres
            genre_links = soup.find_all('a', href=re.compile(r'/genre/'))
            metadata['genres'] = [link.get_text(strip=True) for link in genre_links[:5]]
            
            return metadata if metadata.get('title') else None
            
        except Exception as e:
            logger.error(f"Error getting IMDb details: {e}")
            return None

