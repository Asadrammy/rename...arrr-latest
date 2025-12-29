#!/usr/bin/env python3
"""
Script to create a test library structure for Milestone 2 testing

This script creates a dummy test library with sample media files
organized in a realistic directory structure.

Usage:
    python scripts/create_test_library.py

Output:
    Creates 'test-library' directory with sample files
"""

import os
import sys
from pathlib import Path

# Add parent directory to path for imports if needed
script_dir = Path(__file__).parent
project_root = script_dir.parent
sys.path.insert(0, str(project_root))

def create_dummy_file(file_path: Path, size_kb: int = 100):
    """Create a dummy file with specified size"""
    file_path.parent.mkdir(parents=True, exist_ok=True)
    with open(file_path, 'wb') as f:
        # Write dummy data (zeros) to create file of specified size
        f.write(b'\x00' * (size_kb * 1024))

def create_dummy_nfo(file_path: Path, title: str, year: int = None, media_type: str = "movie"):
    """Create a dummy NFO file"""
    nfo_content = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<{media_type}>
    <title>{title}</title>
    {f'<year>{year}</year>' if year else ''}
    <plot>Sample plot for {title}</plot>
    <rating>8.5</rating>
</{media_type}>
"""
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(nfo_content)

def create_dummy_image(file_path: Path):
    """Create a dummy image file (minimal valid JPEG)"""
    # Minimal valid JPEG header (1x1 pixel black image)
    jpeg_header = bytes([
        0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
        0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
        0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
        0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
        0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
        0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
        0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32,
        0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01,
        0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xFF, 0xC4, 0x00, 0x14, 0x00, 0x01,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x08, 0xFF, 0xC4, 0x00, 0x14, 0x10, 0x01, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0x00, 0x00, 0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00,
        0x4A, 0xFF, 0xD9
    ])
    file_path.parent.mkdir(parents=True, exist_ok=True)
    with open(file_path, 'wb') as f:
        f.write(jpeg_header)

def create_test_library(base_path: Path):
    """Create the complete test library structure"""
    
    print(f"Creating test library at: {base_path}")
    base_path.mkdir(parents=True, exist_ok=True)
    
    # Define test library structure
    library_structure = [
        # Movies
        {
            'path': 'Movies/Inception (2010)',
            'files': [
                {'name': 'Inception (2010) 720p WEB-DL H.264 AAC.mp4', 'has_nfo': True, 'has_poster': True}
            ]
        },
        {
            'path': 'Movies/The Matrix (1999)',
            'files': [
                {'name': 'The Matrix (1999) 1080p BluRay x264 AC3.mkv', 'has_nfo': False, 'has_poster': False}
            ]
        },
        {
            'path': 'Movies/The Dark Knight (2008)',
            'files': [
                {'name': 'The Dark Knight (2008) 1080p BluRay x264 DTS.mkv', 'has_nfo': False, 'has_poster': False}
            ]
        },
        {
            'path': 'Movies/Pulp Fiction (1994)',
            'files': [
                {'name': 'Pulp Fiction (1994) 720p BluRay x264 AAC.mkv', 'has_nfo': True, 'has_poster': False}
            ]
        },
        
        # TV Shows
        {
            'path': 'TV Shows/Breaking Bad/Season 01',
            'files': [
                {'name': 'Breaking Bad S01E01 Pilot 1080p BluRay x265 DTS.mkv', 'has_nfo': True, 'has_poster': True},
                {'name': 'Breaking Bad S01E02 Cat\'s in the Bag 720p HDTV.mkv', 'has_nfo': False, 'has_poster': False}
            ]
        },
        {
            'path': 'TV Shows/Breaking Bad/Season 02',
            'files': [
                {'name': 'Breaking Bad S02E01 Seven Thirty-Seven 720p HDTV.mkv', 'has_nfo': False, 'has_poster': False}
            ]
        },
        {
            'path': 'TV Shows/Game of Thrones/Season 02',
            'files': [
                {'name': 'Game of Thrones S02E05 The Ghost of Harrenhal 720p HDTV x264 AAC.mp4', 'has_nfo': True, 'has_poster': True},
                {'name': 'Game of Thrones S02E06 The Old Gods and the New 720p HDTV.mkv', 'has_nfo': False, 'has_poster': False}
            ]
        },
        
        # Anime
        {
            'path': 'Anime/Attack on Titan/Season 01',
            'files': [
                {'name': 'Attack on Titan S01E01 To You, in 2000 Years 1080p WEB-DL x264.mkv', 'has_nfo': False, 'has_poster': False}
            ]
        },
        {
            'path': 'Anime/One Piece/Season 01',
            'files': [
                {'name': 'One Piece S01E01 I\'m Luffy! The Man Who\'s Gonna Be King of the Pirates! 720p.mkv', 'has_nfo': True, 'has_poster': True}
            ]
        },
        {
            'path': 'Anime/Death Note/Season 01',
            'files': [
                {'name': 'Death Note S01E01 Rebirth 720p WEB-DL.mkv', 'has_nfo': False, 'has_poster': False}
            ]
        },
    ]
    
    files_created = 0
    
    # Create all files
    for item in library_structure:
        dir_path = base_path / item['path']
        
        for file_info in item['files']:
            # Create media file
            media_file = dir_path / file_info['name']
            create_dummy_file(media_file, size_kb=500)  # 500KB dummy file
            files_created += 1
            print(f"  Created: {media_file.relative_to(base_path)}")
            
            # Create NFO file if needed
            if file_info.get('has_nfo'):
                nfo_file = media_file.with_suffix('.nfo')
                # Extract title and year from filename if possible
                title = file_info['name'].split(' (')[0] if ' (' in file_info['name'] else file_info['name']
                year = None
                if ' (' in file_info['name']:
                    try:
                        year = int(file_info['name'].split(' (')[1].split(')')[0])
                    except:
                        pass
                
                # Determine media type
                media_type = 'movie'
                if 'Season' in str(dir_path) or 'S01E' in file_info['name']:
                    media_type = 'episodedetails'
                
                create_dummy_nfo(nfo_file, title, year, media_type)
                print(f"    Created NFO: {nfo_file.name}")
            
            # Create poster if needed
            if file_info.get('has_poster'):
                poster_file = dir_path / 'poster.jpg'
                create_dummy_image(poster_file)
                print(f"    Created poster: poster.jpg")
            
            # Create fanart for some files
            if file_info.get('has_poster') and 'Inception' in file_info['name']:
                fanart_file = dir_path / 'fanart.jpg'
                create_dummy_image(fanart_file)
                print(f"    Created fanart: fanart.jpg")
    
    print(f"\n✅ Test library created successfully!")
    print(f"   Total files created: {files_created}")
    print(f"   Location: {base_path.absolute()}")
    print(f"\n💡 Use this path in Library Manager:")
    print(f"   {base_path.absolute()}")
    
    return base_path

def main():
    """Main function"""
    # Determine project root
    script_dir = Path(__file__).parent
    project_root = script_dir.parent
    
    # Create test library in project root
    test_library_path = project_root / 'test-library'
    
    # Check if already exists
    if test_library_path.exists():
        response = input(f"Test library already exists at {test_library_path}. Delete and recreate? (y/n): ")
        if response.lower() == 'y':
            import shutil
            shutil.rmtree(test_library_path)
            print("Deleted existing test library.")
        else:
            print("Cancelled. Using existing test library.")
            return
    
    # Create test library
    create_test_library(test_library_path)

if __name__ == '__main__':
    main()

