"""
Tests for renamer
"""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from core.renamer import Renamer


class TestRenamer(unittest.TestCase):
    """Test renamer functionality"""
    
    def setUp(self):
        self.renamer = Renamer()
        self.temp_dir = TemporaryDirectory()
        self.temp_path = Path(self.temp_dir.name)
    
    def tearDown(self):
        self.temp_dir.cleanup()
    
    def test_generate_new_name_movie(self):
        """Test generating new name for movie"""
        file_info = {
            'file_path': '/path/to/movie.mkv',
            'parsed_info': {
                'title': 'Test Movie',
                'year': 2024,
                'media_type': 'movie'
            },
            'media_type': 'movie'
        }
        new_name = self.renamer.generate_new_name(file_info)
        self.assertIn('Test Movie', new_name)
        self.assertIn('2024', new_name)
        self.assertTrue(new_name.endswith('.mkv'))
    
    def test_generate_new_name_series(self):
        """Test generating new name for TV series"""
        file_info = {
            'file_path': '/path/to/episode.mkv',
            'parsed_info': {
                'title': 'Test Series',
                'season': 1,
                'episode': 5,
                'media_type': 'series'
            },
            'media_type': 'series'
        }
        new_name = self.renamer.generate_new_name(file_info)
        self.assertIn('Test Series', new_name)
        self.assertIn('S01', new_name)
        self.assertIn('E05', new_name)
    
    def test_rename_file_dry_run(self):
        """Test renaming file in dry run mode"""
        # Create test file
        test_file = self.temp_path / 'test.txt'
        test_file.write_text('test content')
        
        result = self.renamer.rename_file(
            test_file,
            'renamed.txt',
            dry_run=True
        )
        
        self.assertTrue(result['success'])
        self.assertTrue(result['dry_run'])
        self.assertEqual(result['original_path'], str(test_file))
        # File should still exist with original name
        self.assertTrue(test_file.exists())
    
    def test_rename_file_actual(self):
        """Test actual file renaming"""
        # Create test file
        test_file = self.temp_path / 'test.txt'
        test_file.write_text('test content')
        new_name = 'renamed.txt'
        
        result = self.renamer.rename_file(
            test_file,
            new_name,
            dry_run=False
        )
        
        self.assertTrue(result['success'])
        self.assertFalse(result['dry_run'])
        # Original file should not exist
        self.assertFalse(test_file.exists())
        # New file should exist
        new_file = self.temp_path / new_name
        self.assertTrue(new_file.exists())
    
    def test_rename_batch(self):
        """Test batch renaming"""
        # Create test files
        files = []
        for i in range(3):
            test_file = self.temp_path / f'test{i}.txt'
            test_file.write_text(f'content {i}')
            files.append({
                'original_path': str(test_file),
                'new_name': f'renamed{i}.txt',
                'target_dir': None
            })
        
        results = self.renamer.rename_batch(files, dry_run=True)
        
        self.assertEqual(len(results), 3)
        for result in results:
            self.assertTrue(result['success'])
            self.assertTrue(result['dry_run'])


if __name__ == '__main__':
    unittest.main()
