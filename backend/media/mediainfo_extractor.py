"""
MediaInfo integration for extracting technical metadata from media files
"""

from pathlib import Path
from typing import Dict, Optional, List, Any
import pymediainfo

from utils.logger import logger


class MediaInfoExtractor:
    """Extract technical metadata using MediaInfo"""
    
    def __init__(self):
        self.mediainfo = None
    
    def extract(self, filepath: Path) -> Dict[str, Any]:
        """
        Extract metadata from media file
        
        Args:
            filepath: Path to media file
            
        Returns:
            Dictionary with extracted metadata
        """
        try:
            media_info = pymediainfo.MediaInfo.parse(str(filepath))
            
            metadata = {
                'general': {},
                'video': [],
                'audio': [],
                'subtitles': []
            }
            
            # General info
            for track in media_info.tracks:
                if track.track_type == 'General':
                    metadata['general'] = {
                        'format': track.format,
                        'duration': track.duration,
                        'file_size': track.file_size,
                        'container': track.format
                    }
                
                elif track.track_type == 'Video':
                    video_info = {
                        'codec': track.codec or track.format,
                        'codec_id': getattr(track, 'codec_id', None),
                        'width': track.width,
                        'height': track.height,
                        'resolution': f"{track.width}x{track.height}",
                        'aspect_ratio': track.display_aspect_ratio or track.pixel_aspect_ratio,
                        'frame_rate': track.frame_rate,
                        'bit_rate': track.bit_rate,
                        'bit_depth': getattr(track, 'bit_depth', None),
                        'hdr_format': getattr(track, 'hdr_format', None),
                        'color_space': getattr(track, 'color_space', None),
                    }
                    metadata['video'].append(video_info)
                
                elif track.track_type == 'Audio':
                    audio_info = {
                        'codec': track.codec or track.format,
                        'codec_id': getattr(track, 'codec_id', None),
                        'CodecID/Hint': getattr(track, 'codec_id', None) or getattr(track, 'codec', None),
                        'Format': getattr(track, 'format', None) or getattr(track, 'codec', None),
                        'channels': track.channel_s,
                        'Channels': str(track.channel_s) if track.channel_s else None,
                        'ChannelsOriginal': str(track.channel_s) if track.channel_s else None,
                        'channel_positions': getattr(track, 'channel_positions', None),
                        'ChannelPositionsString2': getattr(track, 'channel_positions', None),
                        'Format_AdditionalFeatures': getattr(track, 'format_additional_features', None),
                        'bit_rate': track.bit_rate,
                        'bit_depth': getattr(track, 'bit_depth', None),
                        'sampling_rate': track.sampling_rate,
                        'language': getattr(track, 'language', None),
                        'LanguageString3': getattr(track, 'language', None),
                        'title': getattr(track, 'title', None),
                    }
                    metadata['audio'].append(audio_info)
                
                elif track.track_type == 'Text':
                    subtitle_info = {
                        'format': track.format,
                        'language': getattr(track, 'language', None),
                        'title': getattr(track, 'title', None),
                        'forced': getattr(track, 'forced', False),
                        'hearing_impaired': getattr(track, 'hearing_impaired', False),
                    }
                    metadata['subtitles'].append(subtitle_info)
            
            logger.debug(f"Extracted MediaInfo for {filepath.name}: {len(metadata['video'])} video, {len(metadata['audio'])} audio, {len(metadata['subtitles'])} subtitle tracks")
            return metadata
            
        except Exception as e:
            logger.error(f"Error extracting MediaInfo from {filepath}: {e}")
            return {}
    
    def format_for_naming(self, metadata: Dict[str, Any]) -> Dict[str, str]:
        """
        Format MediaInfo data for use in naming patterns
        
        Args:
            metadata: Raw MediaInfo data
            
        Returns:
            Formatted dictionary with naming-friendly keys
        """
        formatted = {}
        
        # Video format
        if metadata.get('video') and len(metadata['video']) > 0:
            video = metadata['video'][0]
            width = video.get('width', 0)
            height = video.get('height', 0)
            
            # Determine resolution label
            if width >= 3840 or height >= 2160:
                formatted['vf'] = '4K'
            elif width >= 1920 or height >= 1080:
                formatted['vf'] = '1080p'
            elif width >= 1280 or height >= 720:
                formatted['vf'] = '720p'
            elif width >= 854 or height >= 480:
                formatted['vf'] = '480p'
            else:
                formatted['vf'] = 'SD'
            
            formatted['video_codec'] = video.get('codec', '').upper()
            formatted['video_bitrate'] = str(video.get('bit_rate', 0))
        
        # Audio format - Use AudioProcessor for complex formatting
        from core.audio_processor import AudioProcessor
        audio_processor = AudioProcessor()
        formatted['audio'] = audio_processor.process_audio_tracks(metadata.get('audio', []))
        
        # Format for file naming: [resolution] [audio tracks]
        video_res = formatted.get('vf', '')
        audio_tracks = formatted.get('audio', '')
        
        if video_res and audio_tracks:
            formatted['mediainfo_string'] = f"[{video_res}] [{audio_tracks}]"
        elif video_res:
            formatted['mediainfo_string'] = f"[{video_res}]"
        elif audio_tracks:
            formatted['mediainfo_string'] = f"[{audio_tracks}]"
        else:
            formatted['mediainfo_string'] = ''
        
        return formatted
    
    def _format_language_code(self, language: Optional[str]) -> str:
        """
        Convert language code to 3-letter format (Deu, Eng, Jpn, etc.)
        
        Args:
            language: Language code (ISO 639-1, ISO 639-2, or language name)
            
        Returns:
            3-letter language code (capitalized)
        """
        if not language:
            return ''
        
        language = language.lower().strip()
        
        # Language code mapping (ISO 639-1 to 3-letter codes)
        lang_map = {
            # Common languages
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
            'ar': 'Ara', 'ara': 'Ara', 'arabic': 'Ara',
            'hi': 'Hin', 'hin': 'Hin', 'hindi': 'Hin',
            'nl': 'Nld', 'nld': 'Nld', 'dut': 'Nld', 'dutch': 'Nld',
            'sv': 'Swe', 'swe': 'Swe', 'swedish': 'Swe',
            'pl': 'Pol', 'pol': 'Pol', 'polish': 'Pol',
            'tr': 'Tur', 'tur': 'Tur', 'turkish': 'Tur',
        }
        
        # Check if it's already a 3-letter code
        if len(language) == 3 and language in lang_map.values():
            return language.capitalize()
        
        # Try direct mapping
        if language in lang_map:
            return lang_map[language]
        
        # Try partial match
        for key, value in lang_map.items():
            if key in language or language in key:
                return value
        
        # If no match, capitalize first 3 letters or return as-is
        if len(language) >= 3:
            return language[:3].capitalize()
        
        return language.upper()

