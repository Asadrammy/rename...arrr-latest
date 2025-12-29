"""
Tests for file parser
"""

import unittest
from pathlib import Path
from core.file_parser import FileParser


class TestFileParser(unittest.TestCase):
    """Test file parser functionality"""
    
    def setUp(self):
        self.parser = FileParser()
    
    def test_parse_movie(self):
        """Test parsing movie filename"""
        filename = "The Matrix (1999) [1080p] [H.264].mkv"
        result = self.parser.parse(filename)
        
        self.assertIsNotNone(result)
        self.assertEqual(result.title, "The Matrix")
        self.assertEqual(result.year, 1999)
        self.assertEqual(result.quality, "1080p")
        self.assertEqual(result.codec, "H.264")
        self.assertEqual(result.media_type, "movie")
    
    def test_parse_tv_series(self):
        """Test parsing TV series filename"""
        filename = "Game of Thrones S01E01 Winter Is Coming [1080p].mkv"
        result = self.parser.parse(filename)
        
        self.assertIsNotNone(result)
        self.assertEqual(result.title, "Game of Thrones")
        self.assertEqual(result.season, 1)
        self.assertEqual(result.episode, 1)
        self.assertEqual(result.media_type, "series")
    
    def test_parse_anime(self):
        """Test parsing anime filename"""
        filename = "Attack on Titan - 01 [1080p] [SubsPlease].mkv"
        result = self.parser.parse(filename)
        
        self.assertIsNotNone(result)
        self.assertEqual(result.title, "Attack on Titan")
        self.assertEqual(result.episode, 1)


if __name__ == '__main__':
    unittest.main()

