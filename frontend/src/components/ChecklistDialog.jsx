import React, { useState, useEffect } from 'react';
import './ChecklistDialog.css';

function ChecklistDialog({ isOpen, onClose, files }) {
  const [checkedItems, setCheckedItems] = useState(new Set());
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'identified', 'ready', 'completed'

  useEffect(() => {
    // Initialize checked items from files that are already completed/renamed
    if (files) {
      const completed = new Set();
      files.forEach((file, index) => {
        if (file.status === 'renamed' || file.status === 'completed') {
          completed.add(index);
        }
      });
      setCheckedItems(completed);
    }
  }, [files]);

  if (!isOpen) return null;

  const handleToggleCheck = (index) => {
    setCheckedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    const filtered = getFilteredFiles();
    const allIndices = new Set(filtered.map((_, idx) => filtered[idx].originalIndex));
    setCheckedItems(allIndices);
  };

  const handleDeselectAll = () => {
    setCheckedItems(new Set());
  };

  const getFilteredFiles = () => {
    if (!files || files.length === 0) return [];
    
    let filtered = files.map((file, index) => ({ ...file, originalIndex: index }));
    
    if (filter === 'pending') {
      filtered = filtered.filter(f => f.status === 'pending');
    } else if (filter === 'identified') {
      filtered = filtered.filter(f => f.status === 'identified');
    } else if (filter === 'ready') {
      filtered = filtered.filter(f => f.status === 'ready');
    } else if (filter === 'completed') {
      filtered = filtered.filter((f, idx) => checkedItems.has(f.originalIndex));
    }
    
    return filtered;
  };

  const filteredFiles = getFilteredFiles();
  const totalFiles = files?.length || 0;
  const checkedCount = checkedItems.size;
  const progress = totalFiles > 0 ? Math.round((checkedCount / totalFiles) * 100) : 0;

  const getStatusBadge = (status) => {
    const badges = {
      pending: { text: 'Pending', class: 'status-pending' },
      identified: { text: 'Identified', class: 'status-identified' },
      ready: { text: 'Ready', class: 'status-ready' },
      renamed: { text: 'Renamed', class: 'status-renamed' },
      completed: { text: 'Completed', class: 'status-completed' },
      error: { text: 'Error', class: 'status-error' }
    };
    const badge = badges[status] || { text: status, class: 'status-unknown' };
    return <span className={`checklist-status-badge ${badge.class}`}>{badge.text}</span>;
  };

  const getFileName = (file) => {
    return file.new_name || file.name || file.original_name || 'Unknown';
  };

  return (
    <div className="checklist-dialog-overlay" onClick={onClose}>
      <div className="checklist-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="checklist-dialog-header">
          <h2>Checklist</h2>
          <button className="checklist-dialog-close" onClick={onClose}>×</button>
        </div>
        <div className="checklist-dialog-content">
          {!files || files.length === 0 ? (
            <div className="checklist-empty">
              <p>No files loaded.</p>
              <p className="checklist-empty-hint">Load files first to use the checklist.</p>
            </div>
          ) : (
            <>
              <div className="checklist-summary">
                <div className="checklist-progress">
                  <div className="checklist-progress-bar">
                    <div 
                      className="checklist-progress-fill" 
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  <div className="checklist-progress-text">
                    {checkedCount} of {totalFiles} completed ({progress}%)
                  </div>
                </div>
                <div className="checklist-filters">
                  <button
                    className={`checklist-filter-btn ${filter === 'all' ? 'active' : ''}`}
                    onClick={() => setFilter('all')}
                  >
                    All ({totalFiles})
                  </button>
                  <button
                    className={`checklist-filter-btn ${filter === 'pending' ? 'active' : ''}`}
                    onClick={() => setFilter('pending')}
                  >
                    Pending ({files.filter(f => f.status === 'pending').length})
                  </button>
                  <button
                    className={`checklist-filter-btn ${filter === 'identified' ? 'active' : ''}`}
                    onClick={() => setFilter('identified')}
                  >
                    Identified ({files.filter(f => f.status === 'identified').length})
                  </button>
                  <button
                    className={`checklist-filter-btn ${filter === 'ready' ? 'active' : ''}`}
                    onClick={() => setFilter('ready')}
                  >
                    Ready ({files.filter(f => f.status === 'ready').length})
                  </button>
                  <button
                    className={`checklist-filter-btn ${filter === 'completed' ? 'active' : ''}`}
                    onClick={() => setFilter('completed')}
                  >
                    Completed ({checkedCount})
                  </button>
                </div>
                <div className="checklist-actions">
                  <button
                    className="checklist-action-btn checklist-action-btn-select"
                    onClick={handleSelectAll}
                    disabled={filteredFiles.length === 0}
                  >
                    Select All ({filteredFiles.length})
                  </button>
                  <button
                    className="checklist-action-btn checklist-action-btn-deselect"
                    onClick={handleDeselectAll}
                    disabled={checkedCount === 0}
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              <div className="checklist-list">
                {filteredFiles.length === 0 ? (
                  <div className="checklist-empty">
                    <p>No files match the current filter.</p>
                  </div>
                ) : (
                  filteredFiles.map((file, idx) => {
                    const isChecked = checkedItems.has(file.originalIndex);
                    return (
                      <div
                        key={file.originalIndex}
                        className={`checklist-item ${isChecked ? 'checked' : ''}`}
                        onClick={() => handleToggleCheck(file.originalIndex)}
                      >
                        <div className="checklist-item-checkbox">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                        <div className="checklist-item-info">
                          <div className="checklist-item-name">{getFileName(file)}</div>
                          {file.original_name && file.original_name !== getFileName(file) && (
                            <div className="checklist-item-original">Original: {file.original_name}</div>
                          )}
                          <div className="checklist-item-meta">
                            {getStatusBadge(file.status)}
                            {file.metadata?.title && (
                              <span className="checklist-item-title">{file.metadata.title}</span>
                            )}
                            {file.parsed_info?.season && file.parsed_info?.episode && (
                              <span className="checklist-item-episode">
                                S{String(file.parsed_info.season).padStart(2, '0')}E{String(file.parsed_info.episode).padStart(2, '0')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
        <div className="checklist-dialog-footer">
          <button
            className="checklist-btn checklist-btn-close"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChecklistDialog;

