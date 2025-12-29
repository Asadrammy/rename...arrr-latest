# Features Implemented

This document summarizes the new features implemented to match the client requirements.

## 1. Enhanced MediaInfo Integration ✅

- **Enhanced audio channel and video resolution formatting**
  - Format: `[1080p] [5.1 DTS Deu, 5.1 DTS Eng]`
  - Supports 3-letter language codes (Deu, Eng, Jpn, etc.)
  - Automatically formats audio tracks with channels, codec, and language
  - Integrated into naming patterns via `{mediainfo_string}`, `{vf}`, `{audio_tracks}` variables

**Files Modified:**
- `backend/media/mediainfo_extractor.py` - Enhanced `format_for_naming()` method with language code conversion

## 2. Language Preferences Support ✅

- **Configuration for language preferences**
  - Series title language preference
  - Episode title language preference
  - Anime title language preference
  - Anime official title language preference
  - Movie title language preference

**Files Modified:**
- `backend/utils/config.py` - Added `language_preferences` configuration section

**Note:** Language preference fetching needs to be implemented in metadata scrapers (TMDB, TheTVDB, etc.) to fetch metadata in the preferred language.

## 3. Reverse Rename Enhancement ✅

- **Enhanced undo functionality**
  - Uses internal history (existing functionality)
  - **NEW:** Supports using original file backup
  - Automatic backup creation option
  - Configurable backup directory

**Files Modified:**
- `backend/core/renamer.py` - Added `backup_original` parameter and `_create_backup()` method
- `backend/core/renamer.py` - Enhanced `undo_rename()` to support backup files
- `backend/api/files.py` - Added `backup_original` parameter to rename endpoint
- `backend/utils/config.py` - Added `backup_original_files` and `backup_directory` config

## 4. Preset System - "Rename…arrr" Preset ✅

