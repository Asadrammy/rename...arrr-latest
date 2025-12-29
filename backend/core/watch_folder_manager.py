"""
Watch Folder Manager - Monitors directories for new files and processes them automatically
"""

from pathlib import Path
from typing import Dict, List, Optional, Callable, Any
import threading
import time
import logging

# Try to import watchdog, but make it optional
try:
    from watchdog.observers import Observer
    from watchdog.events import FileSystemEventHandler, FileCreatedEvent, FileMovedEvent
    WATCHDOG_AVAILABLE = True
except ImportError:
    WATCHDOG_AVAILABLE = False
    # Create dummy classes for type hints
    Observer = None
    FileSystemEventHandler = object
    FileCreatedEvent = object
    FileMovedEvent = object

from core.file_identifier import FileIdentifier
from utils.logger import logger


class MediaFileHandler(FileSystemEventHandler):
    """Handler for file system events - detects new media files"""
    
    def __init__(self, callback: Callable[[str], None], extensions: set = None):
        super().__init__()
        self.callback = callback
        self.extensions = extensions or {
            '.mp4', '.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm', '.m4v', 
            '.mpg', '.mpeg', '.ts', '.m2ts', '.mp3', '.flac', '.wav', '.aac', 
            '.ogg', '.m4a', '.wma', '.opus', '.nfo', '.srt', '.ass', '.ssa'
        }
        self.processed_files = set()  # Track files we've already processed
        self.logger = logger
    
    def is_media_file(self, file_path: str) -> bool:
        """Check if file has a media extension"""
        path = Path(file_path)
        return path.suffix.lower() in self.extensions
    
    def on_created(self, event: FileCreatedEvent):
        """Called when a file is created"""
        if not event.is_directory and self.is_media_file(event.src_path):
            # Wait a bit to ensure file is fully written
            time.sleep(1)
            if event.src_path not in self.processed_files:
                self.processed_files.add(event.src_path)
                self.logger.info(f"New file detected: {event.src_path}")
                self.callback(event.src_path)
    
    def on_moved(self, event: FileMovedEvent):
        """Called when a file is moved/renamed"""
        if not event.is_directory and self.is_media_file(event.dest_path):
            # Wait a bit to ensure file is fully written
            time.sleep(1)
            if event.dest_path not in self.processed_files:
                self.processed_files.add(event.dest_path)
                self.logger.info(f"New file moved: {event.dest_path}")
                self.callback(event.dest_path)


