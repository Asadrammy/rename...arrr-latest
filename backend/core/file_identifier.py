"""
File identifier - Combines parser and MediaInfo to identify media type and extract info
"""

from pathlib import Path
from typing import Dict, Optional, Any
import hashlib

from core.file_parser import FileParser, ParsedFileInfo
from media.mediainfo_extractor import MediaInfoExtractor
from utils.logger import logger


class FileIdentifier:
    """Identifies media files and extracts comprehensive information"""
    
    # Supported video extensions
    VIDEO_EXTENSIONS = {'.mp4', '.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm', '.m4v', '.mpg', '.mpeg', '.ts', '.m2ts'}
    
    # Supported audio extensions
    AUDIO_EXTENSIONS = {'.mp3', '.flac', '.wav', '.aac', '.ogg', '.m4a', '.wma', '.opus'}
    
    # Supported subtitle extensions
    SUBTITLE_EXTENSIONS = {'.srt', '.ass', '.ssa', '.vtt', '.sub', '.idx'}
    
    # Supported ebook extensions
    EBOOK_EXTENSIONS = {'.epub', '.mobi', '.azw', '.azw3', '.pdf', '.fb2', '.lit', '.rtf', '.txt', '.doc', '.docx'}
    
    def __init__(self):
        self.parser = FileParser()
        self.mediainfo = MediaInfoExtractor()
    
    def identify(self, filepath: Path) -> Dict[str, Any]:
        """
        Identify media file and extract all available information
        
        Args:
            filepath: Path to the file
            
        Returns:
            Dictionary with identified information
        """
        if not filepath.exists():
            raise FileNotFoundError(f"File not found: {filepath}")
        
        result = {
            'file_path': str(filepath),
            'file_name': filepath.name,
            'file_extension': filepath.suffix.lower(),
            'file_size': filepath.stat().st_size,
            'file_hash': self._calculate_hash(filepath),
            'media_type': None,  # 'movie', 'series', 'anime', 'music', 'subtitle', 'unknown'
            'parsed_info': None,
            'mediainfo': None,
            'confidence': 0.0
        }
        
        # Parse filename
        try:
            parsed = self.parser.parse(str(filepath))
            result['parsed_info'] = self._parsed_to_dict(parsed)
            result['media_type'] = parsed.media_type or self._guess_media_type(filepath, parsed)
        except Exception as e:
            logger.warning(f"Error parsing filename {filepath}: {e}")
            result['media_type'] = self._guess_media_type(filepath, None)
        
        # Extract MediaInfo (for video/audio files)
        if filepath.suffix.lower() in (self.VIDEO_EXTENSIONS | self.AUDIO_EXTENSIONS):
            try:
                result['mediainfo'] = self.mediainfo.extract(filepath)
                # Refine media type based on MediaInfo
                if result['mediainfo'].get('video') and not result['media_type']:
                    result['media_type'] = 'movie'  # Default to movie if we have video
            except Exception as e:
                logger.warning(f"Error extracting MediaInfo from {filepath}: {e}")
        
        # Try music identification using AcoustID for audio files
        if result.get('media_type') == 'music' and filepath.suffix.lower() in self.AUDIO_EXTENSIONS:
            try:
                from media.acoustid_fingerprint import AcoustIDFingerprint
                acoustid = AcoustIDFingerprint()
                music_info = acoustid.identify_file(filepath)
                if music_info:
                    # Merge music identification results
                    if not result.get('parsed_info', {}).get('title') and music_info.get('title'):
                        if not result.get('parsed_info'):
                            result['parsed_info'] = {}
                        result['parsed_info']['title'] = music_info.get('title')
                        result['parsed_info']['artist'] = music_info.get('artists', [None])[0] if music_info.get('artists') else None
                    result['musicbrainz_id'] = music_info.get('musicbrainz_id')
                    result['acoustid_match'] = music_info
            except Exception as e:
                logger.debug(f"AcoustID identification not available: {e}")
        
        # Calculate confidence
        result['confidence'] = self._calculate_confidence(result)
        
        return result
    
    def _parsed_to_dict(self, parsed: ParsedFileInfo) -> Dict[str, Any]:
        """Convert ParsedFileInfo to dictionary"""
        return {
            'title': parsed.title,
            'year': parsed.year,
            'season': parsed.season,
            'episode': parsed.episode,
            'episode_title': parsed.episode_title,
            'quality': parsed.quality,
            'codec': parsed.codec,
            'audio_codec': parsed.audio_codec,
            'audio_channels': parsed.audio_channels,
            'source': parsed.source,
            'group': parsed.group,
            'crc32': parsed.crc32,
            'media_type': parsed.media_type
        }
    
    def _guess_media_type(self, filepath: Path, parsed: Optional[ParsedFileInfo]) -> str:
        """Guess media type from file extension and context"""
        ext = filepath.suffix.lower()
        
        if ext in self.SUBTITLE_EXTENSIONS:
            return 'subtitle'
        elif ext in self.EBOOK_EXTENSIONS:
            return 'ebook'
        elif ext in self.AUDIO_EXTENSIONS:
            return 'music'
        elif ext in self.VIDEO_EXTENSIONS:
            # If we have season/episode info, it's likely a series
            if parsed and (parsed.season or parsed.episode):
                return 'series'
            # Otherwise default to movie
            return 'movie'
        else:
            return 'unknown'
    
    def _calculate_hash(self, filepath: Path, chunk_size: int = 8192) -> str:
        """Calculate MD5 hash of file (first 1MB for speed)"""
        try:
            hash_md5 = hashlib.md5()
            with open(filepath, 'rb') as f:
                # Read first 1MB for quick hash
                data = f.read(1024 * 1024)
                hash_md5.update(data)
            return hash_md5.hexdigest()
        except Exception as e:
            logger.warning(f"Error calculating hash for {filepath}: {e}")
            return ""
    
    def _calculate_confidence(self, result: Dict[str, Any]) -> float:
        """Calculate confidence score (0.0 to 1.0)"""
        confidence = 0.0
        
        # Base confidence from parsed info
        parsed = result.get('parsed_info')
        if parsed:
            if parsed.get('title'):
                confidence += 0.3
            if parsed.get('year'):
                confidence += 0.2
            if parsed.get('season') or parsed.get('episode'):
                confidence += 0.2
            if parsed.get('quality'):
                confidence += 0.1
            if parsed.get('codec'):
                confidence += 0.1
        
        # MediaInfo adds confidence
        if result.get('mediainfo'):
            confidence += 0.1
        
        return min(confidence, 1.0)
    
    def identify_batch(self, filepaths: list[Path]) -> list[Dict[str, Any]]:
        """Identify multiple files"""
        results = []
        for filepath in filepaths:
            try:
                result = self.identify(filepath)
                results.append(result)
            except Exception as e:
                logger.error(f"Error identifying {filepath}: {e}")
                results.append({
                    'file_path': str(filepath),
                    'error': str(e)
                })
        return results

