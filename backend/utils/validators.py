"""
Input validators for file operations
"""

from pathlib import Path
from typing import Optional, Tuple
import os
import re


class Validators:
    """Input validation utilities"""
    
    @staticmethod
    def validate_file_path(file_path: str) -> Tuple[bool, Optional[str]]:
        """
        Validate file path
        
        Returns:
            (is_valid, error_message)
        """
        try:
            path = Path(file_path)
            
            # Check if path exists
            if not path.exists():
                return False, f"File not found: {file_path}"
            
            # Check if it's a file (not directory)
            if not path.is_file():
                return False, f"Path is not a file: {file_path}"
            
            # Check if readable
            try:
                # Check if file is readable
                if not os.access(str(path), os.R_OK):
                    return False, f"File is not readable: {file_path}"
                # Note: We don't check file size here because:
                # 1. Empty files are valid and can be renamed
                # 2. File operations like rename don't require file content
                # 3. Users should be able to rename any file they have access to
            except OSError as e:
                return False, f"File is not readable: {file_path} ({str(e)})"
            
            return True, None
            
        except Exception as e:
            return False, f"Invalid file path: {str(e)}"
    
    @staticmethod
    def validate_directory_path(directory_path: str) -> Tuple[bool, Optional[str]]:
        """
        Validate directory path
        
        Returns:
            (is_valid, error_message)
        """
        try:
            path = Path(directory_path)
            
            if not path.exists():
                return False, f"Directory not found: {directory_path}"
            
            if not path.is_dir():
                return False, f"Path is not a directory: {directory_path}"
            
            return True, None
            
        except Exception as e:
            return False, f"Invalid directory path: {str(e)}"
    
    @staticmethod
    def validate_filename(filename: str) -> Tuple[bool, Optional[str]]:
        """
        Validate filename for filesystem safety
        
        Returns:
            (is_valid, error_message)
        """
        if not filename or not filename.strip():
            return False, "Filename cannot be empty"
        
        # Check for invalid characters
        invalid_chars = '<>:"/\\|?*'
        for char in invalid_chars:
            if char in filename:
                return False, f"Filename contains invalid character: {char}"
        
        # Check for reserved names (Windows)
        reserved_names = ['CON', 'PRN', 'AUX', 'NUL'] + [f'COM{i}' for i in range(1, 10)] + [f'LPT{i}' for i in range(1, 10)]
        name_without_ext = filename.split('.')[0].upper()
        if name_without_ext in reserved_names:
            return False, f"Filename is a reserved name: {name_without_ext}"
        
        # Check length (Windows max is 255)
        if len(filename) > 255:
            return False, "Filename too long (max 255 characters)"
        
        return True, None
    
    @staticmethod
    def sanitize_filename(filename: str) -> str:
        """
        Sanitize filename to be filesystem-safe
        
        Returns:
            Sanitized filename
        """
        # Remove invalid characters
        invalid_chars = '<>:"/\\|?*'
        for char in invalid_chars:
            filename = filename.replace(char, '')
        
        # Remove multiple spaces
        filename = re.sub(r'\s+', ' ', filename)
        
        # Remove leading/trailing spaces and dots
        filename = filename.strip(' .')
        
        # Truncate if too long
        if len(filename) > 255:
            filename = filename[:255]
        
        return filename

