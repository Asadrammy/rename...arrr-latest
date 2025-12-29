"""
Integration tests for API endpoints
"""

import unittest
from fastapi.testclient import TestClient
from backend.app import app


class TestAPIEndpoints(unittest.TestCase):
    """Test API endpoints"""
    
    def setUp(self):
        self.client = TestClient(app)
    
    def test_health_endpoint(self):
        """Test health check endpoint"""
        response = self.client.get('/api/health')
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('status', data)
    
    def test_config_get(self):
        """Test getting configuration"""
        response = self.client.get('/api/config')
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIsInstance(data, dict)
    
    def test_config_post(self):
        """Test updating configuration"""
        config_data = {
            'language': 'en',
            'naming_syntax': 'filebot'
        }
        response = self.client.post('/api/config', json=config_data)
        # Should return 200 or 201
        self.assertIn(response.status_code, [200, 201])
    
    def test_files_identify_endpoint(self):
        """Test file identification endpoint"""
        file_data = {
            'file_path': 'test.mkv',
            'filename': 'Test Movie (2024).mkv'
        }
        response = self.client.post('/api/files/identify', json=file_data)
        # Should return 200 or handle error gracefully
        self.assertIn(response.status_code, [200, 400, 404])


if __name__ == '__main__':
    unittest.main()

