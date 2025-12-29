"""
Base class for all metadata fetchers
"""

from abc import ABC, abstractmethod
from typing import Dict, Optional, Any, List
from pathlib import Path

from utils.logger import logger


class BaseFetcher(ABC):
    """Abstract base class for all metadata fetchers"""
    
    def __init__(self, name: str):
        self.name = name
        self.logger = logger
    
    @abstractmethod
    def fetch(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Fetch metadata for a file
        
        Args:
            file_info: File identification result from FileIdentifier
            
        Returns:
            Dictionary with metadata or None if not found
        """
        pass
    
    @abstractmethod
    def can_fetch(self, file_info: Dict[str, Any]) -> bool:
        """
        Check if this fetcher can handle this file type
        
        Args:
            file_info: File identification result
            
        Returns:
            True if this fetcher can handle this file
        """
        pass
    
    def get_priority(self) -> int:
        """
        Get priority of this fetcher (lower = higher priority)
        Scrapers should have lower priority than APIs
        
        Returns:
            Priority number (default: 100)
        """
        return 100
    
    def normalize_metadata(self, metadata: Dict[str, Any]) -> Dict[str, Any]:
        """
        Normalize metadata to standard format
        
        Args:
            metadata: Raw metadata from fetcher
            
        Returns:
            Normalized metadata dictionary
        """
        normalized = {
            'title': metadata.get('title'),
            'original_title': metadata.get('original_title'),
            'year': metadata.get('year'),
            'plot': metadata.get('plot', metadata.get('description', metadata.get('summary'))),
            'rating': metadata.get('rating'),
            'genres': metadata.get('genres', []),
            'directors': metadata.get('directors', []),
            'actors': metadata.get('actors', metadata.get('cast', [])),
            'poster_url': metadata.get('poster_url', metadata.get('poster')),
            'fanart_url': metadata.get('fanart_url', metadata.get('fanart', metadata.get('backdrop'))),
            'banner_url': metadata.get('banner_url', metadata.get('banner')),
            'thumb_url': metadata.get('thumb_url', metadata.get('thumbnail')),
            'studio': metadata.get('studio', metadata.get('network', metadata.get('production_company'))),
            'premiered': metadata.get('premiered', metadata.get('release_date', metadata.get('first_aired'))),
            'source': self.name,
            'raw_metadata': metadata
        }
        
        # Preserve trailer URLs if present
        if 'trailer_urls' in metadata:
            normalized['trailer_urls'] = metadata['trailer_urls']
        if 'trailer_count' in metadata:
            normalized['trailer_count'] = metadata['trailer_count']
        
        return normalized
    
    def _extract_year(self, date_string: Optional[str]) -> Optional[int]:
        """Extract year from date string"""
        if not date_string:
            return None
        try:
            # Try to extract year (YYYY-MM-DD or YYYY)
            if '-' in date_string:
                return int(date_string.split('-')[0])
            return int(date_string[:4])
        except (ValueError, IndexError):
            return None

