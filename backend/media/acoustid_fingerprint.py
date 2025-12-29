"""
AcoustID audio fingerprinting for music identification
"""

from pathlib import Path
from typing import Dict, Optional, Any
import requests
import time

from utils.logger import logger
from utils.config import Config


class AcoustIDFingerprint:
    """Audio fingerprinting using AcoustID"""
    
    API_BASE = "https://api.acoustid.org/v2"
    FINGERPRINT_API = "https://api.acoustid.org/v2/fingerprint"
    LOOKUP_API = "https://api.acoustid.org/v2/lookup"
    
    def __init__(self):
        self.config = Config()
        self.api_key = self.config.get('acoustid_api_key')
        self.session = requests.Session()
        self.last_request_time = 0
        self.min_request_interval = 0.2  # Rate limiting
    
    def can_identify(self, filepath: Path) -> bool:
        """Check if file can be fingerprinted"""
        audio_extensions = {'.mp3', '.flac', '.wav', '.aac', '.ogg', '.m4a', '.wma', '.opus'}
        return filepath.suffix.lower() in audio_extensions
    
    def fingerprint_file(self, filepath: Path) -> Optional[str]:
        """
        Generate audio fingerprint for a file
        
        Note: This requires chromaprint library (fpcalc command)
        For now, returns None if chromaprint is not available
        """
        try:
            import subprocess
            import os
            
            # Check if fpcalc is available
            fpcalc_path = self._find_fpcalc()
            if not fpcalc_path:
                logger.warning("fpcalc (chromaprint) not found. Install chromaprint to enable audio fingerprinting.")
                return None
            
            # Run fpcalc to generate fingerprint
            cmd = [fpcalc_path, '-json', str(filepath)]
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
            
            if result.returncode != 0:
                logger.warning(f"fpcalc failed for {filepath}: {result.stderr}")
                return None
            
            # Parse JSON output
            import json
            data = json.loads(result.stdout)
            if 'fingerprint' in data:
                return data['fingerprint']
            
            return None
            
        except FileNotFoundError:
            logger.warning("fpcalc (chromaprint) not found. Install chromaprint to enable audio fingerprinting.")
            return None
        except Exception as e:
            logger.error(f"Error generating fingerprint for {filepath}: {e}")
            return None
    
    def lookup_fingerprint(self, fingerprint: str, duration: Optional[int] = None) -> Optional[Dict[str, Any]]:
        """
        Lookup fingerprint in AcoustID database
        
        Args:
            fingerprint: Audio fingerprint string
            duration: Duration in seconds (optional but recommended)
            
        Returns:
            Dictionary with recording information or None
        """
        try:
            self._rate_limit()
            
            params = {
                'client': self.api_key or 'RenameArrr',
                'fingerprint': fingerprint,
                'meta': 'recordings+releases+tracks'
            }
            
            if duration:
                params['duration'] = duration
            
            response = self.session.get(self.LOOKUP_API, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            if data.get('status') == 'ok' and data.get('results'):
                result = data['results'][0]
                score = result.get('score', 0)
                
                # Only return if score is high enough
                if score < 0.5:
                    return None
                
                recordings = result.get('recordings', [])
                if recordings:
                    recording = recordings[0]
                    return {
                        'title': recording.get('title'),
                        'artists': [a.get('name') for a in recording.get('artists', [])],
                        'musicbrainz_id': recording.get('id'),
                        'score': score,
                        'source': 'acoustid'
                    }
            
            return None
            
        except Exception as e:
            logger.error(f"Error looking up fingerprint: {e}")
            return None
    
    def identify_file(self, filepath: Path) -> Optional[Dict[str, Any]]:
        """
        Identify a music file using audio fingerprinting
        
        Args:
            filepath: Path to audio file
            
        Returns:
            Dictionary with identification results or None
        """
        if not self.can_identify(filepath):
            return None
        
        try:
            # Generate fingerprint
            fingerprint = self.fingerprint_file(filepath)
            if not fingerprint:
                return None
            
            # Get duration from MediaInfo if available
            duration = None
            try:
                from media.mediainfo_extractor import MediaInfoExtractor
                extractor = MediaInfoExtractor()
                mediainfo = extractor.extract(filepath)
                if mediainfo.get('general', {}).get('duration'):
                    # Convert milliseconds to seconds
                    duration = int(mediainfo['general']['duration']) // 1000
            except:
                pass
            
            # Lookup fingerprint
            return self.lookup_fingerprint(fingerprint, duration)
            
        except Exception as e:
            logger.error(f"Error identifying file with AcoustID: {e}")
            return None
    
    def _find_fpcalc(self) -> Optional[str]:
        """Find fpcalc executable"""
        import shutil
        fpcalc = shutil.which('fpcalc')
        if fpcalc:
            return fpcalc
        
        # Check common installation paths
        common_paths = [
            'C:\\Program Files\\Chromaprint\\fpcalc.exe',
            'C:\\Program Files (x86)\\Chromaprint\\fpcalc.exe',
            '/usr/bin/fpcalc',
            '/usr/local/bin/fpcalc',
        ]
        
        for path in common_paths:
            if Path(path).exists():
                return path
        
        return None
    
    def _rate_limit(self):
        """Enforce rate limiting"""
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        if time_since_last < self.min_request_interval:
            time.sleep(self.min_request_interval - time_since_last)
        self.last_request_time = time.time()

