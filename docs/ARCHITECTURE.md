# Rename...arrr - System Architecture

## Overview
Rename...arrr is a comprehensive media file renaming and organization tool that combines functionality from Filebot, MetaX Tagger, TinyMediaManager, and Ember-MM. It supports movies, TV series, anime, music, audiobooks, and eBooks.

## Architecture Layers

### 1. Presentation Layer (GUI)
```
gui/
├── main_window.py          # Main application window
├── widgets/
│   ├── file_panel.py       # Original/New names panels
│   ├── media_manager.py    # Media library manager view
│   ├── episodes_view.py    # Episodes browser
│   ├── subtitles_view.py   # Subtitles manager
│   ├── filter_view.py      # Filter/search interface
│   └── settings_dialog.py  # Settings/preferences dialog
├── dialogs/
│   ├── search_dialog.py    # Search & scrape dialog
│   ├── artwork_dialog.py   # Artwork selection dialog
│   ├── edit_media_dialog.py # Edit media details dialog
│   └── preset_dialog.py    # Preset management
└── themes/
    └── theme_manager.py    # Theme system (like CrystalDiskInfo)
```

### 2. Core Business Logic Layer
```
core/
├── file_parser.py          # Parse filenames (movies, series, anime)
├── file_identifier.py     # Identify media type and extract info
├── renamer.py             # Core renaming logic
├── naming_engine.py       # Filebot/TMM naming syntax engine
├── history_manager.py     # Undo/redo history tracking
├── file_mover.py          # Move files to organized structure
└── hash_manager.py        # File hash comparison
```

### 3. Metadata Layer
```
metadata/
├── base_fetcher.py        # Base class for all fetchers
├── scrapers/
│   ├── anidb_scraper.py   # AniDB direct scraping
│   ├── thetvdb_scraper.py # TheTVDB scraping
│   ├── tmdb_scraper.py    # TheMovieDB scraping
│   ├── imdb_scraper.py    # IMDb scraping
│   └── ...                # Other scrapers
├── apis/
│   ├── anidb_api.py       # AniDB API (if free)
│   ├── thetvdb_api.py     # TheTVDB API
│   ├── tmdb_api.py        # TMDB API
│   └── ...                # Other APIs
└── fetcher_manager.py     # Manages all fetchers, prioritizes scraping
```

### 4. Media Processing Layer
```
media/
├── mediainfo_extractor.py # MediaInfo integration
├── audio_analyzer.py      # Audio fingerprinting (AcoustID)
└── video_analyzer.py      # Video metadata extraction
```

### 5. NFO Generation Layer
```
nfo/
├── base_generator.py      # Base NFO generator
├── plex_generator.py     # Plex NFO format
├── emby_generator.py     # Emby NFO format
└── kodi_generator.py     # Kodi NFO format
```

### 6. Image Management Layer
```
images/
├── downloader.py         # Download images from various sources
├── processor.py          # Resize, optimize images
└── organizer.py         # Organize images by type (poster, fanart, etc.)
```

### 7. Utilities Layer
```
utils/
├── config.py            # Configuration management
├── license.py           # License system (50/month free)
├── logger.py            # Logging system
├── database.py          # SQLite for history/metadata cache
└── validators.py        # Input validation
```

### 8. CLI Layer
```
cli/
├── main.py              # CLI entry point
├── commands/
│   ├── rename.py        # Rename command
│   ├── match.py         # Match command
│   ├── fetch.py         # Fetch metadata command
│   └── batch.py         # Batch operations
└── formatters.py       # Output formatting
```

## Data Flow

### Renaming Workflow
1. User loads files → `file_parser.py` parses filenames
2. User clicks "Match" → `file_identifier.py` identifies media
3. `fetcher_manager.py` fetches metadata (prioritizes scraping)
4. `naming_engine.py` generates new names using Filebot/TMM syntax
5. User reviews → clicks "Rename"
6. `renamer.py` performs rename
7. `history_manager.py` records operation
8. `file_mover.py` moves files if configured
9. `nfo_generator.py` creates NFO files
10. `image_downloader.py` downloads artwork
11. `license_manager.py` records usage

