"""
Base NFO generator
"""

from abc import ABC, abstractmethod
from typing import Dict, Optional, Any
from pathlib import Path
from xml.etree import ElementTree as ET
from datetime import datetime

from utils.logger import logger


class BaseNFOGenerator(ABC):
    """Abstract base class for NFO generators"""
    
    def __init__(self, name: str):
        self.name = name
        self.logger = logger
    
    @abstractmethod
    def generate(self, metadata: Dict[str, Any], output_path: Path) -> bool:
        """
        Generate NFO file
        
        Args:
            metadata: Media metadata dictionary
            output_path: Path to save NFO file
            
        Returns:
            True if successful
        """
        pass
    
    @abstractmethod
    def get_format_name(self) -> str:
        """Get format name (kodi, plex, emby)"""
        pass
    
    def _safe_text(self, value: Any) -> str:
        """Safely convert value to text"""
        if value is None:
            return ''
        return str(value).strip()
    
    def _safe_int(self, value: Any) -> Optional[int]:
        """Safely convert value to integer"""
        if value is None:
            return None
        try:
            return int(value)
        except (ValueError, TypeError):
            return None
    
    def _safe_float(self, value: Any) -> Optional[float]:
        """Safely convert value to float"""
        if value is None:
            return None
        try:
            return float(value)
        except (ValueError, TypeError):
            return None
    
    def _format_date(self, date_value: Any) -> str:
        """Format date to YYYY-MM-DD"""
        if not date_value:
            return ''
        
        if isinstance(date_value, datetime):
            return date_value.strftime('%Y-%m-%d')
        
        date_str = str(date_value)
        # Try to extract YYYY-MM-DD
        if len(date_str) >= 10:
            return date_str[:10]
        
        return date_str