- **Complete preset management system**
  - Database-backed preset storage
  - "Rename…arrr" preset with specific folder and file patterns:
    - **Movies:** `Movies\HD\{vf}\{title} ({year}) [{imdb_id}, {rating}]`
    - **Series:** `Series\HD\{vf}\{title} ({year}) [{imdb_id} or {tvdb_id}, {rating}] – {status}\{season_name}\`
    - **Animes:** `Animes\HD\{vf}\{title} ({year}) [{imdb_id} or {tvdb_id} or {anidb_id}, {rating}] – {status}\{season_name}\`
  - File formats with MediaInfo integration
  - Subtitle format support
  - Language preferences in preset settings
  - Season naming (Staffel/Season) support
  - Additional presets: Emby, Plex, Kodi

**Files Created:**
- `backend/core/preset_manager.py` - Preset management system
- `backend/api/presets.py` - API endpoints for preset management

**Files Modified:**
- `backend/utils/database.py` - Already had preset support, now used by PresetManager

## 5. Music Identification ✅

- **AcoustID audio fingerprinting**
  - Audio fingerprint generation using chromaprint (fpcalc)
  - Lookup in AcoustID database
  - Integration with MusicBrainz

- **MusicBrainz scraper**
  - API-based metadata fetching
  - Recording search and details
  - Artist, album, year, genres extraction

- **Discogs scraper**
  - API-based metadata fetching
  - Release search and details
  - Artist, album, year, genres/styles extraction

**Files Created:**
- `backend/media/acoustid_fingerprint.py` - AcoustID fingerprinting
- `backend/metadata/scrapers/musicbrainz_scraper.py` - MusicBrainz scraper
- `backend/metadata/scrapers/discogs_scraper.py` - Discogs scraper

**Files Modified:**
- `backend/core/file_identifier.py` - Added music identification using AcoustID
- `backend/api/metadata.py` - Registered music scrapers
- `backend/requirements.txt` - Added note about pyacoustid (optional)

## 6. Ebook Identification ✅

- **OpenLibrary scraper**
  - API-based metadata fetching
  - Book search and details
  - Author, year, genres extraction

- **Goodreads scraper**
  - Web scraping for metadata
  - Book search and details
  - Author, year, genres extraction

**Files Created:**
- `backend/metadata/scrapers/ebook_scraper.py` - OpenLibrary and Goodreads scrapers

**Files Modified:**
- `backend/core/file_identifier.py` - Added ebook extensions and media type detection
- `backend/api/metadata.py` - Registered ebook scrapers

## 7. Subtitle Renaming ✅

- **Subtitle file matching and renaming**
  - Automatic detection of subtitle files matching media files
  - Language code detection and formatting
  - Forced subtitle support
  - Format: `{base_name}.{lang_code}.sub` or `{base_name}.{lang_code}.forced.sub`

**Files Created:**
- `backend/core/subtitle_renamer.py` - Subtitle renaming utility

## Additional Improvements

### Naming Engine Enhancements
- **MediaInfo integration in naming patterns**
  - `{vf}` - Video format (1080p, 720p, etc.)
  - `{audio_tracks}` - Formatted audio tracks string
  - `{mediainfo_string}` - Complete MediaInfo string `[1080p] [5.1 DTS Deu, 5.1 DTS Eng]`

**Files Modified:**
- `backend/core/renamer.py` - Enhanced to include MediaInfo formatting in variables
- `backend/core/advanced_naming_engine.py` - Enhanced to support MediaInfo variables

### API Enhancements
- **Preset API endpoints**
  - `GET /api/presets/` - List all presets
  - `GET /api/presets/{name}` - Get specific preset
  - `POST /api/presets/` - Create/update preset
  - `DELETE /api/presets/{name}` - Delete preset
  - `POST /api/presets/{name}/format` - Format file with preset

**Files Modified:**
- `backend/app.py` - Registered presets router

## Configuration Options Added

```json
{
  "language_preferences": {
    "series_title": "en",
    "episode_title": "en",
    "anime_title": "en",
    "anime_official_title": "ja",
    "movie_title": "en"
  },
  "backup_original_files": true,
  "backup_directory": ""
}
```

## Dependencies

### Required
- All existing dependencies remain the same

### Optional
- `chromaprint` (fpcalc) - For AcoustID audio fingerprinting
  - Windows: Download from https://acoustid.org/chromaprint
  - Linux: `sudo apt-get install chromaprint-tools` or `sudo yum install chromaprint-tools`
  - macOS: `brew install chromaprint`

## Usage Examples

### Using the "Rename…arrr" Preset

```python
from core.preset_manager import PresetManager

preset_manager = PresetManager()
result = preset_manager.format_with_preset(
    "Rename…arrr",
    file_info,
    media_type="movie"
)
# Returns: {'filename_format': '...', 'folder_format': '...', 'settings': {...}}
```

### Music Identification

```python
from media.acoustid_fingerprint import AcoustIDFingerprint

acoustid = AcoustIDFingerprint()
music_info = acoustid.identify_file(Path("song.mp3"))
# Returns: {'title': '...', 'artists': [...], 'musicbrainz_id': '...'}
```

### Reverse Rename with Backup

```python
# When renaming, create backup
result = renamer.rename_file(
    original_path,
    new_name,
    backup_original=True
)

# Undo using backup if history file doesn't exist
result = renamer.undo_rename(history_entry, use_backup=True)
```

## Notes

1. **AcoustID requires chromaprint**: The music fingerprinting feature requires the `fpcalc` command from chromaprint. If not installed, the feature will gracefully degrade.

2. **Language preferences**: The language preference configuration is in place, but metadata scrapers need to be updated to respect these preferences when fetching metadata.

3. **Preset format strings**: The "Rename…arrr" preset uses format strings that require metadata fields like `{imdb_id}`, `{rating}`, `{status}`. These need to be populated from metadata scrapers.

4. **Subtitle renaming**: The subtitle renaming utility is ready to use but needs to be integrated into the main renaming workflow if automatic subtitle renaming is desired.

## Testing Recommendations

1. Test MediaInfo formatting with various video/audio configurations
2. Test preset creation and usage
3. Test music identification with sample audio files (requires chromaprint)
4. Test ebook identification with sample ebook files
5. Test reverse rename with both history and backup methods
6. Test subtitle renaming with various subtitle file formats

