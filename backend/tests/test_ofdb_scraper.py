"""
Tests for OFDB scraper
"""

import unittest
from unittest.mock import Mock, patch, MagicMock
from pathlib import Path
import sys

# Add backend to path
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from metadata.scrapers.ofdb_scraper import OfdbScraper


class TestOfdbScraper(unittest.TestCase):
    """Test cases for OFDB scraper"""
    
    def setUp(self):
        self.scraper = OfdbScraper()
    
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
    
    def test_cannot_fetch_anime(self):
        """Test that scraper cannot handle anime"""
        file_info = {
            'media_type': 'anime',
            'parsed_info': {
                'title': 'Attack on Titan'
            }
        }
        self.assertFalse(self.scraper.can_fetch(file_info))
    
    def test_get_priority(self):
        """Test priority value"""
        self.assertEqual(self.scraper.get_priority(), 30)
    
    def test_name(self):
        """Test scraper name"""
        self.assertEqual(self.scraper.name, 'ofdb')


if __name__ == '__main__':
    unittest.main()

