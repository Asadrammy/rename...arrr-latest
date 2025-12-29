"""
Subtitle Renaming - Matches subtitle files to main media files
"""

from pathlib import Path
from typing import Dict, Optional, Any, List
import re

from utils.logger import logger
from media.mediainfo_extractor import MediaInfoExtractor


class SubtitleRenamer:
    """Handles renaming of subtitle files to match main media files"""
    
    SUBTITLE_EXTENSIONS = {'.srt', '.ass', '.ssa', '.vtt', '.sub', '.idx'}
    
    def __init__(self):
        self.mediainfo = MediaInfoExtractor()
    
    def find_matching_subtitles(self, media_file: Path) -> List[Path]:
        """
        Find subtitle files that match a media file
        
        Args:
            media_file: Path to the main media file
            
        Returns:
            List of matching subtitle file paths
        """
        subtitles = []
        media_dir = media_file.parent
        media_stem = media_file.stem
        
        # Look for subtitle files with similar names
        for ext in self.SUBTITLE_EXTENSIONS:
            # Exact match
            subtitle_file = media_dir / f"{media_stem}{ext}"
            if subtitle_file.exists():
                subtitles.append(subtitle_file)
            
            # With language codes
            for lang_code in ['eng', 'ger', 'deu', 'jpn', 'fra', 'spa', 'ita']:
                subtitle_file = media_dir / f"{media_stem}.{lang_code}{ext}"
                if subtitle_file.exists():
                    subtitles.append(subtitle_file)
                
                # Forced subtitles
                subtitle_file = media_dir / f"{media_stem}.{lang_code}.forced{ext}"
                if subtitle_file.exists():
                    subtitles.append(subtitle_file)
        
        return subtitles
    
    def rename_subtitle(
        self,
        subtitle_file: Path,
        base_name: str,
        language_code: Optional[str] = None,
        is_forced: bool = False
    ) -> Dict[str, Any]:
        """
        Rename a subtitle file to match the main media file
        
        Args:
            subtitle_file: Path to subtitle file
            base_name: Base name (without extension) from main media file
            language_code: Language code (e.g., 'eng', 'ger', 'deu')
            is_forced: Whether this is a forced subtitle
            
        Returns:
            Dictionary with operation result
        """
        result = {
            'success': False,
            'original_path': str(subtitle_file),
            'new_path': None,
            'error': None
        }
        
        try:
            if not subtitle_file.exists():
                result['error'] = f"Subtitle file not found: {subtitle_file}"
                return result
            
            # Build new filename
            ext = subtitle_file.suffix
            new_name_parts = [base_name]
            
            if language_code:
                new_name_parts.append(language_code)
            
            if is_forced:
                new_name_parts.append('forced')
            
            new_name = '.'.join(new_name_parts) + ext
            new_path = subtitle_file.parent / new_name
            
            # Check if target exists
            if new_path.exists() and new_path != subtitle_file:
                result['error'] = f"Target file already exists: {new_path}"
                return result
            
            # Rename
            subtitle_file.rename(new_path)
            result['new_path'] = str(new_path)
            result['success'] = True
            logger.info(f"Renamed subtitle: {subtitle_file} -> {new_path}")
            
        except Exception as e:
            result['error'] = str(e)
            logger.error(f"Error renaming subtitle {subtitle_file}: {e}")
        
        return result
    
    def rename_subtitles_for_media(
        self,
        media_file: Path,
        base_name: str,
        mediainfo: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Rename all matching subtitles for a media file
        
        Args:
            media_file: Path to main media file
            base_name: Base name for subtitle files
            mediainfo: Optional MediaInfo data to extract language info
            
        Returns:
            List of rename operation results
        """
        results = []
        
        # Find matching subtitles
        subtitles = self.find_matching_subtitles(media_file)
        
        # Extract language info from MediaInfo if available
        subtitle_languages = {}
        if mediainfo:
            for sub in mediainfo.get('subtitles', []):
                lang = sub.get('language', '')
                forced = sub.get('forced', False)
                if lang:
                    lang_code = self._format_language_code(lang)
                    subtitle_languages[lang_code] = forced
        
        # Rename each subtitle
        for subtitle_file in subtitles:
            # Try to detect language and forced status from filename
            lang_code, is_forced = self._parse_subtitle_filename(subtitle_file)
            
            # Use MediaInfo if available
            if mediainfo and not lang_code:
                # Try to match with MediaInfo subtitle tracks
                for sub in mediainfo.get('subtitles', []):
                    sub_lang = sub.get('language', '')
                    if sub_lang:
                        sub_lang_code = self._format_language_code(sub_lang)
                        if sub_lang_code in subtitle_languages:
                            lang_code = sub_lang_code
                            is_forced = subtitle_languages[sub_lang_code]
                            break
            
            result = self.rename_subtitle(subtitle_file, base_name, lang_code, is_forced)
            results.append(result)
        
        return results
    
    def _parse_subtitle_filename(self, subtitle_file: Path) -> tuple[Optional[str], bool]:
        """Parse language code and forced status from filename"""
        stem = subtitle_file.stem
        parts = stem.split('.')
        
        lang_code = None
        is_forced = False
        
        # Common language codes
        lang_codes = ['eng', 'ger', 'deu', 'jpn', 'fra', 'spa', 'ita', 'por', 'rus', 'chi', 'kor']
        
        for part in parts:
            if part.lower() in lang_codes:
                lang_code = part.lower()
            if part.lower() == 'forced':
                is_forced = True
        
        return lang_code, is_forced
    
    def _format_language_code(self, language: str) -> str:
        """Format language to 3-letter code"""
        lang_map = {
            'de': 'ger', 'deu': 'ger', 'german': 'ger',
            'en': 'eng', 'eng': 'eng', 'english': 'eng',
            'ja': 'jpn', 'jpn': 'jpn', 'japanese': 'jpn',
            'fr': 'fra', 'fra': 'fra', 'french': 'fra',
            'es': 'spa', 'spa': 'spa', 'spanish': 'spa',
            'it': 'ita', 'ita': 'ita', 'italian': 'ita',
        }
        
        lang_lower = language.lower().strip()
        return lang_map.get(lang_lower, lang_lower[:3] if len(lang_lower) >= 3 else lang_lower)

