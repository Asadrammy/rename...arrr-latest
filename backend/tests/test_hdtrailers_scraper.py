"""
Tests for HD-Trailers.net scraper
"""

import unittest
from unittest.mock import Mock, patch, MagicMock
from pathlib import Path
import sys

# Add backend to path
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from metadata.scrapers.hdtrailers_scraper import HDTrailersScraper


class TestHDTrailersScraper(unittest.TestCase):
    """Test cases for HD-Trailers.net scraper"""
    
    def setUp(self):
        self.scraper = HDTrailersScraper()
    
    def test_can_fetch_movie(self):
        """Test that scraper can handle movies"""
        file_info = {
            'media_type': 'movie',
            'parsed_info': {
                'title': 'The Matrix',
                'year': 1999
            }
        }
        self.assertTrue(self.scraper.can_fetch(file_info))
    
    def test_cannot_fetch_series(self):
        """Test that scraper cannot handle TV series"""
        file_info = {
            'media_type': 'series',
            'parsed_info': {
                'title': 'Breaking Bad'
            }
        }
        self.assertFalse(self.scraper.can_fetch(file_info))
    
    def test_get_priority(self):
        """Test priority value"""
        self.assertEqual(self.scraper.get_priority(), 45)
    
    def test_name(self):
        """Test scraper name"""
        self.assertEqual(self.scraper.name, 'hdtrailers')
    
    def test_normalize_metadata_preserves_trailers(self):
        """Test that normalize_metadata preserves trailer URLs"""
        metadata = {
            'trailer_urls': ['https://www.youtube.com/watch?v=abc123'],
            'trailer_count': 1
        }
        normalized = self.scraper.normalize_metadata(metadata)
        self.assertIn('trailer_urls', normalized)
        self.assertEqual(len(normalized['trailer_urls']), 1)
        self.assertEqual(normalized['trailer_count'], 1)


if __name__ == '__main__':
    unittest.main()

