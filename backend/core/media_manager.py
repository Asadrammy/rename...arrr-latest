"""
Media Manager - Library scanner and batch operations
"""

from pathlib import Path
from typing import Dict, List, Optional, Any
import os

from core.file_identifier import FileIdentifier
from metadata.fetcher_manager import FetcherManager
from utils.database import Database
from utils.logger import logger


class MediaManager:
    """Manages media library scanning and batch operations"""
    
    def __init__(self):
        self.file_identifier = FileIdentifier()
        self.fetcher_manager = FetcherManager()
        self.db = Database()
        self.logger = logger
    
    def scan_directory(
        self,
        directory: Path,
        recursive: bool = True,
        media_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """
        Scan directory for media files
        
        Args:
            directory: Directory to scan
            recursive: Scan subdirectories
            media_types: Filter by media types (optional)
            
        Returns:
            List of identified files
        """
        if not directory.exists() or not directory.is_dir():
            raise ValueError(f"Invalid directory: {directory}")
        
        results = []
        
        # Supported extensions
        video_exts = {'.mp4', '.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm', '.m4v', '.mpg', '.mpeg', '.ts', '.m2ts'}
        audio_exts = {'.mp3', '.flac', '.wav', '.aac', '.ogg', '.m4a', '.wma', '.opus'}
        all_exts = video_exts | audio_exts
        
        # Scan files
        pattern = '**/*' if recursive else '*'
        for file_path in directory.glob(pattern):
            if file_path.is_file() and file_path.suffix.lower() in all_exts:
                try:
                    # Filter by media type if specified
                    if media_types:
                        # We need to identify first to check type
                        file_info = self.file_identifier.identify(file_path)
                        if file_info.get('media_type') not in media_types:
                            continue
                    
                    file_info = self.file_identifier.identify(file_path)
                    results.append(file_info)
                    
                except Exception as e:
                    self.logger.warning(f"Error identifying {file_path}: {e}")
        
        return results
    
    def get_library_status(
        self,
        directory: Path,
        recursive: bool = True
    ) -> Dict[str, Any]:
        """
        Get status of media library (NFO files, images, metadata)
        
        Args:
            directory: Library directory
            recursive: Scan subdirectories
            
        Returns:
            Status dictionary
        """
        files = self.scan_directory(directory, recursive)
        
        status = {
            'total_files': len(files),
            'with_nfo': 0,
            'with_poster': 0,
            'with_fanart': 0,
            'with_banner': 0,
            'with_trailer': 0,
            'with_metadata': 0,
            'missing_nfo': [],
            'missing_images': [],
            'missing_metadata': []
        }
        
        for file_info in files:
            file_path = Path(file_info['file_path'])
            base_path = file_path.parent
            
            # Check NFO
            nfo_path = file_path.with_suffix('.nfo')
            if nfo_path.exists():
                status['with_nfo'] += 1
            else:
                status['missing_nfo'].append(str(file_path))
            
            # Check images
            poster = base_path / 'poster.jpg'
            fanart = base_path / 'fanart.jpg'
            banner = base_path / 'banner.jpg'
            
            if poster.exists():
                status['with_poster'] += 1
            if fanart.exists():
                status['with_fanart'] += 1
            if banner.exists():
                status['with_banner'] += 1
            
            if not poster.exists() and not fanart.exists():
                status['missing_images'].append(str(file_path))
            
            # Check for trailer file
            trailer = base_path / 'trailer.mp4'
            if trailer.exists():
                status['with_trailer'] += 1
            
            # Check metadata cache
            cached = self.db.get_cached_media(str(file_path))
            if cached and cached.get('metadata_json'):
                status['with_metadata'] += 1
            else:
                status['missing_metadata'].append(str(file_path))
        
        return status
    
    def get_detailed_status(
        self,
        directory: Path,
        recursive: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Get detailed status per file in library
        
        Args:
            directory: Library directory
            recursive: Scan subdirectories
            
        Returns:
            List of file status dictionaries
        """
        files = self.scan_directory(directory, recursive)
        detailed_status = []
        
        for file_info in files:
            file_path = Path(file_info['file_path'])
            base_path = file_path.parent
            
            file_status = {
                'file_path': str(file_path),
                'file_name': file_info.get('file_name', file_path.name),
                'media_type': file_info.get('media_type', 'unknown'),
                'title': file_info.get('parsed_info', {}).get('title', 'Unknown'),
                'year': file_info.get('parsed_info', {}).get('year'),
                'season': file_info.get('parsed_info', {}).get('season'),
                'episode': file_info.get('parsed_info', {}).get('episode'),
                'has_nfo': False,
                'has_poster': False,
                'has_fanart': False,
                'has_banner': False,
                'has_trailer': False,
                'has_metadata': False,
                'nfo_path': None,
                'poster_path': None,
                'fanart_path': None,
                'banner_path': None,
                'trailer_path': None,
                'status': 'complete'  # complete, partial, missing
            }
            
            # Check NFO
            nfo_path = file_path.with_suffix('.nfo')
            if nfo_path.exists():
                file_status['has_nfo'] = True
                file_status['nfo_path'] = str(nfo_path)
            
            # Check images
            poster = base_path / 'poster.jpg'
            fanart = base_path / 'fanart.jpg'
            banner = base_path / 'banner.jpg'
            
            if poster.exists():
                file_status['has_poster'] = True
                file_status['poster_path'] = str(poster)
            if fanart.exists():
                file_status['has_fanart'] = True
                file_status['fanart_path'] = str(fanart)
            if banner.exists():
                file_status['has_banner'] = True
                file_status['banner_path'] = str(banner)
            
            # Check for trailer
            trailer = base_path / 'trailer.mp4'
            if trailer.exists():
                file_status['has_trailer'] = True
                file_status['trailer_path'] = str(trailer)
            
            # Check metadata cache
            cached = self.db.get_cached_media(str(file_path))
            if cached and cached.get('metadata_json'):
                file_status['has_metadata'] = True
            
            # Determine overall status
            has_items = [
                file_status['has_nfo'],
                file_status['has_poster'],
                file_status['has_metadata']
            ]
            if all(has_items):
                file_status['status'] = 'complete'
            elif any(has_items):
                file_status['status'] = 'partial'
            else:
                file_status['status'] = 'missing'
            
            detailed_status.append(file_status)
        
        return detailed_status
    
    def batch_fetch_metadata(
        self,
        file_infos: List[Dict[str, Any]],
        use_cache: bool = True
    ) -> List[Dict[str, Any]]:
        """Batch fetch metadata for multiple files"""
        return self.fetcher_manager.fetch_batch(file_infos, use_cache=use_cache)
    
    def batch_generate_nfo(
        self,
        files_with_metadata: List[Dict[str, Any]],
        format: str = 'kodi'
    ) -> List[Dict[str, Any]]:
        """
        Batch generate NFO files
        
        Args:
            files_with_metadata: List of {file_info, metadata} dicts
            format: NFO format
            
        Returns:
            List of operation results
        """
        from nfo.kodi_generator import KodiNFOGenerator
        
        generator = KodiNFOGenerator()
        results = []
        
        for item in files_with_metadata:
            file_info = item.get('file_info', {})
            metadata = item.get('metadata', {})
            
            if not metadata:
                results.append({
                    'file': file_info.get('file_path'),
                    'success': False,
                    'error': 'No metadata available'
                })
                continue
            
            try:
                file_path = Path(file_info['file_path'])
                nfo_path = file_path.with_suffix('.nfo')
                
                # Add media type to metadata
                metadata['media_type'] = file_info.get('media_type', 'movie')
                
                success = generator.generate(metadata, nfo_path)
                results.append({
                    'file': str(file_path),
                    'success': success,
                    'nfo_path': str(nfo_path) if success else None
                })
                
            except Exception as e:
                self.logger.error(f"Error generating NFO for {file_info.get('file_path')}: {e}")
                results.append({
                    'file': file_info.get('file_path'),
                    'success': False,
                    'error': str(e)
                })
        
        return results
    
    def batch_download_images(
        self,
        files_with_metadata: List[Dict[str, Any]],
        image_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """
        Batch download images for multiple files
        
        Args:
            files_with_metadata: List of {file_info, metadata} dicts
            image_types: Types of images to download
            
        Returns:
            List of operation results
        """
        from images.organizer import ImageOrganizer
        
        organizer = ImageOrganizer()
        results = []
        
        for item in files_with_metadata:
            file_info = item.get('file_info', {})
            metadata = item.get('metadata', {})
            
            if not metadata:
                results.append({
                    'file': file_info.get('file_path'),
                    'success': False,
                    'error': 'No metadata available'
                })
                continue
            
            try:
                file_path = Path(file_info['file_path'])
                metadata['media_type'] = file_info.get('media_type', 'movie')
                
                image_results = organizer.organize_images(metadata, file_path, image_types)
                
                # Handle both old format (bool) and new format (dict with success/path)
                success_values = []
                for v in image_results.values():
                    if isinstance(v, dict):
                        success_values.append(v.get('success', False))
                    else:
                        success_values.append(bool(v))
                
                results.append({
                    'file': str(file_path),
                    'success': any(success_values),
                    'images': image_results
                })
                
            except Exception as e:
                self.logger.error(f"Error downloading images for {file_info.get('file_path')}: {e}")
                results.append({
                    'file': file_info.get('file_path'),
                    'success': False,
                    'error': str(e)
                })
        
        return results