### Media Manager Workflow
1. User navigates to library path
2. `file_identifier.py` scans directory
3. `database.py` caches metadata
4. GUI displays media list with status indicators
5. User selects media → shows details
6. User can edit, fetch missing data, download images

## Key Design Decisions

### 1. Scraping vs API Priority
- **Primary**: Direct website scraping (more reliable, no API limits)
- **Fallback**: Free APIs when scraping fails or unavailable
- **Implementation**: `fetcher_manager.py` tries scrapers first, then APIs

### 2. Naming Syntax Engine
- Support Filebot format expressions
- Support TinyMediaManager format strings
- Custom format builder with preview
- Preset system for common formats

### 3. History & Undo System
- SQLite database stores all rename operations
- Stores original path, new path, timestamp, metadata
- Can reverse any operation
- Export history for backup

### 4. License System
- Simple offline license file (`license.arrr`)
- Usage tracking in JSON file
- 50 renames/month free limit
- Unlimited with valid license file

### 5. Media Library Management
- Scan and index existing library
- Show status indicators (NFO, images, metadata)
- Batch operations (fetch missing data, download images)
- Edit metadata inline

### 6. Theme System
- CSS-based themes (like CrystalDiskInfo)
- Support for custom character themes
- Dark/light mode
- Customizable colors

## Technology Stack

- **GUI Framework**: PyQt6 (modern, cross-platform)
- **Web Scraping**: BeautifulSoup4, requests
- **Media Analysis**: pymediainfo
- **Audio Fingerprinting**: pyacoustid (for music)
- **Database**: SQLite3 (lightweight, embedded)
- **Image Processing**: Pillow
- **CLI**: argparse, click (for advanced CLI)
- **Packaging**: PyInstaller (Windows .exe), Docker

## Database Schema

```sql
-- Rename history
CREATE TABLE rename_history (
    id INTEGER PRIMARY KEY,
    original_path TEXT,
    new_path TEXT,
    media_type TEXT,
    timestamp DATETIME,
    metadata_json TEXT
);

-- Media cache
CREATE TABLE media_cache (
    id INTEGER PRIMARY KEY,
    file_path TEXT UNIQUE,
    media_type TEXT,
    title TEXT,
    year INTEGER,
    metadata_json TEXT,
    hash TEXT,
    last_updated DATETIME
);

-- Presets
CREATE TABLE presets (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE,
    media_type TEXT,
    format_string TEXT,
    settings_json TEXT
);
```

## Configuration Structure

```json
{
  "language": "en",
  "naming_syntax": "filebot",
  "default_library_path": "",
  "auto_move_files": false,
  "move_paths": {
    "movies": "Q:\\Movies\\HD\\1080\\{title} ({year})",
    "series": "Q:\\Series\\HD\\1080\\{title} ({year})\\{season}",
    "anime": "Q:\\Animes\\HD\\1080\\{title} ({year})\\{season}"
  },
  "create_nfo": true,
  "download_images": true,
  "image_types": ["poster", "cover", "banner", "fanart"],
  "preferred_sources": {
    "anime": ["anidb", "thetvdb", "kitsu"],
    "series": ["thetvdb", "tvmaze", "tmdb"],
    "movies": ["tmdb", "imdb", "omdb"]
  },
  "mediainfo": {
    "include_audio": true,
    "include_video": true,
    "include_subtitles": true
  }
}
```

## Security Considerations

- No personal information in code
- License file validation (cryptographic signature)
- Safe file operations (validate paths, prevent overwrites)
- Rate limiting for web requests
- User data privacy (local storage only)

## Extensibility Points

1. **Custom Scrapers**: Implement `base_fetcher.py`
2. **Custom Naming Formats**: Extend `naming_engine.py`
3. **Custom Themes**: Add CSS files to `themes/`
4. **Custom Presets**: JSON-based preset system
5. **Plugins**: Plugin architecture for future expansion

