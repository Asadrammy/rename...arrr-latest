"""
Subtitle management for Rename...arrr
"""

from pathlib import Path
from typing import Dict, Optional, Any, List
import shutil

from utils.logger import logger
from utils.validators import Validators
from media.mediainfo_extractor import MediaInfoExtractor


class SubtitleManager:
    """Manages subtitle files for media"""
    
    # Supported subtitle extensions
    SUBTITLE_EXTENSIONS = {'.srt', '.ass', '.ssa', '.vtt', '.sub', '.idx'}
    
    def __init__(self):
        self.logger = logger
        self.mediainfo = MediaInfoExtractor()
    
    def find_subtitles(self, media_file: Path) -> List[Path]:
        """
        Find subtitle files associated with a media file
        Enhanced search similar to Tiny Media Manager:
        - Exact name matches
        - Partial name matches
        - All subtitle files in directory (if no exact match)
        - Check common subtitle subdirectories
        
        Args:
            media_file: Path to media file
            
        Returns:
            List of subtitle file paths
        """
        if not media_file.exists():
            return []
        
        media_dir = media_file.parent
        media_stem = media_file.stem
        media_name_lower = media_stem.lower()
        
        subtitles = []
        found_exact_match = False
        
        # Strategy 1: Look for exact name matches (highest priority)
        for ext in self.SUBTITLE_EXTENSIONS:
            # Exact match
            subtitle_file = media_dir / f"{media_stem}{ext}"
            if subtitle_file.exists():
                subtitles.append(subtitle_file)
                found_exact_match = True
            
            # With language codes
            for lang_code in ['en', 'eng', 'fr', 'fre', 'de', 'ger', 'es', 'spa', 'ja', 'jpn', 'zh', 'chi', 'it', 'ita', 'pt', 'por', 'ru', 'rus', 'ko', 'kor']:
                subtitle_file = media_dir / f"{media_stem}.{lang_code}{ext}"
                if subtitle_file.exists() and subtitle_file not in subtitles:
                    subtitles.append(subtitle_file)
                    found_exact_match = True
                
                # Forced subtitles
                subtitle_file = media_dir / f"{media_stem}.{lang_code}.forced{ext}"
                if subtitle_file.exists() and subtitle_file not in subtitles:
                    subtitles.append(subtitle_file)
                    found_exact_match = True
        
        # Strategy 2: If no exact matches, search for partial matches
        if not found_exact_match:
            # Get all subtitle files in the directory
            all_subtitle_files = []
            for ext in self.SUBTITLE_EXTENSIONS:
                all_subtitle_files.extend(media_dir.glob(f"*{ext}"))
            
            # Try to find subtitles with similar names
            # Extract key parts from media filename (title, season/episode, etc.)
            media_parts = self._extract_key_parts(media_stem)
            
            for subtitle_file in all_subtitle_files:
                subtitle_stem = subtitle_file.stem.lower()
                subtitle_parts = self._extract_key_parts(subtitle_stem)
                
                # Check if subtitle has matching key parts
                if self._has_matching_parts(media_parts, subtitle_parts):
                    if subtitle_file not in subtitles:
                        subtitles.append(subtitle_file)
        
        # Strategy 3: Check common subtitle subdirectories
        subtitle_dirs = ['Subs', 'Subtitles', 'subs', 'subtitles', 'Sub', 'sub']
        for sub_dir_name in subtitle_dirs:
            sub_dir = media_dir / sub_dir_name
            if sub_dir.exists() and sub_dir.is_dir():
                # Look for exact matches in subdirectory
                for ext in self.SUBTITLE_EXTENSIONS:
                    subtitle_file = sub_dir / f"{media_stem}{ext}"
                    if subtitle_file.exists() and subtitle_file not in subtitles:
                        subtitles.append(subtitle_file)
                    
                    # With language codes
                    for lang_code in ['en', 'eng', 'fr', 'de', 'es', 'ja', 'zh']:
                        subtitle_file = sub_dir / f"{media_stem}.{lang_code}{ext}"
                        if subtitle_file.exists() and subtitle_file not in subtitles:
                            subtitles.append(subtitle_file)
        
        # Strategy 4: If still no matches, return all subtitle files in directory
        # (user can manually associate them)
        if not subtitles:
            for ext in self.SUBTITLE_EXTENSIONS:
                all_subs = list(media_dir.glob(f"*{ext}"))
                subtitles.extend(all_subs)
        
        # Remove duplicates and return
        return list(dict.fromkeys(subtitles))  # Preserves order while removing duplicates
    
    def _extract_key_parts(self, filename: str) -> List[str]:
        """
        Extract key identifying parts from a filename
        (title, season/episode numbers, year, etc.)
        """
        import re
        parts = []
        
        # Extract season/episode patterns (S01E01, S1E1, 1x01, etc.)
        season_episode = re.search(r'[Ss](\d+)[Ee](\d+)', filename)
        if season_episode:
            parts.append(f"s{season_episode.group(1).zfill(2)}e{season_episode.group(2).zfill(2)}")
        
        # Extract year
        year = re.search(r'\b(19|20)\d{2}\b', filename)
        if year:
            parts.append(year.group(0))
        
        # Extract title (first significant word sequence, usually before year/season)
        # Remove common words and extract main title
        title_match = re.match(r'^([A-Za-z][^0-9]*?)(?:\s+\d|$)', filename)
        if title_match:
            title = title_match.group(1).strip()
            # Take first 2-3 words as key identifier
            title_words = [w for w in title.split() if len(w) > 2][:3]
            if title_words:
                parts.extend([w.lower() for w in title_words])
        
        return parts
    
    def _has_matching_parts(self, media_parts: List[str], subtitle_parts: List[str]) -> bool:
        """
        Check if subtitle parts match media file parts
        """
        if not media_parts or not subtitle_parts:
            return False
        
        # Check if at least 2 key parts match
        matches = sum(1 for part in media_parts if part in subtitle_parts)
        return matches >= 2
    
    def rename_subtitle(
        self,
        subtitle_file: Path,
        new_name: str,
        dry_run: bool = False
    ) -> Dict[str, Any]:
        """
        Rename a subtitle file to match media file
        
        Args:
            subtitle_file: Path to subtitle file
            new_name: New name (without extension)
            dry_run: If True, don't actually rename
            
        Returns:
            Operation result
        """
        result = {
            'success': False,
            'original_path': str(subtitle_file),
            'new_path': None,
            'error': None,
            'dry_run': dry_run
        }
        
        try:
            if not subtitle_file.exists():
                result['error'] = f"Subtitle file not found: {subtitle_file}"
                return result
            
            # Preserve extension
            extension = subtitle_file.suffix
            new_path = subtitle_file.parent / f"{new_name}{extension}"
            
            # Validate new filename
            is_valid, error = Validators.validate_filename(new_path.name)
            if not is_valid:
                result['error'] = error
                return result
            
            # Check if target exists
            if new_path.exists() and new_path != subtitle_file:
                result['error'] = f"Target file already exists: {new_path}"
                return result
            
            if not dry_run:
                subtitle_file.rename(new_path)
                result['new_path'] = str(new_path)
                result['success'] = True
                self.logger.info(f"Renamed subtitle: {subtitle_file} -> {new_path}")
            else:
                result['new_path'] = str(new_path)
                result['success'] = True
                self.logger.info(f"[DRY RUN] Would rename subtitle: {subtitle_file} -> {new_path}")
            
        except Exception as e:
            result['error'] = str(e)
            self.logger.error(f"Error renaming subtitle {subtitle_file}: {e}")
        
        return result
    
    def rename_subtitles_for_media(
        self,
        media_file: Path,
        new_media_name: str,
        dry_run: bool = False
    ) -> List[Dict[str, Any]]:
        """
        Rename all subtitle files for a media file
        
        Args:
            media_file: Path to media file
            new_media_name: New name for media file (without extension)
            dry_run: If True, don't actually rename
            
        Returns:
            List of operation results
        """
        subtitles = self.find_subtitles(media_file)
        results = []
        
        for subtitle in subtitles:
            # Extract language code if present
            stem = subtitle.stem
            media_stem = media_file.stem
            
            # Check if subtitle has language code
            if '.' in stem and stem.startswith(media_stem):
                # Has language code like "movie.en"
                lang_part = stem[len(media_stem) + 1:]
                new_name = f"{new_media_name}.{lang_part}"
            else:
                # No language code
                new_name = new_media_name
            
            result = self.rename_subtitle(subtitle, new_name, dry_run)
            results.append(result)
        
        return results
    
    def move_subtitle(
        self,
        subtitle_file: Path,
        target_dir: Path,
        new_name: Optional[str] = None,
        dry_run: bool = False
    ) -> Dict[str, Any]:
        """
        Move subtitle file to target directory
        
        Args:
            subtitle_file: Path to subtitle file
            target_dir: Target directory
            new_name: Optional new name (without extension)
            dry_run: If True, don't actually move
            
        Returns:
            Operation result
        """
        result = {
            'success': False,
            'original_path': str(subtitle_file),
            'new_path': None,
            'error': None,
            'dry_run': dry_run
        }
        
        try:
            if not subtitle_file.exists():
                result['error'] = f"Subtitle file not found: {subtitle_file}"
                return result
            
            # Validate target directory
            is_valid, error = Validators.validate_directory_path(str(target_dir))
            if not is_valid:
                result['error'] = error
                return result
            
            # Create target directory
            target_dir.mkdir(parents=True, exist_ok=True)
            
            # Determine new name
            if new_name:
                new_path = target_dir / f"{new_name}{subtitle_file.suffix}"
            else:
                new_path = target_dir / subtitle_file.name
            
            # Check if target exists
            if new_path.exists() and new_path != subtitle_file:
                result['error'] = f"Target file already exists: {new_path}"
                return result
            
            if not dry_run:
                shutil.move(str(subtitle_file), str(new_path))
                result['new_path'] = str(new_path)
                result['success'] = True
                self.logger.info(f"Moved subtitle: {subtitle_file} -> {new_path}")
            else:
                result['new_path'] = str(new_path)
                result['success'] = True
                self.logger.info(f"[DRY RUN] Would move subtitle: {subtitle_file} -> {new_path}")
            
        except Exception as e:
            result['error'] = str(e)
            self.logger.error(f"Error moving subtitle {subtitle_file}: {e}")
        
        return result
    
    def get_subtitle_info(self, subtitle_file: Path, embedded_subtitle_languages: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Get information about a subtitle file
        
        Args:
            subtitle_file: Path to subtitle file
            embedded_subtitle_languages: Optional list of languages from embedded subtitles in the media file
            
        Returns:
            Dictionary with subtitle information
        """
        info = {
            'path': str(subtitle_file),
            'name': subtitle_file.name,
            'extension': subtitle_file.suffix,
            'size': subtitle_file.stat().st_size if subtitle_file.exists() else 0,
            'language': None,
            'format': subtitle_file.suffix[1:].upper() if subtitle_file.suffix else None
        }
        
        # Try to detect language from filename first
        stem = subtitle_file.stem
        if '.' in stem:
            parts = stem.split('.')
            if len(parts) > 1:
                # Check if last part is a language code
                lang_codes = ['en', 'eng', 'fr', 'fre', 'de', 'ger', 'es', 'spa', 'ja', 'jpn', 'zh', 'chi', 'it', 'ita', 'pt', 'por', 'ru', 'rus', 'ko', 'kor']
                if parts[-1].lower() in lang_codes:
                    info['language'] = parts[-1].lower()
        
        # If no language detected from filename, try MediaInfo
        if not info['language'] and subtitle_file.exists():
            try:
                mediainfo_data = self.mediainfo.extract(subtitle_file)
                # Check for subtitle tracks in MediaInfo
                if mediainfo_data.get('subtitles'):
                    for sub_track in mediainfo_data['subtitles']:
                        lang = sub_track.get('language')
                        if lang:
                            # Normalize language code
                            lang_lower = lang.lower()
                            # Map common language formats to our codes
                            lang_map = {
                                'english': 'en', 'eng': 'en',
                                'french': 'fr', 'fra': 'fr',
                                'german': 'de', 'ger': 'de', 'deu': 'de',
                                'spanish': 'es', 'spa': 'es',
                                'japanese': 'ja', 'jpn': 'ja',
                                'chinese': 'zh', 'chi': 'zh',
                                'italian': 'it', 'ita': 'it',
                                'portuguese': 'pt', 'por': 'pt',
                                'russian': 'ru', 'rus': 'ru',
                                'korean': 'ko', 'kor': 'ko'
                            }
                            # Try direct match first
                            if lang_lower in lang_map:
                                info['language'] = lang_map[lang_lower]
                            else:
                                # Try partial match
                                for key, value in lang_map.items():
                                    if key in lang_lower or lang_lower in key:
                                        info['language'] = value
                                        break
                                # If no match, use the original language code (first 2-3 chars)
                                if not info['language']:
                                    info['language'] = lang_lower[:3] if len(lang_lower) >= 3 else lang_lower
                            break
            except Exception as e:
                # MediaInfo might fail for text-based subtitle files, that's okay
                self.logger.debug(f"Could not extract language from MediaInfo for {subtitle_file}: {e}")
        
        # If still no language detected, try to match with embedded subtitle languages from media file
        if not info['language'] and embedded_subtitle_languages:
            self.logger.debug(f"Trying to match with embedded subtitle languages: {embedded_subtitle_languages} for {subtitle_file}")
            # Normalize embedded languages and try to match
            lang_map = {
                'english': 'en', 'eng': 'en', 'en': 'en',
                'french': 'fr', 'fra': 'fr', 'fr': 'fr', 'fre': 'fr',
                'german': 'de', 'ger': 'de', 'deu': 'de', 'de': 'de',
                'spanish': 'es', 'spa': 'es', 'es': 'es',
                'japanese': 'ja', 'jpn': 'ja', 'ja': 'ja',
                'chinese': 'zh', 'chi': 'zh', 'zh': 'zh',
                'italian': 'it', 'ita': 'it', 'it': 'it',
                'portuguese': 'pt', 'por': 'pt', 'pt': 'pt',
                'russian': 'ru', 'rus': 'ru', 'ru': 'ru',
                'korean': 'ko', 'kor': 'ko', 'ko': 'ko'
            }
            
            # If there's only one embedded subtitle language, use it
            if len(embedded_subtitle_languages) == 1:
                lang = embedded_subtitle_languages[0].lower() if embedded_subtitle_languages[0] else None
                if lang:
                    if lang in lang_map:
                        info['language'] = lang_map[lang]
                        self.logger.debug(f"Matched language '{lang}' to '{info['language']}' from embedded subtitles")
                    else:
                        # Try partial match
                        for key, value in lang_map.items():
                            if key in lang or lang in key:
                                info['language'] = value
                                self.logger.debug(f"Matched language '{lang}' to '{value}' via partial match")
                                break
                        # If still no match, use first 2-3 chars
                        if not info['language']:
                            info['language'] = lang[:3] if len(lang) >= 3 else lang
                            self.logger.debug(f"Using language code '{info['language']}' from embedded subtitles")
            # If multiple embedded languages, try to match based on filename similarity
            # (This is a heuristic - we'll use the first one for now)
            elif len(embedded_subtitle_languages) > 1:
                # Use the first embedded subtitle language as a fallback
                lang = embedded_subtitle_languages[0].lower() if embedded_subtitle_languages[0] else None
                if lang:
                    if lang in lang_map:
                        info['language'] = lang_map[lang]
                        self.logger.debug(f"Matched language '{lang}' to '{info['language']}' from first embedded subtitle (multiple found)")
                    else:
                        for key, value in lang_map.items():
                            if key in lang or lang in key:
                                info['language'] = value
                                self.logger.debug(f"Matched language '{lang}' to '{value}' via partial match (multiple found)")
                                break
                        if not info['language']:
                            info['language'] = lang[:3] if len(lang) >= 3 else lang
                            self.logger.debug(f"Using language code '{info['language']}' from first embedded subtitle (multiple found)")
        
        # Log final result
        if not info['language']:
            self.logger.debug(f"Could not detect language for {subtitle_file.name} (size: {info['size']} bytes, embedded languages: {embedded_subtitle_languages})")
        
        return info

