"""
Tests for file mover
"""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch
from core.file_mover import FileMover


class TestFileMover(unittest.TestCase):
    """Test file mover functionality"""
    
    def setUp(self):
        self.mover = FileMover()
        self.temp_dir = TemporaryDirectory()
        self.temp_path = Path(self.temp_dir.name)
    
    def tearDown(self):
        self.temp_dir.cleanup()
    
    def test_move_file_dry_run(self):
        """Test moving file in dry run mode"""
        # Create test file
        test_file = self.temp_path / 'test.txt'
        test_file.write_text('test content')
        
        metadata = {
            'media_type': 'movie',
            'title': 'Test Movie',
            'year': 2024
        }
        
        # Mock config to return a target path
        with patch.object(self.mover.config, 'get') as mock_get:
            mock_get.side_effect = lambda key, default=None: {
                'auto_move_files': True,
                'move_paths': {'movie': str(self.temp_path / 'Movies' / '{title} ({year})')}
            }.get(key, default)
            
            result = self.mover.move_file(test_file, metadata, dry_run=True)
            
            self.assertTrue(result['success'])
            self.assertTrue(result['dry_run'])
            # Original file should still exist
            self.assertTrue(test_file.exists())
    
    def test_sanitize_path(self):
        """Test path sanitization"""
        test_cases = [
            ('Test: Movie', 'Test Movie'),
            ('Test/Movie', 'TestMovie'),
            ('Test  Movie', 'Test Movie'),
            ('Test<>Movie', 'TestMovie'),
        ]
        
        for input_text, expected in test_cases:
            result = self.mover._sanitize_path(input_text)
            # Check that invalid characters are removed
            invalid_chars = '<>:"/\\|?*'
            for char in invalid_chars:
                self.assertNotIn(char, result)


if __name__ == '__main__':
    unittest.main()
