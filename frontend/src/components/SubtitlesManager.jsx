import React, { useState, useEffect } from 'react';
import './SubtitlesManager.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function SubtitlesManager({ files, selectedIndex, onFileClick }) {
  const [subtitles, setSubtitles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState(null);
  const [selectedSubtitles, setSelectedSubtitles] = useState(new Set());
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'details'
  const [renameDialog, setRenameDialog] = useState(null); // { isOpen: bool, subtitlePath: string, currentName: string }
  const [confirmDialog, setConfirmDialog] = useState(null); // { isOpen: bool, message: string, onConfirm: function }

  useEffect(() => {
    if (selectedIndex !== null && files && files[selectedIndex]) {
      const file = files[selectedIndex];
      setSelectedFile(file);
      setError(null);
      const filePath = file.file_path || file.path || file.file_name;
      if (filePath) {
        loadSubtitles(filePath);
      } else {
        setSubtitles([]);
        setError('No file path available');
      }
    } else {
      setSelectedFile(null);
      setSubtitles([]);
      setError(null);
      setSelectedSubtitles(new Set());
    }
  }, [selectedIndex, files]);

  const loadSubtitles = async (filePath) => {
    setLoading(true);
    setError(null);
    try {
      const encodedPath = encodeURIComponent(filePath);
      const response = await fetch(`${API_BASE_URL}/api/subtitles/find?file_path=${encodedPath}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Subtitles data:', data);
        console.log('Subtitles array:', data.subtitles);
        if (data.subtitles && data.subtitles.length > 0) {
          console.log('First subtitle:', data.subtitles[0]);
        }
        setSubtitles(data.subtitles || []);
        setSelectedSubtitles(new Set());
      } else {
        const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        setError(errorData.detail || 'Failed to load subtitles');
        setSubtitles([]);
      }
    } catch (err) {
      console.error('Error loading subtitles:', err);
      setError(`Error loading subtitles: ${err.message}`);
      setSubtitles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRenameSubtitle = async (subtitlePath, newName) => {
    if (!newName || newName.trim() === '') return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/subtitles/rename`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subtitle_path: subtitlePath,
          new_name: newName.trim(),
          dry_run: false
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // Reload subtitles
        if (selectedFile) {
          const filePath = selectedFile.file_path || selectedFile.path || selectedFile.file_name;
          if (filePath) {
            await loadSubtitles(filePath);
          }
        }
        setRenameDialog(null);
      } else {
        const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        alert(`Error renaming subtitle: ${errorData.detail || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Error renaming subtitle:', err);
      alert(`Error renaming subtitle: ${err.message}`);
    }
  };

  const handleRenameAllSubtitles = async () => {
    if (!selectedFile) return;
    
    const mediaName = selectedFile.original_name || selectedFile.name || 'Unknown';
    const baseName = mediaName.replace(/\.[^/.]+$/, ''); // Remove extension
    
    // Show confirmation dialog
    setConfirmDialog({
      isOpen: true,
      message: `Rename all subtitles to match "${baseName}"?`,
      onConfirm: async () => {
        try {
          const filePath = selectedFile.file_path || selectedFile.path || selectedFile.file_name;
          const params = new URLSearchParams({
            media_file_path: filePath,
            new_media_name: baseName,
            dry_run: 'false'
          });
          const response = await fetch(`${API_BASE_URL}/api/subtitles/rename-for-media?${params.toString()}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          });

          if (response.ok) {
            const results = await response.json();
            const successCount = results.filter(r => r.success).length;
            alert(`Renamed ${successCount} of ${results.length} subtitle(s)`);
            // Reload subtitles
            if (filePath) {
              await loadSubtitles(filePath);
            }
          } else {
            const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
            let errorMessage = 'Unknown error';
            if (errorData.detail) {
              if (Array.isArray(errorData.detail)) {
                errorMessage = errorData.detail.map(err => err.msg || JSON.stringify(err)).join(', ');
              } else if (typeof errorData.detail === 'string') {
                errorMessage = errorData.detail;
              } else {
                errorMessage = JSON.stringify(errorData.detail);
              }
            }
            alert(`Error renaming subtitles: ${errorMessage}`);
          }
        } catch (err) {
          console.error('Error renaming subtitles:', err);
          alert(`Error renaming subtitles: ${err.message}`);
        }
        setConfirmDialog(null);
      }
    });
  };

  const toggleSubtitleSelection = (index) => {
    const newSelection = new Set(selectedSubtitles);
    if (newSelection.has(index)) {
      newSelection.delete(index);
    } else {
      newSelection.add(index);
    }
    setSelectedSubtitles(newSelection);
  };

  const formatFileSize = (bytes) => {
    if (bytes === null || bytes === undefined) return 'Unknown';
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const getLanguageName = (code) => {
    if (!code) return 'Not detected';
    const languages = {
      'en': 'English', 'eng': 'English',
      'fr': 'French', 'fre': 'French',
      'de': 'German', 'ger': 'German',
      'es': 'Spanish', 'spa': 'Spanish',
      'ja': 'Japanese', 'jpn': 'Japanese',
      'zh': 'Chinese', 'chi': 'Chinese',
      'it': 'Italian', 'ita': 'Italian',
      'pt': 'Portuguese', 'por': 'Portuguese',
      'ru': 'Russian', 'rus': 'Russian',
      'ko': 'Korean', 'kor': 'Korean'
    };
    return languages[code?.toLowerCase()] || code || 'Not detected';
  };

  // File browser view when no file is selected
  if (!selectedFile) {
    return (
      <div className="subtitles-manager">
        <div className="subtitles-header">
          <h2>Subtitles Manager</h2>
          <div className="subtitles-header-actions">
            <span className="file-count">{files?.length || 0} files</span>
          </div>
        </div>

        <div className="subtitles-content">
          {!files || files.length === 0 ? (
            <div className="subtitles-placeholder">
              <p>No files loaded</p>
              <p className="hint">Load files from the Rename tab or select files to manage subtitles.</p>
            </div>
          ) : (
            <div className="subtitles-file-browser">
              <div className="file-browser-header">
                <h3>Select a media file to manage subtitles</h3>
                <p className="hint">Click on a file below to view and manage its subtitle files</p>
              </div>
              <div className="file-browser-list">
                {files.map((file, index) => {
                  const filePath = file.file_path || file.path || file.file_name;
                  const fileName = file.original_name || file.name || file.file_name || 'Unknown';
                  const isSelected = index === selectedIndex;
                  
                  return (
                    <div
                      key={index}
                      className={`file-browser-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => onFileClick && onFileClick(index)}
                    >
                      <div className="file-browser-item-icon">📄</div>
                      <div className="file-browser-item-info">
                        <div className="file-browser-item-name">{fileName}</div>
                        {file.media_type && (
                          <div className="file-browser-item-type">{file.media_type}</div>
                        )}
                        {filePath && (
                          <div className="file-browser-item-path">{filePath}</div>
                        )}
                      </div>
                      {isSelected && <div className="file-browser-item-check">✓</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Subtitle details view when file is selected
  return (
    <div className="subtitles-manager">
      <div className="subtitles-header">
        <div className="subtitles-header-left">
          <h2>Subtitles Manager</h2>
          <div className="selected-file-info">
            <span className="file-name">{selectedFile.original_name || selectedFile.name || 'Unknown'}</span>
            {selectedFile.file_path && (
              <span className="file-path">{selectedFile.file_path}</span>
            )}
          </div>
        </div>
        <div className="subtitles-header-actions">
          {subtitles.length > 0 && (
            <button
              className="btn btn-primary btn-small"
              onClick={handleRenameAllSubtitles}
              title="Rename all subtitles to match media file"
            >
              Rename All
            </button>
          )}
          <button
            className="btn btn-secondary btn-small"
            onClick={() => onFileClick && onFileClick(null)}
            title="Back to file list"
          >
            Back
          </button>
        </div>
      </div>

      <div className="subtitles-content">
        {loading ? (
          <div className="subtitles-loading">
            <div className="loading-spinner"></div>
            <p>Loading subtitles...</p>
          </div>
        ) : error ? (
          <div className="subtitles-error">
            <p className="error-message">⚠️ {error}</p>
            <button
              className="btn btn-primary btn-small"
              onClick={() => {
                const filePath = selectedFile.file_path || selectedFile.path || selectedFile.file_name;
                if (filePath) {
                  loadSubtitles(filePath);
                }
              }}
            >
              Retry
            </button>
          </div>
      ) : subtitles.length === 0 ? (
        <div className="subtitles-empty">
          <p>No subtitles found for this file.</p>
          <p className="hint">
            Subtitles are typically located in the same directory as the media file.
            <br />
            Supported formats: .srt, .ass, .ssa, .vtt, .sub, .idx
            <br />
            <br />
            <strong>Tip:</strong> Subtitle files should have the same name as the media file (with or without language codes like .en, .eng, etc.)
          </p>
        </div>
        ) : (
          <div className="subtitles-list-container">
            <div className="subtitles-list-header">
              <div className="subtitles-count">
                Found {subtitles.length} subtitle file{subtitles.length !== 1 ? 's' : ''}
              </div>
              <div className="view-mode-toggle">
                <button
                  className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                  title="List view"
                >
                  ☰ List
                </button>
                <button
                  className={`view-mode-btn ${viewMode === 'details' ? 'active' : ''}`}
                  onClick={() => setViewMode('details')}
                  title="Details view"
                >
                  ⚙️ Details
                </button>
              </div>
            </div>
            
            {viewMode === 'list' ? (
              <div className="subtitles-list">
                <table className="subtitles-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>
                        <input
                          type="checkbox"
                          checked={selectedSubtitles.size === subtitles.length && subtitles.length > 0}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSubtitles(new Set(subtitles.map((_, i) => i)));
                            } else {
                              setSelectedSubtitles(new Set());
                            }
                          }}
                        />
                      </th>
                      <th>File Name</th>
                      <th>Language</th>
                      <th>Format</th>
                      <th>Size</th>
                      <th>Path</th>
                      <th style={{ width: '150px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subtitles.map((subtitle, index) => {
                      const subtitlePath = subtitle.path || subtitle.file_path;
                      const subtitleName = subtitle.name || subtitle.file_name || subtitlePath?.split(/[/\\]/).pop() || 'Unknown';
                      const isSelected = selectedSubtitles.has(index);
                      
                      return (
                        <tr key={index} className={isSelected ? 'selected' : ''}>
                          <td>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSubtitleSelection(index)}
                            />
                          </td>
                          <td className="subtitle-name-cell">
                            <div className="subtitle-name">{subtitleName}</div>
                          </td>
                          <td>
                            <span className="language-badge">
                              {getLanguageName(subtitle.language)}
                            </span>
                          </td>
                          <td>
                            <span className="format-badge">{subtitle.format || 'Unknown'}</span>
                          </td>
                          <td className="size-cell">{formatFileSize(subtitle.size)}</td>
                          <td className="path-cell" title={subtitlePath}>
                            {subtitlePath ? subtitlePath.split(/[/\\]/).slice(-2).join('/') : 'N/A'}
                          </td>
                          <td>
                            <div className="subtitle-actions">
                              <button
                                className="btn btn-small btn-primary"
                                onClick={() => {
                                  const currentName = subtitleName.replace(/\.[^/.]+$/, '');
                                  setRenameDialog({
                                    isOpen: true,
                                    subtitlePath: subtitlePath,
                                    currentName: currentName
                                  });
                                }}
                                title="Rename subtitle file"
                              >
                                Rename
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="subtitles-details-view">
                {subtitles.map((subtitle, index) => {
                  const subtitlePath = subtitle.path || subtitle.file_path;
                  const subtitleName = subtitle.name || subtitle.file_name || subtitlePath?.split(/[/\\]/).pop() || 'Unknown';
                  const isSelected = selectedSubtitles.has(index);
                  
                  return (
                    <div key={index} className={`subtitle-detail-card ${isSelected ? 'selected' : ''}`}>
                      <div className="subtitle-detail-header">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSubtitleSelection(index)}
                          className="subtitle-detail-checkbox"
                        />
                        <div className="subtitle-detail-name">{subtitleName}</div>
                        <button
                          className="btn btn-small btn-primary"
                          onClick={() => {
                            const currentName = subtitleName.replace(/\.[^/.]+$/, '');
                            setRenameDialog({
                              isOpen: true,
                              subtitlePath: subtitlePath,
                              currentName: currentName
                            });
                          }}
                          title="Rename subtitle file"
                        >
                          Rename
                        </button>
                      </div>
                      <div className="subtitle-detail-body">
                        <div className="subtitle-detail-row">
                          <span className="subtitle-detail-label">Language:</span>
                          <span className="language-badge">
                            {getLanguageName(subtitle.language)}
                          </span>
                        </div>
                        <div className="subtitle-detail-row">
                          <span className="subtitle-detail-label">Format:</span>
                          <span className="format-badge">{subtitle.format || 'Unknown'}</span>
                        </div>
                        <div className="subtitle-detail-row">
                          <span className="subtitle-detail-label">Size:</span>
                          <span>{formatFileSize(subtitle.size)}</span>
                        </div>
                        <div className="subtitle-detail-row">
                          <span className="subtitle-detail-label">Path:</span>
                          <span className="subtitle-detail-path" title={subtitlePath}>
                            {subtitlePath || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rename Dialog */}
      {renameDialog && renameDialog.isOpen && (
        <div className="rename-dialog-overlay" onClick={() => setRenameDialog(null)}>
          <div className="rename-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="rename-dialog-header">
              <h3>Rename Subtitle</h3>
              <button className="rename-dialog-close" onClick={() => setRenameDialog(null)}>×</button>
            </div>
            <div className="rename-dialog-content">
              <label>
                Enter new subtitle name (without extension):
                <input
                  type="text"
                  className="rename-dialog-input"
                  defaultValue={renameDialog.currentName}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const newName = e.target.value.trim();
                      if (newName) {
                        handleRenameSubtitle(renameDialog.subtitlePath, newName);
                      }
                    } else if (e.key === 'Escape') {
                      setRenameDialog(null);
                    }
                  }}
                />
              </label>
            </div>
            <div className="rename-dialog-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setRenameDialog(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const input = document.querySelector('.rename-dialog-input');
                  const newName = input?.value.trim();
                  if (newName) {
                    handleRenameSubtitle(renameDialog.subtitlePath, newName);
                  }
                }}
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="rename-dialog-overlay" onClick={() => setConfirmDialog(null)}>
          <div className="rename-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="rename-dialog-header">
              <h3>Confirm</h3>
              <button className="rename-dialog-close" onClick={() => setConfirmDialog(null)}>×</button>
            </div>
            <div className="rename-dialog-content">
              <p style={{ margin: 0, fontSize: '1rem', color: 'var(--color-text, #333)' }}>
                {confirmDialog.message}
              </p>
            </div>
            <div className="rename-dialog-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (confirmDialog.onConfirm) {
                    confirmDialog.onConfirm();
                  }
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SubtitlesManager;
