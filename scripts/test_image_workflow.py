#!/usr/bin/env python3
"""
Test script to verify complete workflow with real image downloads

This script tests:
1. File identification
2. Metadata fetching
3. Image downloading
4. Image validation

Usage:
    python scripts/test_image_workflow.py [test_file_path]
    
Example:
    python scripts/test_image_workflow.py "test-library/Movies/Inception (2010)/Inception SE - SE.mp4"
"""

import sys
import os
from pathlib import Path
import json

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from core.file_identifier import FileIdentifier
from metadata.fetcher_manager import FetcherManager
from images.organizer import ImageOrganizer
from images.downloader import ImageDownloader
from utils.logger import logger

def is_valid_image(file_path: Path) -> tuple[bool, str]:
    """Check if a file is a valid image"""
    if not file_path.exists():
        return False, "File does not exist"
    
    file_size = file_path.stat().st_size
    
    # Files smaller than 1KB are likely corrupted
    if file_size < 1024:
        return False, f"File too small ({file_size} bytes)"
    
    # Check file signature
    try:
        with open(file_path, 'rb') as f:
            header = f.read(12)
            # Check for common image file signatures
            is_image = (
                header.startswith(b'\xff\xd8\xff') or  # JPEG
                header.startswith(b'\x89PNG\r\n\x1a\n') or  # PNG
                header.startswith(b'GIF87a') or  # GIF87a
                header.startswith(b'GIF89a') or  # GIF89a
                (header.startswith(b'RIFF') and b'WEBP' in header[:12])  # WEBP
            )
            if not is_image:
                return False, f"Invalid image format (header: {header[:4].hex()})"
            return True, f"Valid image ({file_size} bytes)"
    except Exception as e:
        return False, f"Error reading file: {e}"

