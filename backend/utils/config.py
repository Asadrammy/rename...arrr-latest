"""
Configuration management for Rename...arrr
"""

import json
import os
from pathlib import Path
from typing import Dict, Any


class Config:
    """Manages application configuration"""
    
    def __init__(self):
        self.config_dir = Path.home() / ".renamearrr"
        self.config_file = self.config_dir / "config.json"
        self.config_dir.mkdir(exist_ok=True)
        
        self.default_config = {
            "language": "en",
            "naming_syntax": "standard",
            "default_library_path": "",
            "auto_move_files": False,
            "create_nfo": True,
            "download_images": True,
            "post_processing": {
                "fetch_artwork": True,
                "fetch_cover_images": True,
                "export_nfo_files": True,
                "export_url_files": False,
                "export_xattr_folders": False,
                "import_companion_files": False,
                "transcode_subtitle_files": True,
                "fetch_subtitle_files": True,
                "set_creation_date": False,
                "update_time_stamp": False,
                "reveal_files": False
            },
            "match_preferences": {
                "language": "English",
                "match_mode": "opportunistic",
                "episode_order": "airdate"
            },
            "search_preferences": {
                "search_engine": "Germany",
                "preferred_languages": ["English"],
                "ratings": ["Germany", "United States", "Japan"]
            },
            "cover_art_options": {
                "use_episode_cover_art": True,
                "save_cover_image": True,
                "use_generic_names": False,
                "covers_in_all_languages": False
            },
            "general_preferences": {
                "check_updates_every": 7,
                "disable_automatic_archiving": False,
                "check_all_before_write": False,
                "include_comment_in_check_all": False,
                "set_creation_date": False,
                "separator_for_actors": ",",
                "min_width_720p": 1280,
                "min_width_1080p": 1920
            },
            "data_preferences": {
                "auto_search_tag_data": True,
                "keep_movielibrary_synced": False,
                "use_aired_episode_over_dvd": True,
                "get_data_from_tvmaze": True,
                "get_data_from_themoviedb": True,
                "get_data_from_itunes": False,
                "but_dont_match_tv_show": False,
                "get_data_from_thetvdb": True,
                "use_exact_match": True,
                "send_data_to_itunes_after_writing": False,
                "date_format_string": "yyyy-MM-dd",
                "filter_search_on_year": True,
                "include_character_name_in_actors": False,
                "use_kodi_xbmc_filename": False,
                "directory_mymovies_xml": "",
                "directory_log": "",
                "search_order": ["TVDB", "TMDB", "MetaX", "iTunes", "TVMaze"]
            },
            "renaming_preferences": {
                "file_renaming_movies": True,
                "file_renaming_tv": True,
                "title_renaming_movies": False,
                "title_renaming_tv": False,
                "episode_title_renaming_tv": False,
                "file_renaming_movies_template": "{title} ({year})",
                "file_renaming_tv_template": "{title} - S{season:02d}E{episode:02d}",
                "title_renaming_movies_template": "",
                "title_renaming_tv_template": "",
                "episode_title_renaming_template": "",
                "replace_invalid_chars": True,
                "replace_invalid_chars_with": "_",
                "camel_case_file_name": False,
                "filename_string_substitution": []
            },
            "file_preferences": {
                "place_movie_files_in": "",
                "place_tv_files_in": "",
                "write_nfo_file": True,
                "write_wdtv_xml_file": False,
                "write_plex_hint_file": False,
                "write_kodi_data": True,
                "write_vsmeta_file": False
            },
            "ui_preferences": {
                "menu_buttons": {
                    "open_file": True,
                    "copy": True,
                    "archive": True,
                    "presets": True,
                    "frame_grabber": True,
                    "imdb": True,
                    "check_all": True,
                    "write": True,
                    "autotag": True,
                    "watch": True
                },
                "menu_item_size": 68
            },
            "auto_tag_preferences": {
                "only_use_first_source": False,
                "dont_write_if_multiple_primary_search_results": False,
                "write_after_autotag": False,
                "clear_queue_after_writing": False,
                "exit_after_autotag": False
            },
            "parsing_preferences": {
                "tv_regular_expressions": ['[Ss](\\d\\d?)[Ee](\\d\\d?)'],
                "movie_regular_expressions": ['\\(\\d{4}\\)'],
                "tv_strings_to_remove": ['1080p', '720p', 'Blu-ray'],
                "movie_strings_to_remove": ['1080p', '720p', 'Blu-ray'],
                "strip_parentheses_info": False,
                "strip_leading_articles": False,
                "use_episode_name_over_number": False
            },
            "linkage_preferences": {
                "link_short_long_description": False,
                "force_season_to_disc": False,
                "force_long_to_short_description": False,
                "force_artists_to_actors": False,
                "dont_write_artists": False,
                "force_episode_to_track": False,
                "force_episode_name_to_subtitle": False,
                "force_short_description_to_comment": False,
                "force_long_description_to_comment": False,
                "force_short_description_to_subtitle": False,
                "force_long_description_to_subtitle": False,
                "force_short_to_tv_series_description": False,
                "force_tv_episode_to_sort_title": False,
                "force_title_to_sort_title": False,
                "force_tv_episode_to_title": False,
                "force_showname_to_artist": False
            },
            "image_types": ["poster", "cover", "banner", "fanart"],
            "default_movie_format": "{title} ({year})",
            "default_series_format": "{title} - S{season:02d}E{episode:02d}",
            "default_anime_format": "{title} - S{season:02d}E{episode:02d}",
            "preferred_sources": {
                "anime": ["anidb", "thetvdb", "kitsu"],
                "series": ["thetvdb", "tvmaze", "tmdb"],
                "movies": ["tmdb", "imdb", "omdb"],
                "music": ["musicbrainz", "discogs", "acoustid"],
                "ebooks": ["openlibrary", "goodreads"],
                "audiobooks": ["audible", "openlibrary"]
            },
            "language_preferences": {
                "series_title": "en",
                "episode_title": "en",
                "anime_title": "en",
                "anime_official_title": "ja",
                "movie_title": "en"
            },
            "backup_original_files": True,
            "backup_directory": "",
            "move_paths": {
                "movies": "",
                "series": "",
                "anime": ""
            },
            "organization_templates": {
                "movie": "{media_type}/{title} ({year})",
                "series": "{media_type}/{title}/Season {season:02d}",
                "anime": "{media_type}/{title}/Season {season:02d}"
            },
            "tmdb_api_key": "",
            "thetvdb_api_key": "",
            "window_geometry": {
                "width": 1200,
                "height": 800,
                "x": 100,
                "y": 100
            },
            "theme": "default",
            "autostart": False,
            "minimize_to_tray": False
        }
        
        self.config = self._load_config()
    
    def _load_config(self) -> Dict[str, Any]:
        """Load configuration from file or create default"""
        if self.config_file.exists():
            try:
                with open(self.config_file, 'r', encoding='utf-8') as f:
                    config = json.load(f)
                    # Merge with defaults to ensure all keys exist
                    merged = self.default_config.copy()
                    merged.update(config)
                    return merged
            except Exception as e:
                print(f"Error loading config: {e}")
                return self.default_config.copy()
        else:
            self._save_config(self.default_config)
            return self.default_config.copy()
    
    def _save_config(self, config: Dict[str, Any]):
        """Save configuration to file"""
        try:
            with open(self.config_file, 'w', encoding='utf-8') as f:
                json.dump(config, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"Error saving config: {e}")
    
    def get(self, key: str, default: Any = None) -> Any:
        """Get configuration value"""
        keys = key.split('.')
        value = self.config
        for k in keys:
            if isinstance(value, dict) and k in value:
                value = value[k]
            else:
                return default
        return value
    
    def set(self, key: str, value: Any):
        """Set configuration value"""
        keys = key.split('.')
        config = self.config
        for k in keys[:-1]:
            if k not in config:
                config[k] = {}
            config = config[k]
        config[keys[-1]] = value
        self._save_config(self.config)
    
    def save(self):
        """Save current configuration"""
        self._save_config(self.config)

