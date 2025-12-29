"""
Tests for naming engine
"""

import unittest
from core.naming_engine import NamingEngine
from core.advanced_naming_engine import AdvancedNamingEngine


class TestNamingEngine(unittest.TestCase):
    """Test naming engine functionality"""
    
    def setUp(self):
        self.engine = NamingEngine()
        self.advanced = AdvancedNamingEngine()
    
    def test_basic_format(self):
        """Test basic format string"""
        variables = {
            'title': 'Test Movie',
            'year': 2024
        }
        result = self.engine.format('{title} ({year})', variables)
        self.assertEqual(result, 'Test Movie (2024)')
    
    def test_filebot_format(self):
        """Test Filebot format"""
        variables = {
            'title': 'Test Movie',
            'year': 2024,
            'season': 1,
            'episode': 5
        }
        result = self.advanced.format('{n} ({y})', variables)
        self.assertIn('Test Movie', result)
        self.assertIn('2024', result)
    
    def test_format_with_padding(self):
        """Test format with padding"""
        variables = {
            'season': 1,
            'episode': 5
        }
        result = self.advanced.format('S{season:02d}E{episode:02d}', variables)
        self.assertEqual(result, 'S01E05')


if __name__ == '__main__':
    unittest.main()

