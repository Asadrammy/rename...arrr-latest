"""
Database management for Rename...arrr
Uses SQLite for storing history, cache, and presets
"""

import sqlite3
import json
from pathlib import Path
from datetime import datetime
from typing import Optional, List, Dict, Any


class Database:
    """Manages SQLite database for application data"""
    
    def __init__(self, db_path: Optional[Path] = None):
        if db_path is None:
            db_path = Path.home() / ".renamearrr" / "renamearrr.db"
            db_path.parent.mkdir(exist_ok=True)
        
        self.db_path = db_path
        self.conn = None
        self._init_database()
    
    def _init_database(self):
        """Initialize database with schema"""
        self.conn = sqlite3.connect(str(self.db_path))
        self.conn.row_factory = sqlite3.Row
        
        # Create tables
        self._create_tables()
    
    def _create_tables(self):
        """Create all required tables"""
        cursor = self.conn.cursor()
        
        # Rename history
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS rename_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                original_path TEXT NOT NULL,
                new_path TEXT NOT NULL,
                media_type TEXT,
                operation_type TEXT DEFAULT 'rename',
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                metadata_json TEXT,
                can_undo BOOLEAN DEFAULT 1
            )
        """)
        
        # Media cache
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS media_cache (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                file_path TEXT UNIQUE NOT NULL,
                media_type TEXT,
                title TEXT,
                year INTEGER,
                season INTEGER,
                episode INTEGER,
                metadata_json TEXT,
                file_hash TEXT,
                last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Presets
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS presets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                media_type TEXT,
                format_string TEXT,
                settings_json TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Create indexes
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_history_timestamp 
            ON rename_history(timestamp)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_cache_path 
            ON media_cache(file_path)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_cache_hash 
            ON media_cache(file_hash)
        """)
        
        self.conn.commit()
    
    def add_rename_history(
        self,
        original_path: str,
        new_path: str,
        media_type: Optional[str] = None,
        operation_type: str = "rename",
        metadata: Optional[Dict[str, Any]] = None,
        can_undo: bool = True
    ) -> int:
        """Add a rename operation to history"""
        cursor = self.conn.cursor()
        metadata_json = json.dumps(metadata) if metadata else None
        
        cursor.execute("""
            INSERT INTO rename_history 
            (original_path, new_path, media_type, operation_type, metadata_json, can_undo)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (original_path, new_path, media_type, operation_type, metadata_json, can_undo))
        
        self.conn.commit()
        return cursor.lastrowid
    
    def get_rename_history(
        self,
        limit: int = 100,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Get rename history"""
        cursor = self.conn.cursor()
        cursor.execute("""
            SELECT * FROM rename_history
            ORDER BY timestamp DESC
            LIMIT ? OFFSET ?
        """, (limit, offset))
        
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    
    def get_history_by_id(self, history_id: int) -> Optional[Dict[str, Any]]:
        """Get specific history entry"""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM rename_history WHERE id = ?", (history_id,))
        row = cursor.fetchone()
        return dict(row) if row else None
    
    def cache_media(
        self,
        file_path: str,
        media_type: str,
        title: Optional[str] = None,
        year: Optional[int] = None,
        season: Optional[int] = None,
        episode: Optional[int] = None,
        metadata: Optional[Dict[str, Any]] = None,
        file_hash: Optional[str] = None
    ):
        """Cache media metadata"""
        cursor = self.conn.cursor()
        metadata_json = json.dumps(metadata) if metadata else None
        
        cursor.execute("""
            INSERT OR REPLACE INTO media_cache
            (file_path, media_type, title, year, season, episode, metadata_json, file_hash, last_updated)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        """, (file_path, media_type, title, year, season, episode, metadata_json, file_hash))
        
        self.conn.commit()
    
    def get_cached_media(self, file_path: str) -> Optional[Dict[str, Any]]:
        """Get cached media metadata"""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM media_cache WHERE file_path = ?", (file_path,))
        row = cursor.fetchone()
        return dict(row) if row else None
    
    def get_cached_by_hash(self, file_hash: str) -> Optional[Dict[str, Any]]:
        """Get cached media by file hash"""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM media_cache WHERE file_hash = ?", (file_hash,))
        row = cursor.fetchone()
        return dict(row) if row else None
    
    def save_preset(
        self,
        name: str,
        media_type: str,
        format_string: str,
        settings: Optional[Dict[str, Any]] = None
    ) -> int:
        """Save a naming preset"""
        cursor = self.conn.cursor()
        settings_json = json.dumps(settings) if settings else None
        
        cursor.execute("""
            INSERT OR REPLACE INTO presets
            (name, media_type, format_string, settings_json)
            VALUES (?, ?, ?, ?)
        """, (name, media_type, format_string, settings_json))
        
        self.conn.commit()
        return cursor.lastrowid
    
    def get_presets(self, media_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get all presets, optionally filtered by media type"""
        cursor = self.conn.cursor()
        
        if media_type:
            cursor.execute("""
                SELECT * FROM presets
                WHERE media_type = ? OR media_type IS NULL
                ORDER BY name
            """, (media_type,))
        else:
            cursor.execute("SELECT * FROM presets ORDER BY name")
        
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    
    def get_preset(self, name: str) -> Optional[Dict[str, Any]]:
        """Get a specific preset"""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM presets WHERE name = ?", (name,))
        row = cursor.fetchone()
        return dict(row) if row else None
    
    def delete_preset(self, name: str):
        """Delete a preset"""
        cursor = self.conn.cursor()
        cursor.execute("DELETE FROM presets WHERE name = ?", (name,))
        self.conn.commit()
    
    def close(self):
        """Close database connection"""
        if self.conn:
            self.conn.close()
    
    def __enter__(self):
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()

