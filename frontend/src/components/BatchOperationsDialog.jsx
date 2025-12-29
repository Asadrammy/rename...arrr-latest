import React, { useState } from 'react';
import './BatchOperationsDialog.css';

function BatchOperationsDialog({ isOpen, onClose, files, onBatchIdentify, onBatchGenerateNames, onBatchRename, onBatchFetchMetadata, onBatchDownloadImages, onBatchGenerateNFO }) {
  const [selectedOperations, setSelectedOperations] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const availableOperations = [
    {
      id: 'identify',
      label: 'Identify All Files',
      description: 'Identify all pending files',
      icon: '🔍',
      enabled: files && files.filter(f => f.status === 'pending').length > 0,
      count: files ? files.filter(f => f.status === 'pending').length : 0
    },
    {
      id: 'generate',
      label: 'Generate Names for All',
      description: 'Generate new names for all identified files',
      icon: '✏️',
      enabled: files && files.filter(f => f.status === 'identified').length > 0,
      count: files ? files.filter(f => f.status === 'identified').length : 0
    },
    {
      id: 'rename',
      label: 'Rename All Ready Files',
      description: 'Rename all files that have generated names',
      icon: '📝',
      enabled: files && files.filter(f => f.status === 'ready').length > 0,
      count: files ? files.filter(f => f.status === 'ready').length : 0
    },
    {
      id: 'metadata',
      label: 'Fetch Metadata for All',
      description: 'Fetch metadata for all identified files',
      icon: '📊',
      enabled: files && files.filter(f => f.status === 'identified' || f.status === 'ready').length > 0,
      count: files ? files.filter(f => f.status === 'identified' || f.status === 'ready').length : 0
    },
    {
      id: 'images',
      label: 'Download Images for All',
      description: 'Download artwork/images for all files',
      icon: '🖼️',
      enabled: files && files.filter(f => f.status === 'identified' || f.status === 'ready').length > 0,
      count: files ? files.filter(f => f.status === 'identified' || f.status === 'ready').length : 0
    },
    {
      id: 'nfo',
      label: 'Generate NFO for All',
      description: 'Generate NFO files for all files',
      icon: '📄',
      enabled: files && files.filter(f => f.status === 'identified' || f.status === 'ready').length > 0,
      count: files ? files.filter(f => f.status === 'identified' || f.status === 'ready').length : 0
    }
  ];

  const handleOperationToggle = (operationId) => {
    setSelectedOperations(prev => {
      if (prev.includes(operationId)) {
        return prev.filter(id => id !== operationId);
      } else {
        return [...prev, operationId];
      }
    });
  };

  const handleSelectAll = () => {
    const enabledOps = availableOperations.filter(op => op.enabled).map(op => op.id);
    setSelectedOperations(enabledOps);
  };

  const handleDeselectAll = () => {
    setSelectedOperations([]);
  };

  const handleExecute = async () => {
    if (selectedOperations.length === 0) {
      alert('Please select at least one operation to execute.');
      return;
    }

    setIsProcessing(true);
    try {
      // Execute operations in sequence
      for (const opId of selectedOperations) {
        switch (opId) {
          case 'identify':
            if (onBatchIdentify) await onBatchIdentify();
            break;
          case 'generate':
            if (onBatchGenerateNames) await onBatchGenerateNames();
            break;
          case 'rename':
            if (onBatchRename) await onBatchRename();
            break;
          case 'metadata':
            if (onBatchFetchMetadata) await onBatchFetchMetadata();
            break;
          case 'images':
            if (onBatchDownloadImages) await onBatchDownloadImages();
            break;
          case 'nfo':
            if (onBatchGenerateNFO) await onBatchGenerateNFO();
            break;
        }
      }
      alert(`Batch operations completed! Executed ${selectedOperations.length} operation(s).`);
      setSelectedOperations([]);
      onClose();
    } catch (err) {
      console.error('Error executing batch operations:', err);
      alert(`Error executing batch operations: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const enabledCount = availableOperations.filter(op => op.enabled).length;
  const selectedCount = selectedOperations.length;

  return (
    <div className="batch-operations-dialog-overlay" onClick={onClose}>
      <div className="batch-operations-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="batch-operations-dialog-header">
          <h2>Batch Operations</h2>
          <button className="batch-operations-dialog-close" onClick={onClose}>×</button>
        </div>
        <div className="batch-operations-dialog-content">
          {files && files.length === 0 ? (
            <div className="batch-operations-empty">
              <p>No files loaded.</p>
              <p className="batch-operations-empty-hint">Load files first to perform batch operations.</p>
            </div>
          ) : (
            <>
              <div className="batch-operations-info">
                <p>Select one or more operations to perform on your files:</p>
                <div className="batch-operations-summary">
                  <span>Total files: <strong>{files?.length || 0}</strong></span>
                  <span>Selected operations: <strong>{selectedCount}</strong></span>
                </div>
              </div>

              <div className="batch-operations-selection">
                <div className="batch-operations-select-all">
                  <button
                    className="batch-operations-btn batch-operations-btn-select"
                    onClick={handleSelectAll}
                    disabled={enabledCount === 0}
                  >
                    Select All ({enabledCount})
                  </button>
                  <button
                    className="batch-operations-btn batch-operations-btn-deselect"
                    onClick={handleDeselectAll}
                    disabled={selectedCount === 0}
                  >
                    Deselect All
                  </button>
                </div>

                <div className="batch-operations-list">
                  {availableOperations.map((operation) => (
                    <div
                      key={operation.id}
                      className={`batch-operations-item ${!operation.enabled ? 'disabled' : ''} ${selectedOperations.includes(operation.id) ? 'selected' : ''}`}
                      onClick={() => operation.enabled && handleOperationToggle(operation.id)}
                    >
                      <div className="batch-operations-item-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedOperations.includes(operation.id)}
                          onChange={() => {}}
                          disabled={!operation.enabled}
                        />
                      </div>
                      <div className="batch-operations-item-icon">{operation.icon}</div>
                      <div className="batch-operations-item-info">
                        <div className="batch-operations-item-label">
                          {operation.label}
                          {operation.count > 0 && (
                            <span className="batch-operations-item-count">({operation.count})</span>
                          )}
                        </div>
                        <div className="batch-operations-item-description">{operation.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
        <div className="batch-operations-dialog-footer">
          <button
            className="batch-operations-btn batch-operations-btn-cancel"
            onClick={onClose}
            disabled={isProcessing}
          >
            Cancel
          </button>
          <button
            className="batch-operations-btn batch-operations-btn-execute"
            onClick={handleExecute}
            disabled={isProcessing || selectedCount === 0 || (files && files.length === 0)}
          >
            {isProcessing ? 'Processing...' : `Execute (${selectedCount})`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default BatchOperationsDialog;

