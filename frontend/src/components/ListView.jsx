import React from 'react';
import './ListView.css';

function ListView({ files, filteredFiles, onFileClick, selectedIndex }) {
  const displayFiles = filteredFiles || files;

  if (!files || files.length === 0) {
    return (
      <div className="list-view empty">
        <p>No files loaded</p>
        <p className="hint">Load files using the "Load Library" button or drag and drop files.</p>
      </div>
    );
  }

  if (displayFiles.length === 0) {
    return (
      <div className="list-view empty">
        <p>No files match the current filters</p>
      </div>
    );
  }

  return (
    <div className="list-view">
      <div className="list-header">
        <h2>File List ({displayFiles.length} of {files.length})</h2>
      </div>
      <div className="list-content">
        <table className="list-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Original Name</th>
              <th>New Name</th>
              <th>Type</th>
              <th>Status</th>
              <th>Year</th>
            </tr>
          </thead>
          <tbody>
            {displayFiles.map((file, index) => {
              const actualIndex = files.findIndex(f => f === file);
              const isSelected = actualIndex === selectedIndex;
              return (
                <tr
                  key={actualIndex}
                  className={isSelected ? 'selected' : ''}
                  onClick={() => onFileClick && onFileClick(actualIndex)}
                >
                  <td>{actualIndex + 1}</td>
                  <td className="file-name">{file.original_name || file.name || 'Unknown'}</td>
                  <td className="file-name">{file.new_name || '-'}</td>
                  <td>
                    <span className="type-badge">{file.media_type || 'unknown'}</span>
                  </td>
                  <td>
                    <span className={`status-badge ${file.status || 'pending'}`}>
                      {file.status || 'pending'}
                    </span>
                  </td>
                  <td>{file.parsed_info?.year || file.metadata?.year || '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ListView;