class WatchFolderManager:
    """Manages watch folders - monitors directories and processes new files"""
    
    def __init__(self):
        if not WATCHDOG_AVAILABLE:
            raise ImportError(
                "watchdog module is not installed. Please install it with: pip install watchdog>=3.0.0"
            )
        self.observers: Dict[str, Observer] = {}
        self.handlers: Dict[str, MediaFileHandler] = {}
        self.file_identifier = FileIdentifier()
        self.logger = logger
        self.callbacks: Dict[str, Callable] = {}
        self.watch_configs: Dict[str, Dict[str, Any]] = {}
        self.detected_files: List[Dict[str, Any]] = []  # Store detected files
    
    def add_watch_folder(
        self,
        folder_path: str,
        auto_identify: bool = True,
        auto_generate_names: bool = False,
        auto_rename: bool = False,
        preset: str = 'series',
        callback: Optional[Callable] = None
    ) -> bool:
        """
        Add a folder to watch
        
        Args:
            folder_path: Path to the folder to watch
            auto_identify: Automatically identify new files
            auto_generate_names: Automatically generate names after identification
            auto_rename: Automatically rename files after name generation
            preset: Preset to use (series, movies, animes, etc.)
            callback: Optional callback function when files are processed
            
        Returns:
            True if successfully added, False otherwise
        """
        try:
            path = Path(folder_path)
            if not path.exists() or not path.is_dir():
                self.logger.error(f"Invalid watch folder path: {folder_path}")
                return False
            
            # Normalize path
            normalized_path = str(path.resolve())
            
            # Check if already watching
            if normalized_path in self.observers:
                self.logger.warning(f"Already watching folder: {normalized_path}")
                return False
            
            # Create handler with callback
            def process_file(file_path: str):
                """Process a newly detected file"""
                try:
                    self.logger.info(f"Processing new file: {file_path}")
                    
                    # Store config for this watch folder
                    config = self.watch_configs.get(normalized_path, {})
                    
                    # Identify file
                    if config.get('auto_identify', auto_identify):
                        result = self.file_identifier.identify(Path(file_path))
                        self.logger.info(f"Identified file: {file_path} -> {result.get('parsed_info', {}).get('title', 'Unknown')}")
                        
                        # Store detected file info
                        file_info = {
                            'file_path': file_path,
                            'file_name': Path(file_path).name,
                            'detected_at': time.time(),
                            'watch_folder': normalized_path,
                            'action': 'identified',
                            'result': result,
                            'status': 'identified'
                        }
                        self.detected_files.append(file_info)
                        # Keep only last 100 detected files
                        if len(self.detected_files) > 100:
                            self.detected_files = self.detected_files[-100:]
                        
                        # If callback provided, call it with file info
                        if callback:
                            callback(file_info)
                    
                    # Additional processing could be added here
                    # (auto_generate_names, auto_rename, etc.)
                    
                except Exception as e:
                    self.logger.error(f"Error processing file {file_path}: {e}")
            
            handler = MediaFileHandler(process_file)
            observer = Observer()
            observer.schedule(handler, normalized_path, recursive=True)
            observer.start()
            
            self.observers[normalized_path] = observer
            self.handlers[normalized_path] = handler
            self.callbacks[normalized_path] = callback
            self.watch_configs[normalized_path] = {
                'auto_identify': auto_identify,
                'auto_generate_names': auto_generate_names,
                'auto_rename': auto_rename,
                'preset': preset
            }
            
            self.logger.info(f"Started watching folder: {normalized_path}")
            return True
            
        except Exception as e:
            self.logger.error(f"Error adding watch folder {folder_path}: {e}")
            return False
    
    def remove_watch_folder(self, folder_path: str) -> bool:
        """
        Stop watching a folder
        
        Args:
            folder_path: Path to the folder to stop watching
            
        Returns:
            True if successfully removed, False otherwise
        """
        try:
            path = Path(folder_path)
            normalized_path = str(path.resolve())
            
            if normalized_path not in self.observers:
                self.logger.warning(f"Not watching folder: {normalized_path}")
                return False
            
            observer = self.observers[normalized_path]
            observer.stop()
            observer.join(timeout=5)
            
            del self.observers[normalized_path]
            del self.handlers[normalized_path]
            if normalized_path in self.callbacks:
                del self.callbacks[normalized_path]
            if normalized_path in self.watch_configs:
                del self.watch_configs[normalized_path]
            
            self.logger.info(f"Stopped watching folder: {normalized_path}")
            return True
            
        except Exception as e:
            self.logger.error(f"Error removing watch folder {folder_path}: {e}")
            return False
    
    def get_watch_folders(self) -> List[Dict[str, Any]]:
        """
        Get list of currently watched folders
        
        Returns:
            List of watch folder information
        """
        result = []
        for folder_path, config in self.watch_configs.items():
            observer = self.observers.get(folder_path)
            is_alive = observer.is_alive() if observer else False
            
            result.append({
                'folder_path': folder_path,
                'is_watching': is_alive,
                'config': config
            })
        return result
    
    def get_detected_files(self, limit: int = 50) -> List[Dict[str, Any]]:
        """
        Get list of recently detected files
        
        Args:
            limit: Maximum number of files to return
            
        Returns:
            List of detected file information
        """
        return self.detected_files[-limit:] if limit else self.detected_files
    
    def clear_detected_files(self):
        """Clear the list of detected files"""
        self.detected_files = []
    
    def stop_all(self):
        """Stop watching all folders"""
        folders = list(self.observers.keys())
        for folder_path in folders:
            self.remove_watch_folder(folder_path)

