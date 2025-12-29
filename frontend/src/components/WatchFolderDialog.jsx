import React, { useState, useEffect } from 'react';
import './WatchFolderDialog.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

const PRESET_OPTIONS = [
  { value: 'series', label: 'Series' },
  { value: 'movies', label: 'Movies' },
  { value: 'animes', label: 'Animes' },
  { value: 'ebook', label: 'Ebook' },
  { value: 'audiobooks', label: 'Audiobooks' }
];

function WatchFolderDialog({ isOpen, onClose, onFilesDetected }) {
  const [watchFolders, setWatchFolders] = useState([]);
  const [detectedFiles, setDetectedFiles] = useState([]);
  const [newFolderPath, setNewFolderPath] = useState('');
  const [autoIdentify, setAutoIdentify] = useState(true);
  const [autoGenerateNames, setAutoGenerateNames] = useState(false);
  const [autoRename, setAutoRename] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('series');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadWatchFolders();
      loadDetectedFiles();
      // Poll for updates every 5 seconds
      const interval = setInterval(() => {
        loadWatchFolders();
        loadDetectedFiles();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const loadWatchFolders = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/watch/list`);
      if (response.ok) {
        const folders = await response.json();
        setWatchFolders(folders);
        setError(null);
      } else if (response.status === 404) {
        // Route not found - backend might need restart or watchdog not installed
        setError('Watch folder API not available. Please restart the backend server and ensure watchdog is installed.');
        setWatchFolders([]);
      } else {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to load watch folders');
      }
    } catch (err) {
      console.error('Error loading watch folders:', err);
      if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        setError('Cannot connect to backend. Please ensure the backend server is running.');
      } else {
        setError(err.message);
      }
      setWatchFolders([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadDetectedFiles = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/watch/detected-files?limit=50`);
      if (response.ok) {
        const files = await response.json();
        setDetectedFiles(files);
      }
    } catch (err) {
      console.error('Error loading detected files:', err);
      // Don't show error for detected files, just log it
    }
  };

  const handleAddDetectedFiles = async () => {
    if (detectedFiles.length === 0) {
      return;
    }
    
    // Convert detected files to format expected by handleFilesSelected
    const filesToAdd = detectedFiles.map(file => ({
      name: file.file_name || file.file_path?.split(/[/\\]/).pop() || 'Unknown',
      path: file.file_path,
      size: 0,
      status: file.status || 'identified',
      original_name: file.file_name || file.file_path?.split(/[/\\]/).pop() || 'Unknown',
      ...file.result, // Include identification result if available
      file_path: file.file_path
    }));
    
    // Call the callback to add files to main list
    if (onFilesDetected) {
      onFilesDetected(filesToAdd);
    }
  };

  const handleBrowseFolder = async () => {
    if (window.electronAPI && window.electronAPI.isElectron) {
      try {
        const result = await window.electronAPI.showOpenDialog({
          properties: ['openDirectory'],
        });
        
        if (!result.canceled && result.filePaths.length > 0) {
          setNewFolderPath(result.filePaths[0]);
        }
      } catch (err) {
        console.error('Error opening folder dialog:', err);
        alert(`Error opening folder dialog: ${err.message}`);
      }
    } else {
      // Fallback: prompt for path
      const path = prompt('Enter folder path to watch:');
      if (path) {
        setNewFolderPath(path);
      }
    }
  };

  const handleAddFolder = async () => {
    if (!newFolderPath.trim()) {
      alert('Please enter or select a folder path');
      return;
    }

    try {
      setIsAdding(true);
      setError(null);
      
      const response = await fetch(`${API_BASE_URL}/api/watch/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          folder_path: newFolderPath.trim(),
          auto_identify: autoIdentify,
          auto_generate_names: autoGenerateNames,
          auto_rename: autoRename,
          preset: selectedPreset
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      const result = await response.json();
      alert(`Successfully added watch folder: ${result.folder_path}`);
      
      // Reset form
      setNewFolderPath('');
      setAutoIdentify(true);
      setAutoGenerateNames(false);
      setAutoRename(false);
      setSelectedPreset('series');
      
      // Reload list
      await loadWatchFolders();
    } catch (err) {
      console.error('Error adding watch folder:', err);
      setError(err.message);
      alert(`Error adding watch folder: ${err.message}`);
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveFolder = async (folderPath) => {
    if (!confirm(`Stop watching folder: ${folderPath}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/watch/remove`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          folder_path: folderPath
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      await loadWatchFolders();
    } catch (err) {
      console.error('Error removing watch folder:', err);
      alert(`Error removing watch folder: ${err.message}`);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="watch-folder-dialog-overlay" onClick={onClose}>
      <div className="watch-folder-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="watch-folder-dialog-header">
          <h2>Watch Folders</h2>
          <button className="watch-folder-dialog-close" onClick={onClose}>×</button>
        </div>
        
        <div className="watch-folder-dialog-content">
          <div className="watch-folder-info">
            <p>Monitor folders for new media files and automatically process them.</p>
            {error && (
              <div className="watch-folder-error">
                ⚠️ {error}
              </div>
            )}
          </div>

          {/* Add New Watch Folder Section */}
          <div className="watch-folder-add-section">
            <h3>Add Watch Folder</h3>
            <div className="watch-folder-form">
              <div className="watch-folder-form-row">
                <label>Folder Path:</label>
                <div className="watch-folder-path-input">
                  <input
                    type="text"
                    value={newFolderPath}
                    onChange={(e) => setNewFolderPath(e.target.value)}
                    placeholder="e.g. D:\Downloads\Media"
                    className="watch-folder-path-field"
                  />
                  <button
                    type="button"
                    onClick={handleBrowseFolder}
                    className="watch-folder-browse-btn"
                    title="Browse for folder"
                  >
                    📁
                  </button>
                </div>
              </div>

              <div className="watch-folder-form-row">
                <label>Preset:</label>
                <select
                  value={selectedPreset}
                  onChange={(e) => setSelectedPreset(e.target.value)}
                  className="watch-folder-preset-select"
                >
                  {PRESET_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="watch-folder-options">
                <label className="watch-folder-checkbox">
                  <input
                    type="checkbox"
                    checked={autoIdentify}
                    onChange={(e) => setAutoIdentify(e.target.checked)}
                  />
                  <span>Auto Identify</span>
                </label>
                <label className="watch-folder-checkbox">
                  <input
                    type="checkbox"
                    checked={autoGenerateNames}
                    onChange={(e) => setAutoGenerateNames(e.target.checked)}
                    disabled={!autoIdentify}
                  />
                  <span>Auto Generate Names</span>
                </label>
                <label className="watch-folder-checkbox">
                  <input
                    type="checkbox"
                    checked={autoRename}
                    onChange={(e) => setAutoRename(e.target.checked)}
                    disabled={!autoGenerateNames}
                  />
                  <span>Auto Rename</span>
                </label>
              </div>

              <button
                onClick={handleAddFolder}
                disabled={isAdding || !newFolderPath.trim()}
                className="watch-folder-add-btn"
              >
                {isAdding ? 'Adding...' : 'Add Watch Folder'}
              </button>
            </div>
          </div>

          {/* Detected Files Section */}
          {detectedFiles.length > 0 && (
            <div className="watch-folder-detected-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3>Detected Files ({detectedFiles.length})</h3>
                <button
                  onClick={handleAddDetectedFiles}
                  className="watch-folder-add-detected-btn"
                  title="Add detected files to main file list"
                >
                  Add to File List
                </button>
              </div>
              <div className="watch-folder-detected-list">
                {detectedFiles.slice().reverse().map((file, index) => (
                  <div key={index} className="watch-folder-detected-item">
                    <div className="watch-folder-detected-info">
                      <div className="watch-folder-detected-name">{file.file_name || file.file_path?.split(/[/\\]/).pop()}</div>
                      <div className="watch-folder-detected-path">{file.file_path}</div>
                      {file.result?.parsed_info?.title && (
                        <div className="watch-folder-detected-title">
                          Identified: {file.result.parsed_info.title}
                        </div>
                      )}
                    </div>
                    <div className="watch-folder-detected-time">
                      {new Date(file.detected_at * 1000).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Watch Folders List */}
          <div className="watch-folder-list-section">
            <h3>Active Watch Folders ({watchFolders.length})</h3>
            {isLoading && watchFolders.length === 0 ? (
              <div className="watch-folder-loading">Loading...</div>
            ) : watchFolders.length === 0 ? (
              <div className="watch-folder-empty">
                <p>No watch folders configured.</p>
                <p className="watch-folder-empty-hint">Add a folder above to start monitoring for new files.</p>
              </div>
            ) : (
              <div className="watch-folder-list">
                {watchFolders.map((folder, index) => (
                  <div key={index} className="watch-folder-item">
                    <div className="watch-folder-item-info">
                      <div className="watch-folder-item-path">
                        <span className="watch-folder-status-indicator" 
                              style={{ color: folder.is_watching ? '#4CAF50' : '#f44336' }}>
                          {folder.is_watching ? '●' : '○'}
                        </span>
                        <span className="watch-folder-path-text">{folder.folder_path}</span>
                      </div>
                      <div className="watch-folder-item-config">
                        <span className="watch-folder-config-badge">
                          Preset: {folder.config?.preset || 'series'}
                        </span>
                        {folder.config?.auto_identify && (
                          <span className="watch-folder-config-badge">Auto Identify</span>
                        )}
                        {folder.config?.auto_generate_names && (
                          <span className="watch-folder-config-badge">Auto Generate</span>
                        )}
                        {folder.config?.auto_rename && (
                          <span className="watch-folder-config-badge">Auto Rename</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveFolder(folder.folder_path)}
                      className="watch-folder-remove-btn"
                      title="Stop watching this folder"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="watch-folder-dialog-footer">
          <button
            className="watch-folder-btn watch-folder-btn-close"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default WatchFolderDialog;

