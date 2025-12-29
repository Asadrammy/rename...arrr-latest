"""
Ebook identification - Similar to Calibre, using OpenLibrary and Goodreads
"""

import requests
from typing import Dict, Optional, Any, List
from urllib.parse import quote
import re

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger


class OpenLibraryScraper(BaseFetcher):
    """Fetches ebook metadata from OpenLibrary API"""
    
    API_BASE = "https://openlibrary.org"
    
    def __init__(self):
        super().__init__("openlibrary")
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch ebook files"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'ebook'
    
    def get_priority(self) -> int:
        """OpenLibrary has high priority for ebooks"""
        return 20
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch ebook metadata from OpenLibrary"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            author = parsed.get('author')
            
            if not title:
                return None
            
            # Search for book
            book_id = self._search_book(title, author)
            if not book_id:
                return None
            
            # Get book details
            return self._get_book_details(book_id)
            
        except Exception as e:
            logger.error(f"Error fetching from OpenLibrary: {e}")
            return None
    
    def _search_book(self, title: str, author: Optional[str] = None) -> Optional[str]:
        """Search for a book and return OLID"""
        try:
            query = title
            if author:
                query = f"{title} {author}"
            
            url = f"{self.API_BASE}/search.json"
            params = {
                'q': query,
                'limit': 1
            }
            
            response = self.session.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            if data.get('docs') and len(data['docs']) > 0:
                return data['docs'][0].get('key', '').replace('/works/', '')
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching OpenLibrary: {e}")
            return None
    
    def _get_book_details(self, work_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed book information"""
        try:
            url = f"{self.API_BASE}/works/{work_id}.json"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            # Extract authors
            authors = []
            author_keys = data.get('authors', [])
            for author_ref in author_keys[:3]:  # Limit to 3 authors
                author_key = author_ref.get('author', {}).get('key', '')
                if author_key:
                    author_name = self._get_author_name(author_key)
                    if author_name:
                        authors.append(author_name)
            
            # Extract subjects/genres
            subjects = data.get('subjects', [])[:5]
            
            # Extract publication date
            first_publish_date = data.get('first_publish_date')
            year = None
            if first_publish_date:
                year_match = re.search(r'\d{4}', first_publish_date)
                if year_match:
                    year = int(year_match.group())
            
            return {
                'title': data.get('title'),
                'authors': authors,
                'year': year,
                'genres': subjects,
                'openlibrary_id': work_id,
                'source': 'openlibrary'
            }
            
        except Exception as e:
            logger.warning(f"Error getting OpenLibrary details: {e}")
            return None
    
    def _get_author_name(self, author_key: str) -> Optional[str]:
        """Get author name from author key"""
        try:
            url = f"{self.API_BASE}{author_key}.json"
            response = self.session.get(url, timeout=5)
            response.raise_for_status()
            data = response.json()
            return data.get('name')
        except:
            return None


class GoodreadsScraper(BaseFetcher):
    """Fetches ebook metadata from Goodreads (scraping)"""
    
    BASE_URL = "https://www.goodreads.com"
    SEARCH_URL = "https://www.goodreads.com/search"
    
    def __init__(self):
        super().__init__("goodreads")
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Can fetch ebook files"""
        media_type = file_info.get('media_type', '').lower()
        return media_type == 'ebook'
    
    def get_priority(self) -> int:
        """Goodreads has lower priority (scraping)"""
        return 30
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch ebook metadata from Goodreads"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            author = parsed.get('author')
            
            if not title:
                return None
            
            # Search for book
            book_url = self._search_book(title, author)
            if not book_url:
                return None
            
            # Get book details
            return self._get_book_details(book_url)
            
        except Exception as e:
            logger.error(f"Error fetching from Goodreads: {e}")
            return None
    
    def _search_book(self, title: str, author: Optional[str] = None) -> Optional[str]:
        """Search for a book and return URL"""
        try:
            from bs4 import BeautifulSoup
            
            query = title
            if author:
                query = f"{title} {author}"
            
            params = {'q': query}
            response = self.session.get(self.SEARCH_URL, params=params, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Find first book result
            book_row = soup.find('tr', {'itemtype': 'http://schema.org/Book'})
            if book_row:
                link = book_row.find('a', {'class': 'bookTitle'})
                if link and link.get('href'):
                    return self.BASE_URL + link['href']
            
            return None
            
        except Exception as e:
            logger.warning(f"Error searching Goodreads: {e}")
            return None
    
    def _get_book_details(self, book_url: str) -> Optional[Dict[str, Any]]:
        """Get detailed book information"""
        try:
            from bs4 import BeautifulSoup
            
            response = self.session.get(book_url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Extract title
            title_elem = soup.find('h1', {'id': 'bookTitle'})
            title = title_elem.get_text(strip=True) if title_elem else None
            
            # Extract author
            author_elem = soup.find('a', {'class': 'authorName'})
            author = author_elem.get_text(strip=True) if author_elem else None
            
            # Extract year
            year = None
            details = soup.find('div', {'id': 'details'})
            if details:
                pub_info = details.find('div', {'class': 'row'})
                if pub_info:
                    year_match = re.search(r'(\d{4})', pub_info.get_text())
                    if year_match:
                        year = int(year_match.group(1))
            
            # Extract genres
            genres = []
            genre_links = soup.find_all('a', {'class': 'actionLinkLite bookPageGenreLink'})
            for link in genre_links[:5]:
                genre = link.get_text(strip=True)
                if genre:
                    genres.append(genre)
            
            return {
                'title': title,
                'authors': [author] if author else [],
                'year': year,
                'genres': genres,
                'goodreads_url': book_url,
                'source': 'goodreads'
            }
            
        except Exception as e:
            logger.warning(f"Error getting Goodreads details: {e}")
            return None

