import React from 'react';
import './TwoPaneFileList.css';

function TwoPaneFileList({ 
  files, 
  onFileClick, 
  selectedIndex, 
  filteredFiles, 
  onMatch, 
  onRename,
  onAddFiles,
  onRemoveFile,
  onMoveUp,
  onMoveDown,
  onLoad,
  onFetchData
}) {
  const displayFiles = filteredFiles || files;

  const renderPaneActions = (isLeftPane = true) => (
    <div className="pane-actions">
      {isLeftPane && (
        <>
          <button 
            className="pane-action-btn" 
            title="Add Files" 
            onClick={onAddFiles}
          >
            +
          </button>
          <button 
            className="pane-action-btn" 
            title="Remove Selected File" 
            onClick={onRemoveFile}
            disabled={selectedIndex === null}
          >
            −
          </button>
          <button 
            className="pane-action-btn" 
            title="Move Up" 
            onClick={onMoveUp}
            disabled={selectedIndex === null || selectedIndex <= 0}
          >
            ↑
          </button>
          <button 
            className="pane-action-btn" 
            title="Move Down" 
            onClick={onMoveDown}
            disabled={selectedIndex === null || selectedIndex >= files.length - 1}
          >
            ↓
          </button>
        </>
      )}
    </div>
  );

  const renderPaneHeader = (title, icon, showFetch, isLeftPane = true) => (
    <div className="pane-header">
      <div className="pane-header-title">
        <span className="pane-icon">{icon}</span>
        <h3>{title}</h3>
      </div>
      <div className="pane-header-controls">
        {renderPaneActions(isLeftPane)}
        <div className="pane-header-buttons">
          {isLeftPane && (
            <button 
              className="pane-load-btn" 
              onClick={onLoad}
              title="Load Files from Library Path"
            >
              Load
            </button>
          )}
          {showFetch && (
            <button 
              className="pane-fetch-btn" 
              onClick={onFetchData}
              disabled={selectedIndex === null}
              title="Fetch Metadata for Selected File"
            >
              Fetch Data
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (!files || files.length === 0) {
    return (
      <div className="two-pane-container">
        <div className="pane original-files-pane">
          {renderPaneHeader('Original files', '📁', false, true)}
          <div className="pane-content empty">
            <p>No files selected</p>
            <p className="pane-hint">All created presets should be available via the popup menu</p>
          </div>
        </div>

        <div className="pane-center-actions">
          <button className="center-action-btn match-btn" title="Match Files" onClick={onMatch}>⇄</button>
          <button className="center-action-btn match-label" onClick={onMatch}>Match</button>
          <button className="center-action-btn rename-arrow" title="Rename Files" onClick={onRename}>→</button>
        </div>

        <div className="pane new-names-pane">
          {renderPaneHeader('New Names', '📝', true, false)}
          <div className="pane-content empty">
            <p>No files selected</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="two-pane-container">
      <div className="pane original-files-pane">
        {renderPaneHeader('Original files', '📁', false, true)}
        <div className="pane-content listbox">
          {displayFiles.map((file, index) => {
            const actualIndex = files.findIndex(f => f === file);
            return (
              <div
                key={actualIndex}
                className={`listbox-item ${actualIndex === selectedIndex ? 'selected' : ''}`}
                onClick={() => onFileClick && onFileClick(actualIndex)}
              >
                <div className="listbox-item-text">
                  {file.original_name || file.name || file.file_name || 'Unknown'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pane-center-actions">
        <button className="center-action-btn match-btn" title="Match Files" onClick={onMatch}>⇄</button>
        <button className="center-action-btn match-label" onClick={onMatch}>Match</button>
        <button className="center-action-btn rename-arrow" title="Rename Files" onClick={onRename}>→</button>
      </div>

      <div className="pane new-names-pane">
        {renderPaneHeader('New Names', '📝', true, false)}
        <div className="pane-content listbox">
          {displayFiles.map((file, index) => {
            const actualIndex = files.findIndex(f => f === file);
            return (
              <div
                key={actualIndex}
                className={`listbox-item ${actualIndex === selectedIndex ? 'selected' : ''}`}
                onClick={() => onFileClick && onFileClick(actualIndex)}
              >
                <div className="listbox-item-text">
                  {file.new_name || file.original_name || file.name || file.file_name || 'Unknown'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default TwoPaneFileList;

