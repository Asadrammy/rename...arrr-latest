#!/usr/bin/env python3
"""
Configure TMDB API key

Usage:
    python scripts/configure_tmdb_api.py <api_key>
"""

import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from utils.config import Config

def configure_tmdb_api(api_key: str):
    """Configure TMDB API key"""
    config = Config()
    config.set('tmdb_api_key', api_key)
    
    print("=" * 70)
    print("TMDB API Key Configuration")
    print("=" * 70)
    print()
    print(f"API Key configured: {api_key[:10]}...{api_key[-4:]}")
    print(f"Config file: {config.config_file}")
    print()
    print("Verifying configuration...")
    
    # Verify it was saved
    saved_key = config.get('tmdb_api_key')
    if saved_key == api_key:
        print("[SUCCESS] API key saved successfully!")
        print()
        print("You can now use TMDB to fetch metadata.")
        return True
    else:
        print("[ERROR] API key was not saved correctly")
        return False

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python scripts/configure_tmdb_api.py <api_key>")
        print()
        print("Example:")
        print("  python scripts/configure_tmdb_api.py 9ed35a72103e2caad9cab048c2dcf39d")
        sys.exit(1)
    
    api_key = sys.argv[1].strip()
    
    if not api_key:
        print("[ERROR] API key cannot be empty")
        sys.exit(1)
    
    success = configure_tmdb_api(api_key)
    sys.exit(0 if success else 1)

