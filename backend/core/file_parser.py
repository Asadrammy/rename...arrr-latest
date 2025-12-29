"""
File parser for extracting information from filenames
Supports movies, TV series, and anime
"""

import re
from pathlib import Path
from typing import Dict, Optional, Tuple
from dataclasses import dataclass

from utils.logger import logger


@dataclass
class ParsedFileInfo:
    """Parsed file information"""
    title: Optional[str] = None
    year: Optional[int] = None
    season: Optional[int] = None
    episode: Optional[int] = None
    episode_title: Optional[str] = None
    quality: Optional[str] = None
    codec: Optional[str] = None
    audio_codec: Optional[str] = None
    audio_channels: Optional[str] = None
    source: Optional[str] = None
    group: Optional[str] = None
    crc32: Optional[str] = None
    media_type: Optional[str] = None  # 'movie', 'series', 'anime'
    original_filename: Optional[str] = None


class FileParser:
    """Parser for media filenames"""
    
    # Common patterns for TV series
    TV_PATTERNS = [
        # S01E01, S1E1, s01e01
        re.compile(r'[Ss](\d+)[Ee](\d+)', re.IGNORECASE),
        # 01x01, 1x1
        re.compile(r'(\d+)x(\d+)', re.IGNORECASE),
    ]
    
    # Year pattern
    YEAR_PATTERN = re.compile(r'\((\d{4})\)|\[(\d{4})\]|(\d{4})')
    
    # Quality patterns
    QUALITY_PATTERNS = [
        re.compile(r'(\d{3,4}[pi])', re.IGNORECASE),  # 720p, 1080p, 4K
        re.compile(r'(HD|SD|UHD|4K)', re.IGNORECASE),
    ]
    
    # Codec patterns
    CODEC_PATTERNS = [
        # Common modern codecs, including dotted variants like H.264
        re.compile(r'(H\.?264|H\.?265|x264|x265|h264|h265|hevc|avc)', re.IGNORECASE),
        re.compile(r'(divx|xvid|mpeg)', re.IGNORECASE),
    ]
    
    # Audio patterns
    AUDIO_PATTERNS = [
        re.compile(r'(AC3|DTS|AAC|MP3|FLAC|TrueHD)', re.IGNORECASE),
        re.compile(r'(\d+\.\d+ch|\d+ch)', re.IGNORECASE),  # 5.1ch, 2ch
    ]
    
    # Source patterns
    SOURCE_PATTERNS = [
        re.compile(r'(BluRay|Blu-Ray|BDRip|DVDRip|HDTV|WEB-DL|WEBRip)', re.IGNORECASE),
    ]
    
    # Strings to remove
    REMOVE_STRINGS = [
        '1080p', '720p', '480p', '2160p', '4K',
        'BluRay', 'Blu-Ray', 'BDRip', 'DVDRip', 'HDTV',
        'WEB-DL', 'WEBRip', 'x264', 'x265', 'h264', 'h265',
        'AC3', 'DTS', 'AAC', 'MP3'
    ]
    
    def parse(self, filepath) -> ParsedFileInfo:
        """
        Parse a filename and extract information
        
        Args:
            filepath: Path or filename of the file
            
        Returns:
            ParsedFileInfo with extracted data
        """
        # Accept both Path objects and raw filename strings for convenience
        if not isinstance(filepath, Path):
            filepath = Path(str(filepath))

        filename = filepath.stem  # Without extension
        original_filename = filepath.name
        
        info = ParsedFileInfo(original_filename=original_filename)
        
        # Try to identify as TV series first
        season, episode = self._extract_season_episode(filename)
        if season and episode:
            info.media_type = 'series'
            info.season = season
            info.episode = episode
            info.title = self._extract_title(filename, is_series=True)
        else:
            # Likely a movie
            info.media_type = 'movie'
            info.title = self._extract_title(filename, is_series=False)
        
        # Extract year
        info.year = self._extract_year(filename)
        
        # Extract quality
        info.quality = self._extract_quality(filename)
        
        # Extract codec
        info.codec = self._extract_codec(filename)
        
        # Extract audio info
        audio_codec, audio_channels = self._extract_audio(filename)
        info.audio_codec = audio_codec
        info.audio_channels = audio_channels
        
        # Extract source
        info.source = self._extract_source(filename)
        
        # Extract group
        info.group = self._extract_group(filename)
        
        # Extract CRC32
        info.crc32 = self._extract_crc32(filename)
        
        logger.debug(f"Parsed file: {filename} -> {info}")
        return info
    
    def _extract_season_episode(self, filename: str) -> Tuple[Optional[int], Optional[int]]:
        """Extract season and episode numbers"""
        for pattern in self.TV_PATTERNS:
            match = pattern.search(filename)
            if match:
                groups = match.groups()
                if len(groups) >= 2:
                    try:
                        season = int(groups[0])
                        episode = int(groups[1])
                        return season, episode
                    except ValueError:
                        continue

        # Anime-style pattern: "Title - 01 [1080p]" → treat as season 1, episode N
        anime_match = re.search(r'-\s*(\d{1,3})\s*(?:\[|$)', filename)
        if anime_match:
            try:
                episode = int(anime_match.group(1))
                return 1, episode
            except ValueError:
                pass

        return None, None
    
    def _extract_year(self, filename: str) -> Optional[int]:
        """Extract year from filename"""
        match = self.YEAR_PATTERN.search(filename)
        if match:
            for group in match.groups():
                if group:
                    try:
                        year = int(group)
                        # Reasonable year range
                        if 1900 <= year <= 2100:
                            return year
                    except ValueError:
                        continue
        return None
    
    def _extract_title(self, filename: str, is_series: bool = False) -> Optional[str]:
        """Extract human-friendly title from filename."""
        title = filename

        # For series, keep everything before the season/episode marker
        if is_series:
            for pattern in self.TV_PATTERNS:
                match = pattern.search(title)
                if match:
                    title = title[: match.start()]
                    break

        # Cut off anything after the first bracket or parenthesis
        cut_pos = len(title)
        for sep in ["[", "("]:
            idx = title.find(sep)
            if idx != -1 and idx < cut_pos:
                cut_pos = idx
        title = title[:cut_pos]

        # Remove trailing episode numbers such as " - 01"
        title = re.sub(r"\s*-\s*\d+\s*$", "", title)

        # Clean up common separators and whitespace
        title = re.sub(r"[\[\](){}]", "", title)  # Remove bracket characters
        title = re.sub(r"[-_.]+", " ", title)  # Replace separators with space
        title = re.sub(r"\s+", " ", title)  # Collapse multiple spaces
        title = title.strip()

        return title if title else None
    
    def _extract_quality(self, filename: str) -> Optional[str]:
        """Extract video quality"""
        for pattern in self.QUALITY_PATTERNS:
            match = pattern.search(filename)
            if match:
                # Preserve common style like "1080p"
                return match.group(1).lower()
        return None
    
    def _extract_codec(self, filename: str) -> Optional[str]:
        """Extract video codec"""
        for pattern in self.CODEC_PATTERNS:
            match = pattern.search(filename)
            if match:
                raw = match.group(1).lower()
                # Normalize a few common variants to a friendly canonical form
                if '264' in raw:
                    return 'H.264'
                if '265' in raw or 'hevc' in raw:
                    return 'H.265'
                return raw.upper()
        return None
    
    def _extract_audio(self, filename: str) -> Tuple[Optional[str], Optional[str]]:
        """Extract audio codec and channels"""
        codec = None
        channels = None
        
        # Find audio codec
        for pattern in self.AUDIO_PATTERNS:
            match = pattern.search(filename)
            if match:
                if match.group(1) in ['AC3', 'DTS', 'AAC', 'MP3', 'FLAC', 'TrueHD']:
                    codec = match.group(1).upper()
                elif 'ch' in match.group(1).lower():
                    channels = match.group(1)
        
        return codec, channels
    
    def _extract_source(self, filename: str) -> Optional[str]:
        """Extract source (BluRay, HDTV, etc.)"""
        for pattern in self.SOURCE_PATTERNS:
            match = pattern.search(filename)
            if match:
                return match.group(1)
        return None
    
    def _extract_group(self, filename: str) -> Optional[str]:
        """Extract release group"""
        # Usually at the end, in brackets or after a dash
        match = re.search(r'-([A-Za-z0-9]+)(?:\[|\]|$)', filename)
        if match:
            return match.group(1)
        return None
    
    def _extract_crc32(self, filename: str) -> Optional[str]:
        """Extract CRC32 hash"""
        match = re.search(r'\[([A-F0-9]{8})\]', filename, re.IGNORECASE)
        if match:
            return match.group(1).upper()
        return None

