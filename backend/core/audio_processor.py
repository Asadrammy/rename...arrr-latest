"""
Audio processing module for complex codec/channel formatting
Implements the Groovy-style audio processing logic from client specifications
"""

import re
from typing import Dict, List, Any, Optional


class AudioProcessor:
    """Processes audio tracks for naming format generation"""
    
    # Map codec + format_profile to standardized format names
    MCFP_MAP = {
        "MP3": "MP3",
        "AC 3": "AC3",
        "AC3": "AC3",
        "E AC 3": "E-AC3",
        "E-AC3": "E-AC3",
        "E AC 3 JOC": "E-AC3 Atmos",
        "E-AC3 JOC": "E-AC3 Atmos",
        "MLP FBA": "TrueHD",
        "MLP FBA 16 ch": "TrueHD Atmos",
        "TrueHD": "TrueHD",
        "TrueHD Atmos": "TrueHD Atmos",
        "DTS": "DTS",
        "DTS ES XXCH XBR": "DTS-HD HRA",
        "DTS ES XBR": "DTS-HD HRA",
        "DTS XBR": "DTS-HD HRA",
        "DTS-HD HRA": "DTS-HD HRA",
        "DTS XLL": "DTS-HD MA",
        "DTS-HD MA": "DTS-HD MA",
        "DTS ES XXCH": "DTS-ES",
        "DTS ES": "DTS-ES",
        "DTS-ES": "DTS-ES",
        "DTS XLL X": "DTS.X",
        "DTS.X": "DTS.X",
        "DTS 96 24": "DTS 96-24",
        "DTS 96-24": "DTS 96-24",
        "AAC LC": "AAC",
        "AAC": "AAC",
    }
    
    def __init__(self):
        pass
    
    def audio_clean(self, text: Optional[str]) -> str:
        """
        Clean audio codec/format text
        Replaces dashes and spaces with single spaces, normalizes whitespace
        """
        if not text:
            return ""
        
        # Replace all dashes (various Unicode dash characters) and spaces with single space
        # Python re doesn't support \p{Pd}, so we use explicit dash characters
        text = re.sub(r'[-‐‑‒–—―\s]+', ' ', text)
        # Replace multiple spaces with single space
        text = re.sub(r'\s{2,}', ' ', text)
        # Trim
        return text.strip()
    
    def channel_clean(self, text: Optional[str]) -> str:
        """
        Clean channel information
        Removes debug info, object-based info, normalizes channel counts
        """
        if not text:
            return ""
        
        # Remove debug info and object-based info
        text = re.sub(r'Debug.+', '', text, flags=re.IGNORECASE)
        text = re.sub(r'Object\sBased\s?/?', '', text, flags=re.IGNORECASE)
        text = re.sub(r'(\d+)?\s*objects\s*/\s*', '', text, flags=re.IGNORECASE)
        # Remove leading 0. from decimal numbers (e.g., 0.5.1 -> 5.1)
        text = re.sub(r'0\.(?=\d\.\d)', '', text)
        # Remove standalone "20" (likely a typo or invalid value)
        text = re.sub(r'\b20\b', '', text)
        # Normalize 6 to 5.1 and 8 to 7.1
        text = re.sub(r'\b6\b', '5.1', text)
        text = re.sub(r'\b8\b', '7.1', text)
        
        return text.strip()
    
    def process_audio_tracks(self, audio_tracks: List[Dict[str, Any]], filename: Optional[str] = None) -> str:
        """
        Process audio tracks and generate formatted string
        
        Args:
            audio_tracks: List of audio track dictionaries from MediaInfo
            filename: Optional filename for language detection
            
        Returns:
            Formatted audio string like "5.1 DTS-HD MA Eng, 5.1 AC3 Deu"
        """
        if not audio_tracks:
            return ""
        
        processed_streams = []
        
        for audio in audio_tracks:
            # Get channel information (try multiple fields)
            channels_raw = (
                audio.get('ChannelPositionsString2') or
                audio.get('ChannelsOriginal') or
                str(audio.get('channels', '')) or
                str(audio.get('channel_positions', ''))
            )
            
            # Clean channels
            channels_cleaned = self.channel_clean(channels_raw)
            
            # Calculate channel count from cleaned string
            ch = self._calculate_channel_count(channels_cleaned)
            
            # Get codec
            codec_raw = audio.get('CodecID/Hint') or audio.get('codec') or audio.get('codec_id') or ''
            codec = self.audio_clean(codec_raw)
            
            # Get format_profile (additional features)
            format_profile_raw = audio.get('Format_AdditionalFeatures') or audio.get('format_profile') or ''
            format_profile = self.audio_clean(format_profile_raw)
            
            # Combine codec and format_profile
            combined = ' '.join(filter(None, [codec, format_profile])).strip()
            
            # Look up in MCFP map
            codec_formatted = self.MCFP_MAP.get(combined, f'UNKNOWN_FORMAT--{combined}--')
            
            # Get language
            language = audio.get('language') or audio.get('LanguageString3') or ''
            language_formatted = self._format_language(language)
            
            # Build stream: channel codec language
            stream_parts = []
            if ch:
                stream_parts.append(ch)
            if codec_formatted and codec_formatted != 'UNKNOWN_FORMAT--':
                stream_parts.append(codec_formatted)
            if language_formatted:
                stream_parts.append(language_formatted)
            
            if stream_parts:
                processed_streams.append(' '.join(stream_parts))
            
            # Log missing formats for debugging
            if combined and combined not in self.MCFP_MAP:
                print(f"MISSING_mCFP_FORMAT: {combined}")
        
        # Join unique streams
        unique_streams = list(dict.fromkeys(processed_streams))  # Preserve order, remove duplicates
        return ', '.join(unique_streams)
    
    def _calculate_channel_count(self, channels_text: str) -> str:
        """
        Calculate channel count from channel positions string
        Example: "Front: L R / Side: L R / Back: L R / LFE" -> "5.1"
        """
        if not channels_text:
            return ""
        
        # Try to extract numeric channel count directly
        # Look for patterns like "6 channels", "5.1", "7.1", etc.
        numeric_match = re.search(r'(\d+(?:\.\d+)?)', channels_text)
        if numeric_match:
            ch_str = numeric_match.group(1)
            # Normalize 6 to 5.1, 8 to 7.1
            if ch_str == '6':
                return '5.1'
            elif ch_str == '8':
                return '7.1'
            return ch_str
        
        # Parse channel positions (e.g., "Front: L R / Side: L R / Back: L R / LFE")
        # Split by / and count positions
        parts = channels_text.split('/')
        total = 0.0
        
        for part in parts[:3]:  # Take first 3 parts as per Groovy code
            # Count individual channels (L, R, C, etc.)
            # Simple heuristic: count non-whitespace tokens
            tokens = part.split()
            count = len([t for t in tokens if t and not t.endswith(':')])
            if count > 0:
                total += float(count)
        
        # Check for LFE (Low Frequency Effects)
        if 'LFE' in channels_text.upper():
            total += 0.1
        
        if total > 0:
            # Normalize
            if total == 6.0:
                return '5.1'
            elif total == 8.0:
                return '7.1'
            else:
                # Format as integer if no decimal, otherwise keep decimal
                if total == int(total):
                    return str(int(total))
                return f"{total:.1f}"
        
        return ""
    
    def _format_language(self, language: Optional[str]) -> str:
        """
        Format language code to 3-letter capitalized format (e.g., "Eng", "Deu")
        """
        if not language:
            return ""
        
        language = language.strip().lower()
        
        # Language code mapping
        lang_map = {
            'de': 'Deu', 'deu': 'Deu', 'ger': 'Deu', 'german': 'Deu',
            'en': 'Eng', 'eng': 'Eng', 'english': 'Eng',
            'ja': 'Jpn', 'jpn': 'Jpn', 'jap': 'Jpn', 'japanese': 'Jpn',
            'fr': 'Fra', 'fra': 'Fra', 'fre': 'Fra', 'french': 'Fra',
            'es': 'Spa', 'spa': 'Spa', 'spanish': 'Spa',
            'it': 'Ita', 'ita': 'Ita', 'italian': 'Ita',
            'pt': 'Por', 'por': 'Por', 'portuguese': 'Por',
            'ru': 'Rus', 'rus': 'Rus', 'russian': 'Rus',
            'zh': 'Chi', 'chi': 'Chi', 'zho': 'Chi', 'chinese': 'Chi',
            'ko': 'Kor', 'kor': 'Kor', 'korean': 'Kor',
        }
        
        # Check if already 3-letter code
        if len(language) == 3 and language.upper() in [v.upper() for v in lang_map.values()]:
            return language.capitalize()
        
        # Try direct mapping
        if language in lang_map:
            return lang_map[language]
        
        # Try partial match
        for key, value in lang_map.items():
            if key in language or language in key:
                return value
        
        # Default: capitalize first 3 letters
        if len(language) >= 3:
            return language[:3].capitalize()
        
        return language.upper()
    
    def get_language_extension(self, filename: Optional[str], language: Optional[str] = None) -> str:
        """
        Get language extension based on filename or language
        Returns: ".eng", ".ger", or empty string
        """
        if not filename:
            return ""
        
        filename_lower = filename.lower()
        
        # Check filename for language hints
        if re.search(r'\b(eng|english)\b', filename_lower):
            return '.eng'
        elif re.search(r'\b(ger|german|deu)\b', filename_lower):
            return '.ger'
        
        # Check language parameter
        if language:
            lang_lower = language.lower()
            if lang_lower in ['en', 'eng', 'english']:
                return '.eng'
            elif lang_lower in ['de', 'deu', 'ger', 'german']:
                return '.ger'
        
        return ""
    
    def get_forced_extension(self, filename: Optional[str]) -> str:
        """
        Get forced subtitle extension if filename contains "forced"
        Returns: ".forced" or empty string
        """
        if not filename:
            return ""
        
        if re.search(r'\bforced\b', filename.lower()):
            return '.forced'
        
        return ""
    
    def get_thumb_extension(self, filename: Optional[str]) -> str:
        """
        Get thumbnail extension if filename contains "thumb"
        Returns: ".thumb" or empty string
        """
        if not filename:
            return ""
        
        if re.search(r'\bthumb\b', filename.lower()):
            return '.thumb'
        
        return ""

