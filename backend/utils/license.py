"""
Simple offline license system for Rename...arrr
Free version: 50 renames / 10 tasks per month
Full version: Unlimited renames and tasks (requires license file)
"""

import json
import os
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional, Tuple


class LicenseManager:
    """Manages license validation and usage tracking"""
    
    def __init__(self):
        self.app_dir = Path(__file__).parent.parent
        self.license_file = self.app_dir / "license.arrr"
        self.usage_file = Path.home() / ".renamearrr" / "usage.json"
        self.usage_file.parent.mkdir(exist_ok=True)
        
        self.free_rename_limit = 50  # Free renames per month
        self.free_task_limit = 10    # Free tasks per month
        self.is_licensed = self._check_license()
        self.usage_data = self._load_usage()
    
    def _check_license(self) -> bool:
        """Check if valid license file exists"""
        if self.license_file.exists():
            try:
                # Simple license file check
                # In production, this would verify cryptographic signature
                with open(self.license_file, 'r', encoding='utf-8') as f:
                    license_data = f.read().strip()
                    # Basic validation (can be enhanced)
                    return len(license_data) > 0
            except Exception:
                return False
        return False
    
    def _load_usage(self) -> dict:
        """Load usage tracking data"""
        if self.usage_file.exists():
            try:
                with open(self.usage_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except Exception:
                pass
        
        # Initialize with current month
        current_month = datetime.now().strftime("%Y-%m")
        return {
            "month": current_month,
            "renames": 0,
            "tasks": 0
        }
    
    def _save_usage(self):
        """Save usage tracking data"""
        try:
            with open(self.usage_file, 'w', encoding='utf-8') as f:
                json.dump(self.usage_data, f, indent=2)
        except Exception as e:
            print(f"Error saving usage: {e}")
    
    def can_rename(self) -> Tuple[bool, str]:
        """
        Check if user can perform rename operation
        Returns: (can_rename: bool, message: str)
        """
        if self.is_licensed:
            return True, "Licensed version - unlimited renames"
        
        # Check if we're in a new month
        current_month = datetime.now().strftime("%Y-%m")
        if self.usage_data.get("month") != current_month:
            self.usage_data = {
                "month": current_month,
                "renames": 0,
                "tasks": 0
            }
        
        count = self.usage_data.get("renames", 0)
        if count >= self.free_rename_limit:
            return False, f"Free limit reached ({self.free_rename_limit} renames/month). Please purchase a license."
        
        return True, f"Free version: {count}/{self.free_rename_limit} renames used this month"
    
    def can_perform_task(self) -> Tuple[bool, str]:
        """
        Check if user can perform a task operation
        Tasks include: library scan, batch metadata fetch, batch NFO generation, batch image download
        
        Returns: (can_perform: bool, message: str)
        """
        if self.is_licensed:
            return True, "Licensed version - unlimited tasks"
        
        # Check if we're in a new month
        current_month = datetime.now().strftime("%Y-%m")
        if self.usage_data.get("month") != current_month:
            self.usage_data = {
                "month": current_month,
                "renames": 0,
                "tasks": 0
            }
        
        count = self.usage_data.get("tasks", 0)
        if count >= self.free_task_limit:
            return False, f"Free limit reached ({self.free_task_limit} tasks/month). Please purchase a license."
        
        return True, f"Free version: {count}/{self.free_task_limit} tasks used this month"
    
    def record_rename(self):
        """Record a rename operation"""
        if self.is_licensed:
            return  # No tracking needed for licensed version
        
        current_month = datetime.now().strftime("%Y-%m")
        if self.usage_data.get("month") != current_month:
            self.usage_data = {
                "month": current_month,
                "renames": 0,
                "tasks": 0
            }
        
        self.usage_data["renames"] = self.usage_data.get("renames", 0) + 1
        self._save_usage()
    
    def record_task(self):
        """Record a task operation"""
        if self.is_licensed:
            return  # No tracking needed for licensed version
        
        current_month = datetime.now().strftime("%Y-%m")
        if self.usage_data.get("month") != current_month:
            self.usage_data = {
                "month": current_month,
                "renames": 0,
                "tasks": 0
            }
        
        self.usage_data["tasks"] = self.usage_data.get("tasks", 0) + 1
        self._save_usage()
    
    def get_usage_info(self) -> dict:
        """Get current usage information"""
        if self.is_licensed:
            return {
                "licensed": True,
                "message": "Licensed version - unlimited renames and tasks"
            }
        
        current_month = datetime.now().strftime("%Y-%m")
        if self.usage_data.get("month") != current_month:
            renames = 0
            tasks = 0
        else:
            renames = self.usage_data.get("renames", 0)
            tasks = self.usage_data.get("tasks", 0)
        
        return {
            "licensed": False,
            "month": current_month,
            "renames": {
                "count": renames,
                "limit": self.free_rename_limit,
                "remaining": max(0, self.free_rename_limit - renames)
            },
            "tasks": {
                "count": tasks,
                "limit": self.free_task_limit,
                "remaining": max(0, self.free_task_limit - tasks)
            },
            "message": f"Free version: {renames}/{self.free_rename_limit} renames, {tasks}/{self.free_task_limit} tasks used this month"
        }

