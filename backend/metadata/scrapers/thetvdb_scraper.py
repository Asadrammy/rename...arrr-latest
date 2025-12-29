"""
TheTVDB scraper - TV series metadata
Prioritizes direct website scraping (per client requirements)
Falls back to API only if scraping fails (API is free, acceptable as fallback)
"""

import re
import requests
from bs4 import BeautifulSoup
from typing import Dict, Optional, Any
from urllib.parse import quote, urljoin

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger
from utils.config import Config


class TheTVDBScraper(BaseFetcher):
    """Scraper for TheTVDB TV series database"""
    
    BASE_URL = "https://thetvdb.com"
    API_BASE = "https://api.thetvdb.com"
    
    def __init__(self):
        super().__init__("thetvdb")
        self.config = Config()
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
        self.api_key = self.config.get('thetvdb_api_key')
        self.api_token = None
    
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """Check if this is a TV series"""
        media_type = file_info.get('media_type', '').lower()
        parsed = file_info.get('parsed_info', {})
        has_episode = parsed.get('season') or parsed.get('episode')
        return (media_type == 'series' or has_episode) and media_type != 'movie'
    
    def get_priority(self) -> int:
        """TheTVDB has high priority for TV series"""
        return 20
    
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Fetch TV series metadata from TheTVDB
        Prioritizes direct website scraping (as per client requirements)
        Falls back to API only if scraping fails and API key is available
        """
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            
            if not title:
                return None
            
            # PRIORITIZE DIRECT WEBSITE SCRAPING (client requirement)
            metadata = self._fetch_via_scraping(title, parsed)
            if metadata:
                return metadata
            
            # Fallback to API only if scraping failed and API key is available
            # (API is free, so acceptable as fallback per client requirements)
            if self.api_key:
                metadata = self._fetch_via_api(title, parsed)
                if metadata:
                    return metadata
            
            return None
            
        except Exception as e:
            logger.error(f"Error fetching from TheTVDB: {e}")
            return None
    
    def _fetch_via_api(self, title: str, parsed: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch via TheTVDB API"""
        try:
            # Authenticate if needed
            if not self.api_token:
                self._authenticate_api()
            
            if not self.api_token:
                return None
            
            # Search for series
            search_url = f"{self.API_BASE}/search/series"
            headers = {'Authorization': f'Bearer {self.api_token}'}
            params = {'name': title}
            
            response = self.session.get(search_url, headers=headers, params=params, timeout=10)
            if response.status_code == 401:
                # Token expired, re-authenticate
                self._authenticate_api()
                response = self.session.get(search_url, headers=headers, params=params, timeout=10)
            
            response.raise_for_status()
            results = response.json().get('data', [])
            
            if not results:
                return None
            
            # Get first result
            series_id = results[0].get('id')
            if not series_id:
                return None
            
            # Get series details
            return self._get_series_details_api(series_id, parsed)
            
        except Exception as e:
            logger.warning(f"Error fetching via TheTVDB API: {e}")
            return None
    
    def _authenticate_api(self):
        """Authenticate with TheTVDB API"""
        try:
            if not self.api_key:
                return
            
            auth_url = f"{self.API_BASE}/login"
            response = self.session.post(auth_url, json={'apikey': self.api_key}, timeout=10)
            response.raise_for_status()
            self.api_token = response.json().get('token')
            
        except Exception as e:
            logger.warning(f"Error authenticating TheTVDB API: {e}")
            self.api_token = None
    
    def _get_series_details_api(self, series_id: str, parsed: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Get series details via API"""
        try:
            headers = {'Authorization': f'Bearer {self.api_token}'}
            url = f"{self.API_BASE}/series/{series_id}"
            
            response = self.session.get(url, headers=headers, timeout=10)
            response.raise_for_status()
            data = response.json().get('data', {})
            
            metadata = {
                'title': data.get('seriesName'),
                'original_title': data.get('seriesName'),
                'year': self._extract_year(data.get('firstAired')),
                'plot': data.get('overview'),
                'rating': data.get('siteRating'),
                'genres': [],
                'poster_url': None,
                'fanart_url': None,
            }
            
            # Get images
            images_url = f"{self.API_BASE}/series/{series_id}/images/query"
            img_response = self.session.get(images_url, headers=headers, params={'keyType': 'poster'}, timeout=10)
            if img_response.status_code == 200:
                images = img_response.json().get('data', [])
                if images:
                    metadata['poster_url'] = images[0].get('fileName')
            
            return metadata if metadata.get('title') else None
            
        except Exception as e:
            logger.warning(f"Error getting series details via API: {e}")
            return None
    
    def _fetch_via_scraping(self, title: str, parsed: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Fetch via website scraping"""
        try:
            # Search for series
            search_url = f"{self.BASE_URL}/search?q={quote(title)}"
            response = self.session.get(search_url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Look for series results
            results = soup.find_all('a', href=re.compile(r'/series/'))
            if not results:
                return None
            
            # Get first result
            series_url = urljoin(self.BASE_URL, results[0].get('href', ''))
            
            # Get series details
            return self._get_series_details_scraping(series_url)
            
        except Exception as e:
            logger.warning(f"Error scraping TheTVDB: {e}")
            return None
    
    def _get_series_details_scraping(self, url: str) -> Optional[Dict[str, Any]]:
        """Get series details via scraping"""
        try:
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            metadata = {
                'title': None,
                'plot': None,
                'year': None,
                'poster_url': None,
            }
            
            # Extract title
            title_elem = soup.find('h1') or soup.find('title')
            if title_elem:
                metadata['title'] = title_elem.get_text(strip=True)
            
            # Extract plot
            desc_elem = soup.find('div', class_='description') or soup.find('p', class_='overview')
            if desc_elem:
                metadata['plot'] = desc_elem.get_text(strip=True)
            
            # Extract poster
            poster_elem = soup.find('img', class_='poster') or soup.find('img', {'id': 'poster'})
            if poster_elem:
                poster_url = poster_elem.get('src') or poster_elem.get('data-src')
                if poster_url:
                    metadata['poster_url'] = urljoin(self.BASE_URL, poster_url)
            
            return metadata if metadata.get('title') else None
            
        except Exception as e:
            logger.error(f"Error getting series details: {e}")
            return None

