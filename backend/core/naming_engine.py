"""
Naming engine for generating filenames from format strings
Supports simple format strings (advanced style available in AdvancedNamingEngine)
"""

from typing import Dict, Optional, Any
import re


class NamingEngine:
    """Generates filenames from format strings"""
    
    def __init__(self):
        pass
    
    def format(
        self,
        format_string: str,
        variables: Dict[str, Any],
        file_info: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Format a string using variables
        
        Args:
            format_string: Format string with {variable} placeholders
            variables: Dictionary of variable values
            file_info: Additional file information
            
        Returns:
            Formatted string
        """
        result = format_string
        
        # Replace variables
        for key, value in variables.items():
            if value is None:
                value = ''
            elif isinstance(value, int):
                # Handle format specifiers like {season:02d}
                pattern = f"\\{{{key}(?::[^}}]+)?\\}}"
                matches = re.finditer(pattern, result)
                for match in matches:
                    full_match = match.group(0)
                    if ':' in full_match:
                        # Extract format specifier
                        format_spec = full_match.split(':')[1].rstrip('}')
                        try:
                            formatted = f"{value:{format_spec}}"
                            result = result.replace(full_match, formatted)
                        except:
                            result = result.replace(full_match, str(value))
                    else:
                        result = result.replace(full_match, str(value))
            else:
                # Simple string replacement
                result = result.replace(f"{{{key}}}", str(value))
        
        # Clean up the result
        result = self._clean_filename(result)
        
        return result
    
    def _clean_filename(self, filename: str) -> str:
        """
        Clean filename to be filesystem-safe
        
        Args:
            filename: Raw filename
            
        Returns:
            Cleaned filename
        """
        # Remove invalid characters
        invalid_chars = '<>:"/\\|?*'
        for char in invalid_chars:
            filename = filename.replace(char, '')
        
        # Remove multiple spaces
        filename = re.sub(r'\s+', ' ', filename)
        
        # Remove leading/trailing spaces and dots
        filename = filename.strip(' .')
        
        # Remove empty braces
        filename = re.sub(r'\{[^}]*\}', '', filename)
        
        # Remove multiple dashes/underscores
        filename = re.sub(r'[-_]{2,}', '-', filename)
        
        return filename
    
    def validate_format(self, format_string: str) -> tuple[bool, Optional[str]]:
        """
        Validate format string
        
        Returns:
            (is_valid, error_message)
        """
        try:
            # Test with dummy data
            test_vars = {
                'title': 'Test',
                'year': 2024,
                'season': 1,
                'episode': 1
            }
            self.format(format_string, test_vars)
            return True, None
        except Exception as e:
            return False, str(e)

