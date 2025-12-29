import React, { useState } from 'react';
import './FileSelector.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function FileSelector({ onFilesSelected }) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    
    // In Electron, check if we have file paths in dataTransfer
    // Electron's drag-and-drop provides full paths
    if (files.length > 0 && files[0].path) {
      // Files already have path property in Electron
      handleFiles(files);
    } else {
      // Fallback for web browsers
      handleFiles(files);
    }
  };

  const handleFileInput = async (e) => {
    e.preventDefault();
    
    // Check if we're in Electron and use native dialog
    if (window.electronAPI && window.electronAPI.isElectron) {
      try {
        const result = await window.electronAPI.showOpenDialog({
          properties: ['openFile', 'multiSelections'],
          filters: [
            { name: 'Media Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpg', 'mpeg', 'ts', 'm2ts', 'mp3', 'flac', 'wav', 'aac', 'ogg', 'm4a', 'wma', 'opus'] },
            { name: 'All Files', extensions: ['*'] }
          ]
        });
        
        if (!result.canceled && result.filePaths.length > 0) {
          const fileList = result.filePaths.map(filePath => {
            // Extract filename from path (works on both Windows and Unix)
            const fileName = filePath.split(/[/\\]/).pop();
            return {
              name: fileName,
              size: 0, // We don't have size from dialog
              path: filePath
            };
          });
          setSelectedFiles(fileList);
          if (onFilesSelected) {
            onFilesSelected(fileList);
          }
        }
        return;
      } catch (err) {
        console.error('Error using Electron dialog:', err);
        alert(`Error opening file dialog: ${err.message}`);
      }
    } else {
      // Fallback: Create a hidden file input for web browsers
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = true;
      input.accept = 'video/*,audio/*';
      input.onchange = (event) => {
        const files = Array.from(event.target.files);
        handleFiles(files);
      };
      input.click();
    }
  };

  const handleFiles = async (files) => {
    // Filter for media files
    const mediaFiles = files.filter(file => {
      const ext = file.name.toLowerCase().split('.').pop();
      const videoExts = ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpg', 'mpeg', 'ts', 'm2ts'];
      const audioExts = ['mp3', 'flac', 'wav', 'aac', 'ogg', 'm4a', 'wma', 'opus'];
      return videoExts.includes(ext) || audioExts.includes(ext);
    });

    if (mediaFiles.length === 0) {
      alert('Please select media files (video or audio)');
      return;
    }

    // For Electron, file.path should contain the full path
    // For web browsers, we'll need to handle differently
    const fileList = mediaFiles.map(file => {
      let filePath = file.path || file.webkitRelativePath || file.name;
      
      // In Electron, file.path should be a full path
      // If it's just a filename, warn the user
      if (window.electronAPI && window.electronAPI.isElectron) {
        if (!filePath.includes('\\') && !filePath.includes('/') && filePath === file.name) {
          console.warn(`File ${file.name} doesn't have a full path. This may cause issues.`);
          alert(`Warning: File "${file.name}" doesn't have a full path. Please use the "Browse Files" button instead of drag-and-drop for better compatibility.`);
        }
      }
      
      return {
        name: file.name,
        size: file.size,
        path: filePath
      };
    });

    console.log('Files selected:', fileList);
    setSelectedFiles(fileList);
    if (onFilesSelected) {
      onFilesSelected(fileList);
    }
  };

  const removeFile = (index) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    if (onFilesSelected) {
      onFilesSelected(newFiles);
    }
  };

  return (
    <div className="file-selector">
      <div
        className={`drop-zone ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="drop-zone-content">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
          <p className="drop-zone-text">
            {isDragging ? 'Drop files here' : 'Drag & drop files here'}
          </p>
          <p className="drop-zone-subtext">or</p>
          <button
            type="button"
            className="file-input-label"
            onClick={handleFileInput}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, font: 'inherit', color: 'inherit' }}
          >
            Browse Files
          </button>
        </div>
      </div>

      {selectedFiles.length > 0 && (
        <div className="selected-files">
          <h3>Selected Files ({selectedFiles.length})</h3>
          <div className="file-list">
            {selectedFiles.map((file, index) => (
              <div key={index} className="file-item">
                <span className="file-name">{file.name}</span>
                <span className="file-size">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </span>
                <button
                  className="remove-btn"
                  onClick={() => removeFile(index)}
                  title="Remove"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default FileSelector;

