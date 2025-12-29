"""
OFDB (Online-Filmdatenbank) scraper - German movie database
"""

import requests
from bs4 import BeautifulSoup
from typing import Dict, Optional, Any
from urllib.parse import quote, urljoin
import re

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class OfdbScraper(BaseFetcher):
    """Scraper for OFDB (German movie database)"""
    
    BASE_URL = "https://www.ofdb.de"
    SEARCH_URL = "https://www.ofdb.de/view.php?page=suchergebnis&Kat=Titel"
    
    def __init__(self):
        super().__init__("ofdb")
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch movies"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'movie'
    
    def get_priority(self) -> int:
        """OFDB has medium priority (after TMDB, before IMDb fallback)"""
        return 30
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch metadata from OFDB"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            year = parsed.get('year')
            
            if not title:
                return None
            
            # Search for movie
            movie_id = self._search_movie(title, year)
            if not movie_id:
                return None
            
            # Get details
            return self._get_details(movie_id)
            
        except Exception as e:
            logger.error(f"Error fetching from OFDB: {e}")
            return None
    
    def _search_movie(self, title: str, year: Optional[int] = None) -> Optional[str]:
        """Search OFDB and return movie ID"""
        try:
            # OFDB search URL format
            search_params = f"SText={quote(title)}"
            url = f"{self.SEARCH_URL}&{search_params}"
            
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Find search results - OFDB typically lists results in a table
            # Look for links to movie pages (pattern: view.php?page=film&fid=XXXXX)
            results = soup.find_all('a', href=re.compile(r'view\.php\?page=film&fid=\d+'))
            
            if not results:
                return None
            
            # Try to match by year if provided
            if year:
                for link in results:
                    # Check the parent row/cell for year information
                    parent = link.find_parent(['tr', 'td', 'div'])
                    if parent:
                        text = parent.get_text()
                        # Look for year in the text
                        year_match = re.search(r'\b(' + str(year) + r')\b', text)
                        if year_match:
                            href = link.get('href', '')
                            fid_match = re.search(r'fid=(\d+)', href)
                            if fid_match:
                                return fid_match.group(1)
            
            # If no year match or no year provided, use first result
            if results:
                href = results[0].get('href', '')
                fid_match = re.search(r'fid=(\d+)', href)
                if fid_match:
                    return fid_match.group(1)
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching OFDB: {e}")
            return None
    
    def _get_details(self, movie_id: str) -> Optional[Dict[str, Any]]:
        """Get movie details from OFDB"""
        try:
            url = f"{self.BASE_URL}/view.php?page=film&fid={movie_id}"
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
                'directors': [],
                'actors': [],
                'poster_url': None,
                'fanart_url': None,
                'studio': None,
                'premiered': None
            }
            
            # Extract title (usually in h1 or h2)
            title_elem = soup.find('h1') or soup.find('h2')
            if title_elem:
                title_text = title_elem.get_text(strip=True)
                # Remove year if present
                title_text = re.sub(r'\s*\(\d{4}\)\s*$', '', title_text)
                metadata['title'] = title_text
                metadata['original_title'] = title_text  # OFDB is German, use as original
            
            # Extract year
            year_elem = soup.find(string=re.compile(r'\b\d{4}\b'))
            if year_elem:
                year_match = re.search(r'\b(19|20)\d{2}\b', year_elem)
                if year_match:
                    try:
                        metadata['year'] = int(year_match.group())
                        metadata['premiered'] = f"{metadata['year']}-01-01"
                    except ValueError:
                        pass
            
            # Extract plot (usually in a description section)
            plot_elem = soup.find('div', class_=re.compile(r'inhal|beschreib|plot', re.I))
            if not plot_elem:
                plot_elem = soup.find('p', string=re.compile(r'.{50,}'))  # Long paragraphs
            if plot_elem:
                metadata['plot'] = plot_elem.get_text(strip=True)
            
            # Extract rating (OFDB rating is typically out of 10)
            rating_elem = soup.find(string=re.compile(r'Bewertung|Rating|Note', re.I))
            if rating_elem:
                rating_parent = rating_elem.find_parent()
                if rating_parent:
                    rating_text = rating_parent.get_text()
                    rating_match = re.search(r'(\d+[,.]?\d*)', rating_text)
                    if rating_match:
                        try:
                            rating = float(rating_match.group(1).replace(',', '.'))
                            # Convert to 10-point scale if needed
                            if rating <= 10:
                                metadata['rating'] = rating
                        except ValueError:
                            pass
            
            # Extract genres
            genre_elem = soup.find(string=re.compile(r'Genre', re.I))
            if genre_elem:
                genre_parent = genre_elem.find_parent()
                if genre_parent:
                    genre_text = genre_parent.get_text()
                    # Extract genre names (typically comma-separated)
                    genres = [g.strip() for g in re.split(r'[,;]', genre_text) if g.strip() and g.strip().lower() != 'genre']
                    metadata['genres'] = genres[:5]  # Limit to 5 genres
            
            # Extract directors
            director_elem = soup.find(string=re.compile(r'Regie|Director', re.I))
            if director_elem:
                director_parent = director_elem.find_parent()
                if director_parent:
                    director_links = director_parent.find_all('a')
                    directors = [link.get_text(strip=True) for link in director_links if link.get_text(strip=True)]
                    metadata['directors'] = directors[:3]  # Limit to 3 directors
            
            # Extract actors (Darsteller/Cast)
            actor_elem = soup.find(string=re.compile(r'Darsteller|Cast|Schauspieler', re.I))
            if actor_elem:
                actor_parent = actor_elem.find_parent()
                if actor_parent:
                    actor_links = actor_parent.find_all('a')
                    actors = [link.get_text(strip=True) for link in actor_links if link.get_text(strip=True)]
                    metadata['actors'] = actors[:10]  # Limit to 10 actors
            
            # Extract poster/image
            poster_elem = soup.find('img', src=re.compile(r'film|poster|cover', re.I))
            if poster_elem:
                poster_src = poster_elem.get('src', '')
                if poster_src:
                    if poster_src.startswith('http'):
                        metadata['poster_url'] = poster_src
                    else:
                        metadata['poster_url'] = urljoin(self.BASE_URL, poster_src)
            
            # Only return if we have at least a title
            if metadata['title']:
                return self.normalize_metadata(metadata)
            
            return None
            
        except Exception as e:
            logger.warning(f"Error getting OFDB details: {e}")
            return None

