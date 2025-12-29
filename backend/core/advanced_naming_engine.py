"""
Advanced Naming Engine - Supports advanced format expressions
"""

import re
from typing import Dict, Optional, Any, List
from datetime import datetime

from core.naming_engine import NamingEngine
from utils.logger import logger


class AdvancedNamingEngine(NamingEngine):
    """Advanced naming engine with format support"""
    
    def __init__(self):
        super().__init__()
        self.logger = logger
    
    def format(
        self,
        format_string: str,
        variables: Dict[str, Any],
        file_info: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Format string with advanced syntax
        
        Supports:
        - Standard: {n}, {y}, {s00e00}, {vf}, {vc}, {af}, {ac}, etc.
        - Extended: {title}, {year}, {season}, {episode}, etc.
        - Custom functions: {title.upper()}, {year.pad(4)}, etc.
        - Complex audio format blocks: [{...audio processing code...}]
        """
        result = format_string
        
        # Handle complex audio format blocks first (before other processing)
        result = self._process_audio_format_block(result, variables, file_info)
        
        # First, handle standard expressions
        result = self._process_standard_expressions(result, variables, file_info)
        
        # Then handle extended expressions
        result = self._process_extended_expressions(result, variables)
        
        # Handle custom functions
        result = self._process_functions(result, variables)
        
        # Clean up
        result = self._clean_filename(result)
        
        return result
    
    def _process_audio_format_block(
        self,
        format_string: str,
        variables: Dict[str, Any],
        file_info: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Process complex audio format blocks like [{...audio processing code...}]
        These blocks are replaced with the processed audio string
        """
        result = format_string
        
        # Pattern to match audio format blocks: [{...}]
        # This is a simplified version - the actual Groovy code is processed by AudioProcessor
        # We look for blocks that contain audio processing hints
        audio_block_pattern = r'\[\{[^}]*audio[^}]*\}\]'
        
        # If we find an audio block, replace it with the processed audio string
        if re.search(audio_block_pattern, result, re.IGNORECASE):
            # Get audio_tracks from variables (already processed by AudioProcessor)
            audio_string = variables.get('audio_tracks', '') or variables.get('audioLanguageList', '')
            if audio_string:
                # Replace the entire block with the audio string in brackets
                result = re.sub(audio_block_pattern, f'[{audio_string}]', result)
            else:
                # Remove the block if no audio info available
                result = re.sub(audio_block_pattern, '', result)
        
        return result
    
    def _process_standard_expressions(
        self,
        format_string: str,
        variables: Dict[str, Any],
        file_info: Optional[Dict[str, Any]]
    ) -> str:
        """Process standard format expressions"""
        result = format_string
        
        # Standard variable mappings
        standard_map = {
            'n': 'title',
            'y': 'year',
            's': 'season',
            'e': 'episode',
            't': 'episode_title',
            'vf': 'vf',  # Video format (resolution)
            'vc': 'video_codec',
            'af': 'audio_codec',
            'ac': 'audio_codec',
            'q': 'quality',
            'source': 'source',
            'group': 'group',
            'ny': 'title_year',  # Combined title (year)
            'movie': 'title',  # For movie format
        }
        
        # Replace standard variables
        for standard_var_key, standard_var in standard_map.items():
            pattern = f"\\{{{standard_var_key}(?::[^}}]+)?\\}}"
            matches = list(re.finditer(pattern, result))
            
            for match in reversed(matches):  # Reverse to maintain positions
                full_match = match.group(0)
                value = variables.get(standard_var) or self._get_from_file_info(file_info, standard_var)
                
                if value is not None:
                    # Handle format specifiers
                    if ':' in full_match:
                        format_spec = full_match.split(':')[1].rstrip('}')
                        formatted = self._format_value(value, format_spec)
                        result = result[:match.start()] + formatted + result[match.end():]
                    else:
                        result = result[:match.start()] + str(value) + result[match.end():]
                else:
                    # Remove if value not available
                    result = result[:match.start()] + result[match.end():]
        
        # Handle special expressions
        # {s00e00} - Season and episode with zero padding
        result = re.sub(
            r'\{s(\d+)e(\d+)\}',
            lambda m: self._format_season_episode(
                variables.get('season'),
                variables.get('episode'),
                int(m.group(1)),
                int(m.group(2))
            ),
            result
        )
        
        # Handle {'S'+s.pad(2)}E{e.pad(2)} - Special format with string concatenation
        # Pattern: {'S'+s.pad(2)}E{e.pad(2)}
        def format_season_episode_pad(match):
            season = variables.get('season') or 0
            episode = variables.get('episode') or 0
            season_pad = 2  # Default padding
            episode_pad = 2  # Default padding
            
            # Extract padding from match if available
            season_str = f"S{season:0{season_pad}d}"
            episode_str = f"E{episode:0{episode_pad}d}"
            return f"{season_str}{episode_str}"
        
        result = re.sub(
            r"\{'S'\+s\.pad\(2\)\}E\{e\.pad\(2\)\}",
            format_season_episode_pad,
            result
        )
        
        # Handle {ny} - title (year) format
        if '{ny}' in result:
            title = variables.get('title', '')
            year = variables.get('year')
            if year:
                ny_value = f"{title} ({year})"
            else:
                ny_value = title
            result = result.replace('{ny}', ny_value)
        
        return result
    
    def _process_extended_expressions(self, format_string: str, variables: Dict[str, Any]) -> str:
        """Process extended format expressions"""
        result = format_string
        
        # TMM uses standard variable names, but with special formatting
        for key, value in variables.items():
            if value is None:
                continue
            
            # Handle format specifiers like {season:00}
            pattern = f"\\{{{key}(?::[^}}]+)?\\}}"
            matches = list(re.finditer(pattern, result))
            
            for match in reversed(matches):
                full_match = match.group(0)
                if ':' in full_match:
                    format_spec = full_match.split(':')[1].rstrip('}')
                    formatted = self._format_value(value, format_spec)
                    result = result[:match.start()] + formatted + result[match.end():]
                else:
                    result = result[:match.start()] + str(value) + result[match.end():]
        
        return result
    
    def _process_functions(self, format_string: str, variables: Dict[str, Any]) -> str:
        """Process function calls like {title.upper()}"""
        result = format_string
        
        # Pattern: {variable.function()}
        pattern = r'\{(\w+)\.(\w+)(?:\(([^)]*)\))?\}'
        matches = list(re.finditer(pattern, result))
        
        for match in reversed(matches):
            var_name = match.group(1)
            func_name = match.group(2)
            func_args = match.group(3) if match.group(3) else ''
            
            value = variables.get(var_name)
            if value is None:
                result = result[:match.start()] + result[match.end():]
                continue
            
            # Apply function
            formatted = self._apply_function(str(value), func_name, func_args)
            result = result[:match.start()] + formatted + result[match.end():]
        
        return result
    
    def _format_season_episode(
        self,
        season: Optional[int],
        episode: Optional[int],
        season_pad: int,
        episode_pad: int
    ) -> str:
        """Format season and episode with padding"""
        if season is None:
            season = 0
        if episode is None:
            episode = 0
        
        return f"S{season:0{season_pad}d}E{episode:0{episode_pad}d}"
    
    def _format_value(self, value: Any, format_spec: str) -> str:
        """Format value according to specifier"""
        try:
            if isinstance(value, int):
                # Handle padding: 00, 000, etc.
                if format_spec.isdigit():
                    return f"{value:0{len(format_spec)}d}"
                # Handle other format specs
                return f"{value:{format_spec}}"
            elif isinstance(value, str):
                # Handle string formatting
                if format_spec == 'upper':
                    return value.upper()
                elif format_spec == 'lower':
                    return value.lower()
                elif format_spec == 'capitalize':
                    return value.capitalize()
                elif format_spec.startswith('pad'):
                    # pad(10) -> pad to 10 characters
                    match = re.search(r'pad\((\d+)\)', format_spec)
                    if match:
                        width = int(match.group(1))
                        return value.ljust(width)
            return str(value)
        except:
            return str(value)
    
    def _apply_function(self, value: str, func_name: str, args: str) -> str:
        """Apply function to value"""
        try:
            if func_name == 'upper':
                return value.upper()
            elif func_name == 'lower':
                return value.lower()
            elif func_name == 'capitalize':
                return value.capitalize()
            elif func_name == 'pad':
                # pad(10) -> pad to 10 characters
                match = re.search(r'(\d+)', args)
                if match:
                    width = int(match.group(1))
                    return value.ljust(width)
            elif func_name == 'trim':
                return value.strip()
            elif func_name == 'replace':
                # replace(old,new)
                match = re.search(r'([^,]+),([^,]+)', args)
                if match:
                    old = match.group(1).strip('"\'')
                    new = match.group(2).strip('"\'')
                    return value.replace(old, new)
        except Exception as e:
            self.logger.warning(f"Error applying function {func_name}: {e}")
        
        return value
    
    def _get_from_file_info(self, file_info: Optional[Dict[str, Any]], key: str) -> Optional[Any]:
        """Get value from file_info structure"""
        if not file_info:
            return None
        
        # Check parsed_info
        parsed = file_info.get('parsed_info', {})
        if key in parsed:
            return parsed[key]
        
        # Check mediainfo formatted data
        mediainfo = file_info.get('mediainfo', {})
        if mediainfo:
            from media.mediainfo_extractor import MediaInfoExtractor
            extractor = MediaInfoExtractor()
            formatted = extractor.format_for_naming(mediainfo)
            if key in formatted:
                return formatted[key]
        
        # Fallback: Check raw mediainfo
        if key == 'video_codec' and mediainfo.get('video'):
            return mediainfo['video'][0].get('codec')
        if key == 'audio_codec' and mediainfo.get('audio'):
            return mediainfo['audio'][0].get('codec')
        
        return None
    
    def get_supported_formats(self) -> Dict[str, List[str]]:
        """Get list of supported format expressions"""
        return {
            'filebot': [
                '{n}', '{y}', '{s}', '{e}', '{s00e00}',
                '{vf}', '{vc}', '{af}', '{ac}',
                '{q}', '{source}', '{group}'
            ],
            'tmm': [
                '{title}', '{year}', '{season}', '{episode}',
                '{episode_title}', '{quality}', '{codec}'
            ],
            'functions': [
                '{title.upper()}', '{title.lower()}',
                '{year.pad(4)}', '{season:02d}'
            ]
        }
    
    def validate_format(self, format_string: str) -> tuple[bool, Optional[str]]:
        """Validate advanced format string"""
        try:
            # Test with dummy data
            test_vars = {
                'title': 'Test Movie',
                'year': 2024,
                'season': 1,
                'episode': 1,
                'quality': '1080p',
                'codec': 'H.264'
            }
            result = self.format(format_string, test_vars)
            return True, None
        except Exception as e:
            return False, str(e)

