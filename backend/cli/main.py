#!/usr/bin/env python3
"""
Command-line interface for Rename...arrr
"""

import argparse
import sys
import json
from pathlib import Path
from typing import List, Optional

# Add backend to path
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

import requests
from utils.logger import logger


class RenameArrrCLI:
    """CLI client for Rename...arrr API"""
    
    def __init__(self, base_url: str = "http://127.0.0.1:8000"):
        self.base_url = base_url
        self.session = requests.Session()
    
    def _request(self, method: str, endpoint: str, **kwargs):
        """Make API request"""
        url = f"{self.base_url}{endpoint}"
        try:
            response = self.session.request(method, url, **kwargs)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.ConnectionError:
            print(f"Error: Cannot connect to backend at {self.base_url}")
            print("Make sure the backend server is running.")
            sys.exit(1)
        except requests.exceptions.HTTPError as e:
            print(f"Error: {e}")
            if e.response:
                try:
                    error_data = e.response.json()
                    print(f"Details: {error_data.get('detail', 'Unknown error')}")
                except:
                    print(f"Response: {e.response.text}")
            sys.exit(1)
        except Exception as e:
            print(f"Error: {e}")
            sys.exit(1)
    
    def identify(self, file_paths: List[str], output_format: str = "json"):
        """Identify files"""
        results = self._request("POST", "/api/files/identify/batch", json=file_paths)
        
        if output_format == "json":
            print(json.dumps(results, indent=2))
        else:
            for result in results:
                if "error" in result:
                    print(f"✗ {result['file_path']}: {result['error']}")
                else:
                    parsed = result.get("parsed_info", {})
                    print(f"✓ {result['file_path']}")
                    print(f"  Type: {result.get('media_type', 'unknown')}")
                    if parsed.get("title"):
                        print(f"  Title: {parsed['title']}")
                    if parsed.get("year"):
                        print(f"  Year: {parsed['year']}")
                    if parsed.get("season"):
                        print(f"  Season: {parsed['season']}")
                    if parsed.get("episode"):
                        print(f"  Episode: {parsed['episode']}")
                    print()
    
    def rename(self, file_paths: List[str], format_string: Optional[str] = None, 
               dry_run: bool = True, output_format: str = "text"):
        """Rename files"""
        # First identify files
        file_infos = self._request("POST", "/api/files/identify/batch", json=file_paths)
        
        # Generate names
        operations = []
        for file_info in file_infos:
            if "error" in file_info:
                continue
            
            name_result = self._request(
                "POST",
                "/api/files/generate-name",
                json={
                    "file_info": file_info,
                    "format_string": format_string,
                    "media_type": file_info.get("media_type")
                }
            )
            
            operations.append({
                "original_path": file_info["file_path"],
                "new_name": name_result["new_name"],
                "target_dir": None
            })
        
        if not operations:
            print("No files to rename.")
            return
        
        # Perform rename
        result = self._request(
            "POST",
            f"/api/files/rename/batch?dry_run={dry_run}",
            json={"operations": operations, "stop_on_error": False}
        )
        
        if output_format == "json":
            print(json.dumps(result, indent=2))
        else:
            summary = result.get("summary", {})
            print(f"\nSummary:")
            print(f"  Total: {summary.get('total', 0)}")
            print(f"  Successful: {summary.get('successful', 0)}")
            print(f"  Failed: {summary.get('failed', 0)}")
            print(f"  Success Rate: {summary.get('success_rate', 0):.1f}%")
            
            if dry_run:
                print("\n[DRY RUN] No files were actually renamed.")
            else:
                print("\nFiles renamed successfully!")
    
    def fetch_metadata(self, file_paths: List[str], output_format: str = "json"):
        """Fetch metadata for files"""
        # First identify files
        file_infos = self._request("POST", "/api/files/identify/batch", json=file_paths)
        
        # Fetch metadata
        results = self._request(
            "POST",
            "/api/metadata/fetch/batch",
            json={"file_infos": file_infos, "use_cache": True}
        )
        
        if output_format == "json":
            print(json.dumps(results, indent=2))
        else:
            for result in results:
                file_info = result.get("file_info", {})
                metadata = result.get("metadata")
                
                print(f"\n{file_info.get('file_path', 'Unknown')}")
                if metadata:
                    print(f"  Title: {metadata.get('title', 'N/A')}")
                    print(f"  Year: {metadata.get('year', 'N/A')}")
                    print(f"  Rating: {metadata.get('rating', 'N/A')}")
                    print(f"  Source: {metadata.get('source', 'N/A')}")
                else:
                    print("  No metadata found")
    
    def generate_nfo(self, file_paths: List[str], format: str = "kodi", output_format: str = "text"):
        """Generate NFO files"""
        # First identify and fetch metadata
        file_infos = self._request("POST", "/api/files/identify/batch", json=file_paths)
        
        results = []
        for file_info in file_infos:
            if "error" in file_info:
                continue
            
            # Fetch metadata
            metadata_result = self._request(
                "POST",
                "/api/metadata/fetch",
                json={"file_info": file_info, "use_cache": True}
            )
            
            if not metadata_result.get("metadata"):
                print(f"Warning: No metadata for {file_info['file_path']}")
                continue
            
            metadata = metadata_result["metadata"]
            nfo_path = str(Path(file_info["file_path"]).with_suffix(".nfo"))
            
            # Generate NFO
            nfo_result = self._request(
                "POST",
                "/api/nfo/generate",
                json={
                    "metadata": metadata,
                    "output_path": nfo_path,
                    "format": format
                }
            )
            
            results.append(nfo_result)
        
        if output_format == "json":
            print(json.dumps(results, indent=2))
        else:
            print(f"Generated {len(results)} NFO files")
            for result in results:
                print(f"  ✓ {result.get('output_path')}")


