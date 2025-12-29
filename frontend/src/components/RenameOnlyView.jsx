import React from 'react';
import TwoPaneFileList from './TwoPaneFileList';
import './RenameOnlyView.css';

function RenameOnlyView({
  files,
  filteredFiles,
  selectedIndex,
  onFileClick,
  onMatch,
  onRename,
  onAddFiles,
  onRemoveFile,
  onMoveUp,
  onMoveDown,
  onLoad,
  onFetchData
}) {
  return (
    <div className="rename-only-view">
      <div className="rename-only-header">
        <h2>Rename Only</h2>
        <p className="rename-only-subtitle">Simple renaming interface</p>
      </div>
      <div className="rename-only-content">
        <TwoPaneFileList
          files={files}
          filteredFiles={filteredFiles}
          selectedIndex={selectedIndex}
          onFileClick={onFileClick}
          onMatch={onMatch}
          onRename={onRename}
          onAddFiles={onAddFiles}
          onRemoveFile={onRemoveFile}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          onLoad={onLoad}
          onFetchData={onFetchData}
        />
      </div>
    </div>
  );
}

export default RenameOnlyView;

