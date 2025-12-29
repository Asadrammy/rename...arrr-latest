"""
Tests for media manager
"""

import unittest
from pathlib import Path
from unittest.mock import Mock, patch, MagicMock
import tempfile
import shutil
from core.media_manager import MediaManager


class TestMediaManager(unittest.TestCase):
    """Test media manager functionality"""
    
    def setUp(self):
        self.manager = MediaManager()
        self.temp_dir = Path(tempfile.mkdtemp())
    
    def tearDown(self):
        shutil.rmtree(self.temp_dir, ignore_errors=True)
    
    @patch('core.media_manager.FileIdentifier')
    def test_scan_directory(self, mock_file_identifier_class):
        """Test scanning directory for media files"""
        mock_identifier = Mock()
        mock_identifier.identify.return_value = {
            'file_path': str(self.temp_dir / 'test.mkv'),
            'media_type': 'movie',
            'parsed_info': {'title': 'Test Movie'}
        }
        mock_file_identifier_class.return_value = mock_identifier
        
        manager = MediaManager()
        
        # Create test files
        (self.temp_dir / 'test.mkv').write_text('test')
        (self.temp_dir / 'test.txt').write_text('not media')
        
        results = manager.scan_directory(self.temp_dir, recursive=False)
        
        # Should find the video file
        self.assertGreater(len(results), 0)
    
    def test_scan_directory_invalid(self):
        """Test scanning invalid directory"""
        invalid_dir = self.temp_dir / 'nonexistent'
        
        with self.assertRaises(ValueError):
            self.manager.scan_directory(invalid_dir)
    
    @patch('core.media_manager.Database')
    def test_get_library_status(self, mock_db_class):
        """Test getting library status"""
        mock_db = Mock()
        mock_db.get_cached_media.return_value = None
        mock_db_class.return_value = mock_db
        
        manager = MediaManager()
        
        # Create test file
        test_file = self.temp_dir / 'test.mkv'
        test_file.write_text('test')
        
        # Mock file identifier
        with patch.object(manager, 'file_identifier') as mock_identifier:
            mock_identifier.identify.return_value = {
                'file_path': str(test_file),
                'media_type': 'movie'
            }
            
            status = manager.get_library_status(self.temp_dir, recursive=False)
            
            self.assertEqual(status['total_files'], 1)
            self.assertIn('with_nfo', status)
            self.assertIn('missing_nfo', status)


if __name__ == '__main__':
    unittest.main()

