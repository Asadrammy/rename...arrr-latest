"""
Script to clean up corrupted/empty image files
Removes images that are too small or invalid
"""

import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

def is_valid_image(file_path: Path) -> bool:
    """Check if a file is a valid image"""
    if not file_path.exists():
        return False
    
    file_size = file_path.stat().st_size
    
    # Files smaller than 1KB are likely corrupted
    if file_size < 1024:
        return False
    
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
            return is_image
    except Exception:
        return False

def cleanup_directory(directory: Path, dry_run: bool = False):
    """Clean up corrupted images in a directory"""
    image_extensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    corrupted = []
    
    for ext in image_extensions:
        for img_file in directory.rglob(f'*{ext}'):
            if not is_valid_image(img_file):
                corrupted.append(img_file)
    
    if corrupted:
        print(f"\nFound {len(corrupted)} corrupted image file(s):")
        for img_file in corrupted:
            size = img_file.stat().st_size if img_file.exists() else 0
            print(f"  - {img_file} ({size} bytes)")
            
            if not dry_run:
                try:
                    img_file.unlink()
                    print(f"    [DELETED]")
                except Exception as e:
                    print(f"    [ERROR] Error deleting: {e}")
    else:
        print(f"\nNo corrupted images found in {directory}")
    
    return len(corrupted)

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Clean up corrupted image files")
    parser.add_argument("directory", type=str, help="Directory to clean up")
    parser.add_argument("--dry-run", action="store_true", help="Show what would be deleted without deleting")
    
    args = parser.parse_args()
    
    directory = Path(args.directory)
    if not directory.exists():
        print(f"Error: Directory does not exist: {directory}")
        sys.exit(1)
    
    if args.dry_run:
        print("DRY RUN MODE - No files will be deleted")
    
    count = cleanup_directory(directory, dry_run=args.dry_run)
    
    if not args.dry_run and count > 0:
        print(f"\n[SUCCESS] Cleaned up {count} corrupted image file(s)")
    elif args.dry_run:
        print(f"\nWould clean up {count} corrupted image file(s)")

