"""
File mover - Moves files to organized directory structure
"""

from pathlib import Path
from typing import Dict, Optional, Any
import shutil

from utils.logger import logger
from utils.config import Config


class FileMover:
    """Handles moving files to organized directory structures"""
    
    def __init__(self):
        self.config = Config()
        self.logger = logger
    
    def move_file(
        self,
        file_path: Path,
        metadata: Dict[str, Any],
        dry_run: bool = False
    ) -> Dict[str, Any]:
        """
        Move file to organized structure based on metadata
        
        Args:
            file_path: Path to file
            metadata: Media metadata
            dry_run: If True, don't actually move
            
        Returns:
            Operation result
        """
        result = {
            'success': False,
            'original_path': str(file_path),
            'new_path': None,
            'error': None,
            'dry_run': dry_run
        }
        
        try:
            if not file_path.exists():
                result['error'] = f"File not found: {file_path}"
                return result
            
            # Get target directory
            target_dir = self._get_target_directory(metadata)
            if not target_dir:
                result['error'] = "Could not determine target directory"
                return result
            
            # Create target directory
            target_dir.mkdir(parents=True, exist_ok=True)
            
            # Determine new filename
            new_name = file_path.name  # Keep original name or use from metadata
            target_path = target_dir / new_name
            
            # Check if target exists
            if target_path.exists() and target_path != file_path:
                result['error'] = f"Target file already exists: {target_path}"
                return result
            
            if not dry_run:
                # Move file
                shutil.move(str(file_path), str(target_path))
                result['new_path'] = str(target_path)
                result['success'] = True
                self.logger.info(f"Moved: {file_path} -> {target_path}")
            else:
                result['new_path'] = str(target_path)
                result['success'] = True
                self.logger.info(f"[DRY RUN] Would move: {file_path} -> {target_path}")
            
        except Exception as e:
            result['error'] = str(e)
            self.logger.error(f"Error moving file {file_path}: {e}")
        
        return result
    
    def _get_target_directory(self, metadata: Dict[str, Any]) -> Optional[Path]:
        """Get target directory based on metadata and config"""
        try:
            media_type = metadata.get('media_type', 'movie').lower()
            auto_move = self.config.get('auto_move_files', False)
            
            if not auto_move:
                return None
            
            # Get move paths from config
            move_paths = self.config.get('move_paths', {})
            base_path = move_paths.get(media_type)
            
            if not base_path:
                return None
            
            # Get organization template from config
            org_templates = self.config.get('organization_templates', {})
            template = org_templates.get(media_type, base_path)
            
            # Format path with metadata
            title = metadata.get('title', 'Unknown')
            year = metadata.get('year')
            season = metadata.get('season')
            episode = metadata.get('episode')
            genre = metadata.get('genres', [])
            genre_name = genre[0] if genre else None
            
            # Replace placeholders in template
            path = template.replace('{title}', self._sanitize_path(title))
            
            if year:
                path = path.replace('{year}', str(year))
            else:
                path = path.replace('{year}', '')
            
            if season is not None:
                path = path.replace('{season}', f"Season {season:02d}")
                path = path.replace('{season:02d}', f"{season:02d}")
            else:
                path = path.replace('{season}', '').replace('{season:02d}', '')
            
            if episode is not None:
                path = path.replace('{episode}', str(episode))
                path = path.replace('{episode:02d}', f"{episode:02d}")
            
            if genre_name:
                path = path.replace('{genre}', self._sanitize_path(genre_name))
            
            # Handle media type placeholders
            if media_type == 'movie':
                path = path.replace('{media_type}', 'Movies')
            elif media_type in ('series', 'tv'):
                path = path.replace('{media_type}', 'TV Shows')
            elif media_type == 'anime':
                path = path.replace('{media_type}', 'Anime')
            else:
                path = path.replace('{media_type}', media_type.title())
            
            # Clean up double slashes and trailing separators
            path = path.replace('//', '/').replace('\\\\', '\\').strip('/').strip('\\')
            
            return Path(path)
            
        except Exception as e:
            self.logger.error(f"Error getting target directory: {e}")
            return None
    
    def _sanitize_path(self, text: str) -> str:
        """Sanitize text for use in file path"""
        # Remove invalid characters
        invalid_chars = '<>:"/\\|?*'
        for char in invalid_chars:
            text = text.replace(char, '')
        
        # Remove multiple spaces
        import re
        text = re.sub(r'\s+', ' ', text)
        
        return text.strip()

