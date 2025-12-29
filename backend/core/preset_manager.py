"""
Preset Manager - Manages naming presets including the "Rename…arrr" preset
"""

from typing import Dict, Optional, Any, List
from pathlib import Path
from utils.database import Database
from utils.logger import logger


class PresetManager:
    """Manages naming presets"""
    
    def __init__(self):
        self.db = Database()
        self._initialize_default_presets()
    
    def _initialize_default_presets(self):
        """Initialize default presets if they don't exist"""
        # Check if "Rename…arrr" preset exists
        existing = self.db.get_preset("Rename…arrr")
        if not existing:
            self._create_renamearrr_preset()
        
        # Create other default presets (Emby, Plex, Kodi)
        for preset_name in ["Emby", "Plex", "Kodi"]:
            existing = self.db.get_preset(preset_name)
            if not existing:
                self._create_media_server_preset(preset_name)
    
    def _create_renamearrr_preset(self):
        """Create the 'Rename…arrr' preset with specific folder and file patterns"""
        
        # Movie preset - Client format: ../{movie}/{ny} [{vf}] [{audio processing}]
        # Full format: {title} ({year}) [TMDB-{tmdb}] - {edition} / {title} ({year}) [{vf}] {audioLanguageList} {audioChannelList} {audioCodecList} - {edition}
        movie_format = "{title} ({year}) [TMDB-{tmdb}] - {edition} / {title} ({year}) [{vf}] {audioLanguageList} {audioChannelList} {audioCodecList} - {edition}"
        movie_folder = "../{movie}/{ny} [{vf}] [{audio_tracks}]"
        
        # Series preset - Client format with Staffel
        # Series: ${showTitle} (${showYear}) [TMDB-${tmdb}] - ${edition} / Staffel ${seasonNr} / ${showTitle} (${year}) - S${seasonNr2}E${episodeNr2} - ${title} [${videoFormat} ${audioLanguageList} ${audioChannelList} ${audioCodecList} - ${edition}]
        series_format = "{showTitle} ({showYear}) [TMDB-{tmdb}] - {edition} / Staffel {seasonNr:02d} / {showTitle} ({year}) - S{seasonNr2:02d}E{episodeNr2:02d} - {title} [{videoFormat} {audioLanguageList} {audioChannelList} {audioCodecList} - {edition}]"
        series_folder = "Series\\HD\\{vf}\\{title} ({year}) [{imdb_id} or {tvdb_id}, {rating}] – {status}\\Staffel {season:02d}\\"
        series_season_folder = "Staffel {season:02d}"  # Use "Staffel" for German
        
        # Episode format - Client format: {n} ({y}) - {'S'+s.pad(2)}E{e.pad(2)} - {t} [{vf}] [{audio processing}]{lang_ext}{forced_ext}{thumb_ext}
        episode_format = "{n} ({y}) - {'S'+s.pad(2)}E{e.pad(2)} - {t} [{vf}] [{audio_tracks}]{lang_ext}{forced_ext}{thumb_ext}"
        
        # Anime preset
        anime_format = "{title} ({year}) / ({official_title}) - S{season:02d}E{episode:02d} or E{episode:03d} - {episode_title} [{vf}] [{audio_tracks}]"
        anime_folder = "Animes\\HD\\{vf}\\{title} ({year}) [{imdb_id} or {tvdb_id} or {anidb_id}, {rating}] – {status}\\{season_name}\\"
        
        # Settings for the preset
        settings = {
            "folder_structure": {
                "movies": movie_folder,
                "series": series_folder,
                "anime": anime_folder
            },
            "file_format": {
                "movies": "{title} ({year}) [TMDB-{tmdb}] - {edition} / {title} ({year}) [{vf}] {audioLanguageList} {audioChannelList} {audioCodecList} - {edition}",
                "series": "{showTitle} ({showYear}) [TMDB-{tmdb}] - {edition} / Staffel {seasonNr:02d} / {showTitle} ({year}) - S{seasonNr2:02d}E{episodeNr2:02d} - {title} [{videoFormat} {audioLanguageList} {audioChannelList} {audioCodecList} - {edition}]",
                "episodes": "{n} ({y}) - {'S'+s.pad(2)}E{e.pad(2)} - {t} [{vf}] [{audio_tracks}]{lang_ext}{forced_ext}{thumb_ext}",
                "anime": "{title} ({year}) / ({official_title}) - S{season:02d}E{episode:02d} or E{episode:03d} - {episode_title} [{vf}] [{audio_tracks}]"
            },
            "subtitle_format": "{base_name}.{lang_code}.sub",
            "subtitle_forced_format": "{base_name}.{lang_code}.forced.sub",
            "language_preferences": {
                "series_title": "en",  # Default to English, can be changed
                "episode_title": "en",
                "anime_title": "en",
                "anime_official_title": "ja"  # Official title in Japanese
            },
            "season_naming": {
                "use_staffel": True,  # Use "Staffel" instead of "Season" for German
                "use_season": False
            },
            "include_mediainfo": True,
            "include_ids": True,
            "include_rating": True
        }
        
        # Save movie preset
        self.db.save_preset(
            name="Rename…arrr - Movies",
            media_type="movie",
            format_string=movie_format,
            settings=settings
        )
        
        # Save series preset
        self.db.save_preset(
            name="Rename…arrr - Series",
            media_type="series",
            format_string=series_format,
            settings=settings
        )
        
        # Save anime preset
        self.db.save_preset(
            name="Rename…arrr - Anime",
            media_type="anime",
            format_string=anime_format,
            settings=settings
        )
        
        # Save main preset (references others)
        self.db.save_preset(
            name="Rename…arrr",
            media_type=None,  # Multi-type preset
            format_string="",  # Uses sub-presets
            settings=settings
        )
        
        logger.info("Created 'Rename…arrr' preset")
    
    def _create_media_server_preset(self, server_name: str):
        """Create presets for media servers (Emby, Plex, Kodi)"""
        
        if server_name == "Emby":
            movie_format = "{title} ({year})"
            series_format = "{title} - S{season:02d}E{episode:02d} - {episode_title}"
        elif server_name == "Plex":
            movie_format = "{title} ({year})"
            series_format = "{title} - s{season:02d}e{episode:02d}"
        else:  # Kodi
            movie_format = "{title} ({year})"
            series_format = "{title} - {season}x{episode:02d} - {episode_title}"
        
        settings = {
            "folder_structure": {
                "movies": "Movies\\{title} ({year})",
                "series": "TV Shows\\{title}\\Season {season:02d}"
            },
            "file_format": {
                "movies": movie_format,
                "series": series_format
            }
        }
        
        self.db.save_preset(
            name=server_name,
            media_type=None,
            format_string=movie_format,  # Default format
            settings=settings
        )
    
    def get_preset(self, name: str) -> Optional[Dict[str, Any]]:
        """Get a preset by name"""
        return self.db.get_preset(name)
    
    def get_presets(self, media_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get all presets, optionally filtered by media type"""
        return self.db.get_presets(media_type)
    
    def save_preset(
        self,
        name: str,
        media_type: str,
        format_string: str,
        settings: Optional[Dict[str, Any]] = None
    ) -> int:
        """Save a custom preset"""
        return self.db.save_preset(name, media_type, format_string, settings)
    
    def delete_preset(self, name: str):
        """Delete a preset"""
        self.db.delete_preset(name)
    
    def format_with_preset(
        self,
        preset_name: str,
        file_info: Dict[str, Any],
        media_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Format file using a preset
        
        Returns:
            Dictionary with 'filename' and 'folder_path' keys
        """
        preset = self.get_preset(preset_name)
        if not preset:
            raise ValueError(f"Preset '{preset_name}' not found")
        
        # If it's the main "Rename…arrr" preset, use sub-presets
        if preset_name == "Rename…arrr":
            media_type = media_type or file_info.get('media_type', 'movie')
            if media_type == 'movie':
                sub_preset_name = "Rename…arrr - Movies"
            elif media_type == 'series':
                sub_preset_name = "Rename…arrr - Series"
            elif media_type == 'anime':
                sub_preset_name = "Rename…arrr - Anime"
            else:
                sub_preset_name = "Rename…arrr - Movies"
            
            preset = self.get_preset(sub_preset_name)
            if not preset:
                raise ValueError(f"Sub-preset '{sub_preset_name}' not found")
        
        settings = preset.get('settings_json')
        if isinstance(settings, str):
            import json
            settings = json.loads(settings)
        
        file_format = settings.get('file_format', {}).get(media_type or 'movie', preset.get('format_string', ''))
        folder_format = settings.get('folder_structure', {}).get(media_type or 'movie', '')
        
        return {
            'filename_format': file_format,
            'folder_format': folder_format,
            'settings': settings
        }

