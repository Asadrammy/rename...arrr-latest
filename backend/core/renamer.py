"""
Core renaming engine for Rename...arrr
"""

from pathlib import Path
from typing import Dict, Optional, Any
from datetime import datetime
import shutil

from utils.logger import logger
from utils.validators import Validators
from core.naming_engine import NamingEngine
from core.advanced_naming_engine import AdvancedNamingEngine


class Renamer:
    """Handles file renaming operations"""
    
    def __init__(self, use_advanced: bool = True):
        if use_advanced:
            self.naming_engine = AdvancedNamingEngine()
        else:
            self.naming_engine = NamingEngine()
    
    def generate_new_name(
        self,
        file_info: Dict[str, Any],
        format_string: Optional[str] = None,
        media_type: Optional[str] = None
    ) -> str:
        """
        Generate new filename based on file info and format
        
        Args:
            file_info: File identification result
            format_string: Custom format string (optional)
            media_type: Override media type
            
        Returns:
            New filename (without path)
        """
        if not format_string:
            format_string = self._get_default_format(media_type or file_info.get('media_type'))
        
        # Extract variables for naming
        parsed = file_info.get('parsed_info', {})
        variables = {
            'title': parsed.get('title', 'Unknown'),
            'year': parsed.get('year'),
            'season': parsed.get('season'),
            'episode': parsed.get('episode'),
            'episode_title': parsed.get('episode_title'),
            'quality': parsed.get('quality', ''),
            'codec': parsed.get('codec', ''),
            'audio_codec': parsed.get('audio_codec', ''),
            'source': parsed.get('source', ''),
            'group': parsed.get('group', ''),
        }
        
        # Add MediaInfo formatting if available
        mediainfo = file_info.get('mediainfo', {})
        if mediainfo:
            from media.mediainfo_extractor import MediaInfoExtractor
            from core.audio_processor import AudioProcessor
            
            extractor = MediaInfoExtractor()
            formatted_mediainfo = extractor.format_for_naming(mediainfo)
            
            # Process audio tracks with AudioProcessor for complex formatting
            audio_processor = AudioProcessor()
            audio_tracks = mediainfo.get('audio', [])
            audio_formatted = audio_processor.process_audio_tracks(
                audio_tracks,
                filename=file_info.get('file_name') or file_info.get('file_path')
            )
            
            # Get filename for language/forced/thumb extensions
            filename = file_info.get('file_name') or file_info.get('file_path', '')
            lang_ext = audio_processor.get_language_extension(filename)
            forced_ext = audio_processor.get_forced_extension(filename)
            thumb_ext = audio_processor.get_thumb_extension(filename)
            
            # Add MediaInfo variables
            variables.update({
                'vf': formatted_mediainfo.get('vf', ''),
                'videoFormat': formatted_mediainfo.get('vf', ''),
                'video_codec': formatted_mediainfo.get('video_codec', ''),
                'audio_tracks': audio_formatted,
                'audioLanguageList': audio_formatted,  # Alias for compatibility
                'audioChannelList': '',  # Will be part of audio_tracks
                'audioCodecList': '',  # Will be part of audio_tracks
                'mediainfo_string': formatted_mediainfo.get('mediainfo_string', ''),
                'lang_ext': lang_ext,
                'forced_ext': forced_ext,
                'thumb_ext': thumb_ext,
            })
            
            # Add metadata variables if available
            metadata = file_info.get('metadata', {})
            if metadata:
                variables.update({
                    'tmdb': str(metadata.get('tmdb_id') or metadata.get('id') or ''),
                    'showTitle': parsed.get('title', '') or variables.get('title', ''),
                    'showYear': parsed.get('year', '') or variables.get('year', ''),
                    'seasonNr': parsed.get('season', '') or variables.get('season', ''),
                    'seasonNr2': parsed.get('season', '') or variables.get('season', ''),
                    'episodeNr2': parsed.get('episode', '') or variables.get('episode', ''),
                    'edition': metadata.get('edition') or '',
                })
            
            # Set title_year for {ny} format
            title = variables.get('title', '')
            year = variables.get('year')
            if year:
                variables['title_year'] = f"{title} ({year})"
            else:
                variables['title_year'] = title
        
        # Generate new name
        new_name = self.naming_engine.format(format_string, variables, file_info)
        
        # Preserve original extension
        # Handle both 'file_path' and 'path' for compatibility
        file_path = file_info.get('file_path') or file_info.get('path')
        if not file_path:
            raise ValueError("file_info must contain 'file_path' or 'path'")
        
        original_path = Path(file_path)
        extension = original_path.suffix
        new_name = new_name + extension
        
        # Validate and sanitize
        is_valid, error = Validators.validate_filename(new_name)
        if not is_valid:
            # Sanitize if invalid
            new_name = Validators.sanitize_filename(new_name) + extension
        
        return new_name
    
    def rename_file(
        self,
        original_path: Path,
        new_name: str,
        target_dir: Optional[Path] = None,
        dry_run: bool = False,
        backup_original: bool = False
    ) -> Dict[str, Any]:
        """
        Rename a file
        
        Args:
            original_path: Original file path
            new_name: New filename (or full path)
            target_dir: Target directory (if moving file)
            dry_run: If True, don't actually rename
            backup_original: If True, create a backup of the original file
            
        Returns:
            Dictionary with operation result
        """
        result = {
            'success': False,
            'original_path': str(original_path),
            'new_path': None,
            'backup_path': None,
            'error': None,
            'dry_run': dry_run
        }
        
        try:
            # Validate original path
            is_valid, error = Validators.validate_file_path(str(original_path))
            if not is_valid:
                result['error'] = error
                return result
            
            # Validate new filename
            is_valid, error = Validators.validate_filename(new_name)
            if not is_valid:
                # Sanitize filename
                new_name = Validators.sanitize_filename(new_name)
                # Re-add extension
                extension = original_path.suffix
                new_name = new_name.rsplit('.', 1)[0] + extension
            
            # Determine target path
            if target_dir:
                # Validate target directory
                is_valid, error = Validators.validate_directory_path(str(target_dir))
                if not is_valid:
                    result['error'] = error
                    return result
                target_path = target_dir / new_name
            else:
                target_path = original_path.parent / new_name
            
            # Check if target exists
            if target_path.exists() and target_path != original_path:
                result['error'] = f"Target file already exists: {target_path}"
                return result
            
            if not dry_run:
                # Create backup if requested
                if backup_original:
                    backup_path = self._create_backup(original_path)
                    if backup_path:
                        result['backup_path'] = str(backup_path)
                
                # Perform rename
                original_path.rename(target_path)
                result['new_path'] = str(target_path)
                result['success'] = True
                logger.info(f"Renamed: {original_path} -> {target_path}")
            else:
                result['new_path'] = str(target_path)
                result['success'] = True
                logger.info(f"[DRY RUN] Would rename: {original_path} -> {target_path}")
            
        except Exception as e:
            result['error'] = str(e)
            logger.error(f"Error renaming {original_path}: {e}")
        
        return result
    
    def _create_backup(self, filepath: Path) -> Optional[Path]:
        """Create a backup of the original file"""
        try:
            from utils.config import Config
            config = Config()
            backup_dir = config.get('backup_directory', '')
            
            if backup_dir:
                backup_path = Path(backup_dir)
            else:
                # Use .backup directory in same location
                backup_path = filepath.parent / '.backup'
            
            backup_path.mkdir(parents=True, exist_ok=True)
            
            # Create backup filename with timestamp
            from datetime import datetime
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            backup_filename = f"{filepath.stem}_{timestamp}{filepath.suffix}"
            backup_file = backup_path / backup_filename
            
            # Copy file
            import shutil
            shutil.copy2(filepath, backup_file)
            logger.info(f"Created backup: {backup_file}")
            return backup_file
            
        except Exception as e:
            logger.warning(f"Error creating backup: {e}")
            return None
    
    def rename_batch(
        self,
        operations: list[Dict[str, Any]],
        dry_run: bool = False,
        stop_on_error: bool = False
    ) -> list[Dict[str, Any]]:
        """
        Rename multiple files with improved error handling
        
        Args:
            operations: List of {original_path, new_name, target_dir} dicts
            dry_run: If True, don't actually rename
            stop_on_error: If True, stop on first error; otherwise continue
            
        Returns:
            List of operation results with success/error status
        """
        results = []
        successful = 0
        failed = 0
        
        for i, op in enumerate(operations):
            try:
                original_path = Path(op['original_path'])
                new_name = op['new_name']
                target_dir = Path(op['target_dir']) if op.get('target_dir') else None
                
                result = self.rename_file(original_path, new_name, target_dir, dry_run)
                results.append(result)
                
                if result['success']:
                    successful += 1
                else:
                    failed += 1
                    if stop_on_error:
                        logger.warning(f"Stopping batch operation due to error at index {i}")
                        break
            except Exception as e:
                failed += 1
                error_result = {
                    'success': False,
                    'original_path': op.get('original_path', 'unknown'),
                    'new_path': None,
                    'error': str(e),
                    'dry_run': dry_run
                }
                results.append(error_result)
                logger.error(f"Error in batch rename operation {i}: {e}")
                if stop_on_error:
                    break
        
        logger.info(f"Batch rename complete: {successful} successful, {failed} failed out of {len(operations)} operations")
        return results
    
    def _get_default_format(self, media_type: Optional[str]) -> str:
        """Get default format string for media type"""
        formats = {
            'movie': '{title} ({year})',
            'series': '{title} - S{season:02d}E{episode:02d}',
            'anime': '{title} - S{season:02d}E{episode:02d}',
            'music': '{title} - {artist}',
        }
        return formats.get(media_type, '{title}')
    
    def undo_rename(self, history_entry: Dict[str, Any], use_backup: bool = True) -> Dict[str, Any]:
        """
        Undo a rename operation - supports both history and backup file
        
        Args:
            history_entry: History entry with original_path and new_path
            use_backup: If True, try to use backup file if history file doesn't exist
            
        Returns:
            Result dictionary
        """
        result = {
            'success': False,
            'error': None,
            'method': None  # 'history' or 'backup'
        }
        
        try:
            new_path = Path(history_entry['new_path'])
            original_path = Path(history_entry['original_path'])
            
            # Method 1: Use history (current renamed file)
            if new_path.exists():
                if original_path.exists():
                    result['error'] = f"Original path already exists: {original_path}"
                    return result
                
                new_path.rename(original_path)
                result['success'] = True
                result['method'] = 'history'
                logger.info(f"Undone rename using history: {new_path} -> {original_path}")
                return result
            
            # Method 2: Use backup file if available
            if use_backup:
                backup_path = self._find_backup_file(original_path)
                if backup_path and backup_path.exists():
                    if original_path.exists():
                        result['error'] = f"Original path already exists: {original_path}"
                        return result
                    
                    import shutil
                    shutil.copy2(backup_path, original_path)
                    result['success'] = True
                    result['method'] = 'backup'
                    logger.info(f"Undone rename using backup: {backup_path} -> {original_path}")
                    return result
            
            result['error'] = f"File not found: {new_path} (and no backup available)"
            
        except Exception as e:
            result['error'] = str(e)
            logger.error(f"Error undoing rename: {e}")
        
        return result
    
    def _find_backup_file(self, original_path: Path) -> Optional[Path]:
        """Find backup file for a given original path"""
        try:
            from utils.config import Config
            config = Config()
            backup_dir = config.get('backup_directory', '')
            
            if backup_dir:
                backup_path = Path(backup_dir)
            else:
                backup_path = original_path.parent / '.backup'
            
            if not backup_path.exists():
                return None
            
            # Look for backup files matching the original filename
            # Format: originalname_YYYYMMDD_HHMMSS.ext
            pattern = f"{original_path.stem}_*{original_path.suffix}"
            backups = list(backup_path.glob(pattern))
            
            if backups:
                # Return most recent backup
                backups.sort(key=lambda p: p.stat().st_mtime, reverse=True)
                return backups[0]
            
            return None
            
        except Exception as e:
            logger.warning(f"Error finding backup file: {e}")
            return None

