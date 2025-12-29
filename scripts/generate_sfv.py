#!/usr/bin/env python3
"""
Generate a real SFV file from actual files in the test-files directory.
This script calculates CRC32 checksums for files and creates a proper SFV file.
"""

import os
import zlib
from pathlib import Path

def calculate_crc32(file_path):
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
        print(f"Error calculating CRC32 for {file_path}: {e}")
        return None

def generate_sfv(test_files_dir, output_sfv_path):
    """Generate SFV file from files in test-files directory."""
    test_dir = Path(test_files_dir)
    if not test_dir.exists():
        print(f"Error: Test files directory not found: {test_files_dir}")
        return False
    
    # Find all media files and test files
    media_extensions = ['.mkv', '.mp4', '.avi', '.mov', '.m4v', '.mpg', '.mpeg', '.txt']
    files_to_process = []
    
    for ext in media_extensions:
        files_to_process.extend(test_dir.glob(f'*{ext}'))
    
    if not files_to_process:
        print(f"No media files found in {test_files_dir}")
        return False
    
    # Sort files for consistent output
    files_to_process.sort()
    
    # Generate SFV content
    sfv_lines = []
    sfv_lines.append("; SFV file generated automatically")
    sfv_lines.append("; This file contains CRC32 checksums for file verification")
    sfv_lines.append("")
    
    print(f"Processing {len(files_to_process)} files...")
    
    for file_path in files_to_process:
        print(f"  Calculating CRC32 for: {file_path.name}")
        crc32 = calculate_crc32(file_path)
        if crc32:
            # Use just the filename (not full path) for SFV format
            filename = file_path.name
            sfv_lines.append(f"{filename} {crc32}")
        else:
            print(f"    Warning: Failed to calculate CRC32 for {file_path.name}")
    
    # Write SFV file
    try:
        with open(output_sfv_path, 'w', encoding='utf-8') as f:
            f.write('\n'.join(sfv_lines))
        entry_count = len([l for l in sfv_lines if l and not l.startswith(';')])
        print(f"\n[SUCCESS] SFV file created successfully: {output_sfv_path}")
        print(f"  Contains {entry_count} file entries")
        return True
    except Exception as e:
        print(f"Error writing SFV file: {e}")
        return False

if __name__ == "__main__":
    # Get project root (parent of scripts directory)
    script_dir = Path(__file__).parent
    project_root = script_dir.parent
    
    # Define paths
    test_files_dir = project_root / "test-files"
    # Save SFV file in the same directory as the files (standard SFV behavior)
    output_sfv = test_files_dir / "test-files.sfv"
    
    print("=" * 60)
    print("SFV File Generator")
    print("=" * 60)
    print(f"Test files directory: {test_files_dir}")
    print(f"Output SFV file: {output_sfv}")
    print()
    
    success = generate_sfv(test_files_dir, output_sfv)
    
    if success:
        print("\n" + "=" * 60)
        print("SUCCESS! You can now use this SFV file to test the SFV Checker.")
        print("=" * 60)
    else:
        print("\n" + "=" * 60)
        print("FAILED! Please check the errors above.")
        print("=" * 60)
        exit(1)