def main():
    parser = argparse.ArgumentParser(
        description="Rename...arrr - Media file renaming and organization tool",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Identify files
  renamearrr identify file1.mkv file2.mkv

  # Preview rename (dry run)
  renamearrr rename file1.mkv --dry-run

  # Rename files
  renamearrr rename file1.mkv file2.mkv

  # Fetch metadata
  renamearrr fetch-metadata file1.mkv

  # Generate NFO files
  renamearrr generate-nfo file1.mkv --format plex
        """
    )
    
    parser.add_argument(
        "--base-url",
        default="http://127.0.0.1:8000",
        help="Backend API base URL (default: http://127.0.0.1:8000)"
    )
    
    parser.add_argument(
        "--output",
        choices=["text", "json"],
        default="text",
        help="Output format (default: text)"
    )
    
    subparsers = parser.add_subparsers(dest="command", help="Commands")
    
    # Identify command
    identify_parser = subparsers.add_parser("identify", help="Identify media files")
    identify_parser.add_argument("files", nargs="+", help="File paths to identify")
    
    # Rename command
    rename_parser = subparsers.add_parser("rename", help="Rename media files")
    rename_parser.add_argument("files", nargs="+", help="File paths to rename")
    rename_parser.add_argument("--format", help="Custom format string")
    rename_parser.add_argument("--dry-run", action="store_true", help="Preview without renaming")
    rename_parser.add_argument("--execute", action="store_true", help="Actually rename files")
    
    # Fetch metadata command
    fetch_parser = subparsers.add_parser("fetch-metadata", help="Fetch metadata for files")
    fetch_parser.add_argument("files", nargs="+", help="File paths")
    
    # Generate NFO command
    nfo_parser = subparsers.add_parser("generate-nfo", help="Generate NFO files")
    nfo_parser.add_argument("files", nargs="+", help="File paths")
    nfo_parser.add_argument("--format", choices=["kodi", "plex", "emby"], default="kodi", help="NFO format")
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        sys.exit(1)
    
    cli = RenameArrrCLI(base_url=args.base_url)
    
    if args.command == "identify":
        cli.identify(args.files, output_format=args.output)
    
    elif args.command == "rename":
        dry_run = not args.execute
        cli.rename(args.files, format_string=args.format, dry_run=dry_run, output_format=args.output)
    
    elif args.command == "fetch-metadata":
        cli.fetch_metadata(args.files, output_format=args.output)
    
    elif args.command == "generate-nfo":
        cli.generate_nfo(args.files, format=args.format, output_format=args.output)


if __name__ == "__main__":
    main()

