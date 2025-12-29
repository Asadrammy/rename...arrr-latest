import React, { useState, useEffect } from 'react';
import './RecentFilesDialog.css';

const STORAGE_KEY = 'renamearrr_recent_files';
const MAX_RECENT_FILES = 20;

function RecentFilesDialog({ isOpen, onClose, onLoadFiles }) {
  const [recentFiles, setRecentFiles] = useState([]);

  useEffect(() => {
    if (isOpen) {
      loadRecentFiles();
    }
  }, [isOpen]);

  const loadRecentFiles = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      console.log('loadRecentFiles: Loading from localStorage, stored:', stored);
      if (stored) {
        const parsed = JSON.parse(stored);
        const files = Array.isArray(parsed) ? parsed : [];
        console.log('loadRecentFiles: Loaded', files.length, 'recent file entries');
        setRecentFiles(files);
      } else {
        console.log('loadRecentFiles: No stored data found');
        setRecentFiles([]);
      }
    } catch (err) {
      console.error('Error loading recent files:', err);
      setRecentFiles([]);
    }
  };

  const handleLoad = (fileEntry) => {
    if (onLoadFiles) {
      onLoadFiles(fileEntry.files);
    }
    onClose();
  };

  const handleRemove = (index) => {
    const updated = recentFiles.filter((_, i) => i !== index);
    setRecentFiles(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error('Error saving recent files:', err);
    }
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all recent files?')) {
      setRecentFiles([]);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (err) {
        console.error('Error clearing recent files:', err);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="recent-files-dialog-overlay" onClick={onClose}>
      <div className="recent-files-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="recent-files-dialog-header">
          <h2>Load Recent Files</h2>
          <button className="recent-files-dialog-close" onClick={onClose}>×</button>
        </div>
        <div className="recent-files-dialog-content">
          {recentFiles.length === 0 ? (
            <div className="recent-files-empty">
              <p>No recent files found.</p>
              <p className="recent-files-empty-hint">Files you load will appear here.</p>
            </div>
          ) : (
            <>
              <div className="recent-files-list">
                {recentFiles.map((entry, index) => (
                  <div key={index} className="recent-files-item">
                    <div className="recent-files-item-info">
                      <div className="recent-files-item-title">
                        {entry.name || `Files (${entry.files?.length || 0})`}
                      </div>
                      <div className="recent-files-item-details">
                        <span className="recent-files-item-count">
                          {entry.files?.length || 0} file(s)
                        </span>
                        {entry.timestamp && (
                          <span className="recent-files-item-time">
                            {new Date(entry.timestamp).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="recent-files-item-actions">
                      <button
                        className="recent-files-btn recent-files-btn-load"
                        onClick={() => handleLoad(entry)}
                        title="Load these files"
                      >
                        Load
                      </button>
                      <button
                        className="recent-files-btn recent-files-btn-remove"
                        onClick={() => handleRemove(index)}
                        title="Remove from list"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="recent-files-dialog-footer">
                <button
                  className="recent-files-btn recent-files-btn-clear"
                  onClick={handleClearAll}
                >
                  Clear All
                </button>
                <button
                  className="recent-files-btn recent-files-btn-close"
                  onClick={onClose}
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Utility function to save recent files
export function saveRecentFiles(files) {
  if (!files || files.length === 0) {
    console.log('saveRecentFiles: No files to save');
    return;
  }

  try {
    // Filter out files without valid paths
    const validFiles = files.filter(f => {
      const path = f.path || f.file_path;
      return path && path.trim() !== '';
    });

    if (validFiles.length === 0) {
      console.log('saveRecentFiles: No files with valid paths to save');
      return;
    }

    const stored = localStorage.getItem(STORAGE_KEY);
    let recentFiles = stored ? JSON.parse(stored) : [];
    
    // Create entry for this set of files
    const entry = {
      name: validFiles.length === 1 
        ? validFiles[0].name || validFiles[0].file_name || 'Unknown'
        : `${validFiles.length} files`,
      files: validFiles.map(f => ({
        name: f.name || f.file_name || 'Unknown',
        path: f.path || f.file_path || '',
        original_name: f.original_name || f.name || f.file_name || 'Unknown'
      })),
      timestamp: new Date().toISOString()
    };

    console.log('saveRecentFiles: Saving entry:', entry);

    // Remove duplicates (same file paths)
    const filePaths = new Set(entry.files.map(f => f.path).filter(p => p));
    recentFiles = recentFiles.filter(existingEntry => {
      const entryPaths = existingEntry.files?.map(f => f.path).filter(p => p) || [];
      return !entryPaths.some(path => filePaths.has(path));
    });

    // Add new entry at the beginning
    recentFiles.unshift(entry);

    // Limit to MAX_RECENT_FILES
    recentFiles = recentFiles.slice(0, MAX_RECENT_FILES);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(recentFiles));
    console.log('saveRecentFiles: Saved successfully. Total entries:', recentFiles.length);
  } catch (err) {
    console.error('Error saving recent files:', err);
  }
}

export default RecentFilesDialog;

