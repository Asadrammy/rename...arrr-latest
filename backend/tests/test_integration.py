"""
Integration tests for complete workflows
"""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from core.file_parser import FileParser
from core.file_identifier import FileIdentifier
from core.renamer import Renamer
from core.naming_engine import NamingEngine


class TestIntegration(unittest.TestCase):
    """Integration tests for complete workflows"""
    
    def setUp(self):
        self.parser = FileParser()
        self.identifier = FileIdentifier()
        self.renamer = Renamer()
        self.temp_dir = TemporaryDirectory()
        self.temp_path = Path(self.temp_dir.name)
    
    def tearDown(self):
        self.temp_dir.cleanup()
    
    def test_complete_rename_workflow(self):
        """Test complete file renaming workflow"""
        # Create test file
        test_file = self.temp_path / 'The Matrix (1999) [1080p].mkv'
        test_file.write_text('test content')
        
        # Step 1: Parse filename
        parsed = self.parser.parse(test_file.name)
        self.assertIsNotNone(parsed)
        self.assertEqual(parsed.title, 'The Matrix')
        
        # Step 2: Identify file
        file_info = {
            'file_path': str(test_file),
            'parsed_info': {
                'title': parsed.title,
                'year': parsed.year,
                'media_type': parsed.media_type
            },
            'media_type': parsed.media_type
        }
        
        # Step 3: Generate new name
        new_name = self.renamer.generate_new_name(file_info)
        self.assertIsNotNone(new_name)
        self.assertIn('The Matrix', new_name)
        
        # Step 4: Rename (dry run)
        result = self.renamer.rename_file(test_file, new_name, dry_run=True)
        self.assertTrue(result['success'])
    
    def test_batch_workflow(self):
        """Test batch processing workflow"""
        # Create multiple test files
        files = []
        for i in range(3):
            test_file = self.temp_path / f'Movie {i} (202{i}).mkv'
            test_file.write_text(f'content {i}')
            files.append(test_file)
        
        # Process each file
        operations = []
        for file in files:
            parsed = self.parser.parse(file.name)
            if parsed:
                file_info = {
                    'file_path': str(file),
                    'parsed_info': {
                        'title': parsed.title,
                        'year': parsed.year,
                        'media_type': parsed.media_type
                    },
                    'media_type': parsed.media_type
                }
                new_name = self.renamer.generate_new_name(file_info)
                operations.append({
                    'original_path': str(file),
                    'new_name': new_name,
                    'target_dir': None
                })
        
        # Batch rename (dry run)
        results = self.renamer.rename_batch(operations, dry_run=True)
        self.assertEqual(len(results), len(files))
        for result in results:
            self.assertTrue(result['success'])


if __name__ == '__main__':
    unittest.main()