def test_complete_workflow(test_file_path: str):
    """Test complete workflow: identify -> fetch metadata -> download images"""
    
    print("=" * 70)
    print("Testing Complete Workflow: Identify -> Fetch Metadata -> Download Images")
    print("=" * 70)
    print()
    
    # Step 1: Verify test file exists
    test_path = Path(test_file_path)
    if not test_path.exists():
        print(f"[ERROR] Test file does not exist: {test_file_path}")
        print(f"        Full path: {test_path.resolve()}")
        return False
    
    print(f"[1/4] Test file found: {test_path}")
    print(f"      Full path: {test_path.resolve()}")
    print()
    
    # Step 2: Identify file
    print("[2/4] Identifying file...")
    try:
        file_identifier = FileIdentifier()
        file_info = file_identifier.identify(test_path)
        
        if not file_info:
            print("[ERROR] File identification failed")
            return False
        
        title = file_info.get('parsed_info', {}).get('title', 'Unknown')
        media_type = file_info.get('media_type', 'unknown')
        year = file_info.get('parsed_info', {}).get('year')
        
        print(f"      Title: {title}")
        print(f"      Type: {media_type}")
        if year:
            print(f"      Year: {year}")
        print()
    except Exception as e:
        print(f"[ERROR] File identification failed: {e}")
        return False
    
    # Step 3: Fetch metadata
    print("[3/4] Fetching metadata...")
    try:
        fetcher_manager = FetcherManager()
        # Register all fetchers (same as in api/metadata.py)
        from metadata.scrapers.thetvdb_scraper import TheTVDBScraper
        from metadata.scrapers.tmdb_scraper import TMDBScraper
        from metadata.scrapers.anidb_scraper import AniDBScraper
        from metadata.scrapers.imdb_scraper import IMDbScraper
        from metadata.scrapers.tvmaze_scraper import TVMazeScraper
        from metadata.scrapers.theposterdb_scraper import ThePosterDBScraper
        
        # Register in priority order
        fetcher_manager.register_fetcher(AniDBScraper())  # Priority 10 - anime
        fetcher_manager.register_fetcher(TheTVDBScraper())  # Priority 20 - TV/Movies
        fetcher_manager.register_fetcher(TVMazeScraper())  # Priority 25 - TV fallback
        fetcher_manager.register_fetcher(TMDBScraper())  # Priority 30 - Movies/TV (needs API key)
        fetcher_manager.register_fetcher(IMDbScraper())  # Priority 35 - Movies/TV fallback
        fetcher_manager.register_fetcher(ThePosterDBScraper())  # Priority 50 - Images only
        
        metadata = fetcher_manager.fetch_metadata(file_info, use_cache=False)
        
        if not metadata:
            print("[WARNING] Metadata not found")
            print()
            print("Possible reasons:")
            print("  1. Network connectivity issues (DNS/connection errors)")
            print("  2. API keys not configured:")
            print("     - TMDB requires API key (free at https://www.themoviedb.org/)")
            print("     - Add to: backend/utils/config.py or ~/.renamearrr/config.json")
            print("  3. Title not found in databases")
            print("  4. Service temporarily unavailable")
            print()
            print("Solutions:")
            print("  - Check internet connection")
            print("  - Configure TMDB API key: tmdb_api_key = 'your_key'")
            print("  - Try a well-known title (e.g., 'The Matrix', 'Breaking Bad')")
            print("  - Test manually through the application UI")
            print()
            print("Note: The workflow is correct - images will download once metadata is fetched.")
            print("      The improved error handling will show more details in debug mode.")
            return False
        
        metadata_title = metadata.get('title', 'Unknown')
        source = metadata.get('source', 'Unknown')
        has_poster = bool(metadata.get('poster_url') or metadata.get('poster'))
        has_fanart = bool(metadata.get('fanart_url') or metadata.get('fanart') or metadata.get('backdrop_url'))
        
        print(f"      Title: {metadata_title}")
        print(f"      Source: {source}")
        print(f"      Has poster URL: {has_poster}")
        print(f"      Has fanart URL: {has_fanart}")
        
        if not has_poster and not has_fanart:
            print("[WARNING] No image URLs found in metadata")
            print("          Cannot test image download")
            return False
        
        print()
    except Exception as e:
        print(f"[ERROR] Metadata fetching failed: {e}")
        import traceback
        traceback.print_exc()
        return False
    
    # Step 4: Download images
    print("[4/4] Downloading images...")
    try:
        image_organizer = ImageOrganizer()
        base_path = test_path.parent
        
        # Download images
        results = image_organizer.organize_images(
            metadata=metadata,
            media_path=test_path,
            image_types=['poster', 'fanart']
        )
        
        print()
        print("Image Download Results:")
        print("-" * 70)
        
        all_valid = True
        for img_type, result in results.items():
            if isinstance(result, dict):
                success = result.get('success', False)
                path = result.get('path')
                error = result.get('error')
            else:
                success = result
                path = None
                error = None
            
            if success and path:
                img_path = Path(path)
                is_valid, message = is_valid_image(img_path)
                status = "[OK]" if is_valid else "[FAIL]"
                print(f"  {status} {img_type}: {img_path.name}")
                print(f"         {message}")
                if not is_valid:
                    all_valid = False
            else:
                print(f"  [FAIL] {img_type}: Download failed")
                if error:
                    print(f"         Error: {error}")
                all_valid = False
        
        print("-" * 70)
        print()
        
        if all_valid:
            print("[SUCCESS] All images downloaded and validated successfully!")
            print()
            print("Generated files:")
            for img_type, result in results.items():
                if isinstance(result, dict) and result.get('success'):
                    print(f"  - {result.get('path')}")
            return True
        else:
            print("[WARNING] Some images failed to download or are invalid")
            return False
            
    except Exception as e:
        print(f"[ERROR] Image download failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def find_test_files(test_library_path: str = "test-library"):
    """Find available test files"""
    test_lib = Path(test_library_path)
    if not test_lib.exists():
        return []
    
    media_files = []
    for ext in ['.mkv', '.mp4', '.avi', '.mov']:
        media_files.extend(test_lib.rglob(f'*{ext}'))
    
    return [str(f) for f in media_files if f.is_file()]

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Test complete workflow with real image downloads")
    parser.add_argument("test_file", nargs="?", help="Path to test file (optional)")
    parser.add_argument("--list", action="store_true", help="List available test files")
    
    args = parser.parse_args()
    
    if args.list:
        print("Available test files:")
        print("-" * 70)
        test_files = find_test_files()
        for i, test_file in enumerate(test_files[:10], 1):
            print(f"{i}. {test_file}")
        if len(test_files) > 10:
            print(f"... and {len(test_files) - 10} more")
        sys.exit(0)
    
    # Determine test file
    if args.test_file:
        test_file = args.test_file
    else:
        # Use a default test file
        test_files = find_test_files()
        if not test_files:
            print("[ERROR] No test files found in test-library directory")
            print("        Run: python scripts/create_test_library.py")
            sys.exit(1)
        
        # Prefer a movie file for testing
        movie_files = [f for f in test_files if 'Movies' in f]
        test_file = movie_files[0] if movie_files else test_files[0]
        print(f"Using default test file: {test_file}")
        print()
    
    # Run test
    success = test_complete_workflow(test_file)
    
    sys.exit(0 if success else 1)
