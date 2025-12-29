"""
API routes for SFV (Simple File Verification) operations
"""

from fastapi import APIRouter, HTTPException, Query
from pathlib import Path
from typing import Dict, Any, List
import zlib
import re
import sys

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from utils.logger import logger

router = APIRouter(prefix="/api/sfv", tags=["sfv"])


def calculate_crc32(file_path: Path) -> str:
    """Calculate CRC32 checksum for a file."""
    crc = 0
    try:
        with open(file_path, 'rb') as f:
            while True:
                chunk = f.read(8192)  # Read in 8KB chunks
                if not chunk:
                    break
                crc = zlib.crc32(chunk, crc)
        # Ensure positive value (CRC32 can be negative)
        return format(crc & 0xffffffff, '08X')
    except Exception as e:
        logger.error(f"Error calculating CRC32 for {file_path}: {e}")
        raise


def parse_sfv_file(sfv_path: Path) -> List[Dict[str, str]]:
    """Parse an SFV file and return list of entries."""
    entries = []
    try:
        with open(sfv_path, 'r', encoding='utf-8', errors='ignore') as f:
            for line_num, line in enumerate(f, 1):
                line = line.strip()
                # Skip empty lines and comments
                if not line or line.startswith(';'):
                    continue
                
                # SFV format: filename checksum
                # Example: "file.mkv A1B2C3D4"
                # Match filename and checksum (8 hex digits)
                match = re.match(r'^(.+?)\s+([0-9A-Fa-f]{8})$', line)
                if match:
                    filename = match.group(1).strip()
                    expected_checksum = match.group(2).upper()
                    entries.append({
                        'filename': filename,
                        'expected_checksum': expected_checksum,
                        'line_number': line_num
                    })
                else:
                    logger.warning(f"Invalid SFV line {line_num} in {sfv_path}: {line}")
    except Exception as e:
        logger.error(f"Error parsing SFV file {sfv_path}: {e}")
        raise
    
    return entries


@router.get("/verify")
async def verify_sfv(sfv_path: str = Query(..., description="Path to the SFV file")) -> Dict[str, Any]:
    """
    Verify files listed in an SFV file against their actual CRC32 checksums.
    
    Args:
        sfv_path: Path to the SFV file
        
    Returns:
        Dictionary containing verification results:
        - total: Total number of files checked
        - verified: Number of files that passed verification
        - failed: Number of files that failed verification
        - files: List of file verification results
    """
    try:
        sfv_file = Path(sfv_path)
        
        # Check if SFV file exists
        if not sfv_file.exists():
            raise HTTPException(status_code=404, detail=f"SFV file not found: {sfv_path}")
        
        # Parse SFV file
        entries = parse_sfv_file(sfv_file)
        if not entries:
            raise HTTPException(status_code=400, detail="SFV file is empty or contains no valid entries")
        
        # Get the directory containing the SFV file
        sfv_dir = sfv_file.parent
        
        # Verify each file
        results = []
        verified_count = 0
        failed_count = 0
        
        for entry in entries:
            filename = entry['filename']
            expected_checksum = entry['expected_checksum']
            
            # Try to find the file (check in same directory as SFV file)
            file_path = sfv_dir / filename
            
            if not file_path.exists():
                # File not found
                results.append({
                    'file_name': filename,
                    'file_path': str(file_path),
                    'verified': False,
                    'error': 'File not found',
                    'expected_crc32': expected_checksum,
                    'actual_crc32': None
                })
                failed_count += 1
                continue
            
            try:
                # Calculate actual CRC32
                actual_checksum = calculate_crc32(file_path)
                is_verified = actual_checksum.upper() == expected_checksum.upper()
                
                results.append({
                    'file_name': filename,
                    'file_path': str(file_path),
                    'verified': is_verified,
                    'expected_crc32': expected_checksum,
                    'actual_crc32': actual_checksum
                })
                
                if is_verified:
                    verified_count += 1
                else:
                    failed_count += 1
                    
            except Exception as e:
                logger.error(f"Error verifying file {file_path}: {e}")
                results.append({
                    'file_name': filename,
                    'file_path': str(file_path),
                    'verified': False,
                    'error': str(e),
                    'expected_crc32': expected_checksum,
                    'actual_crc32': None
                })
                failed_count += 1
        
        return {
            'total': len(entries),
            'verified': verified_count,
            'failed': failed_count,
            'files': results
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error verifying SFV file {sfv_path}: {e}")
        raise HTTPException(status_code=500, detail=f"Error verifying SFV: {str(e)}")

