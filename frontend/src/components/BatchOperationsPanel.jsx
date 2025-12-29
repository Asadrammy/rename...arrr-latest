import React, { useState } from 'react';
import './BatchOperationsPanel.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function BatchOperationsPanel({ selectedFiles = [], onOperationComplete }) {
  // Ensure selectedFiles is an array of file objects
  const filesArray = Array.isArray(selectedFiles) ? selectedFiles : [];
  const [operation, setOperation] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [log, setLog] = useState([]);
  const [error, setError] = useState(null);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLog(prev => [...prev, { timestamp, message, type }]);
  };

  const handleBatchOperation = async (operationType) => {
    if (filesArray.length === 0) {
      alert('Please select files first');
      return;
    }

    setOperation(operationType);
    setIsRunning(true);
    setProgress(0);
    setError(null);
    setLog([]);
    addLog(`Starting ${operationType} operation for ${filesArray.length} file(s)...`);

    try {
      switch (operationType) {
        case 'fetch-metadata':
          await batchFetchMetadata(filesArray);
          break;
        case 'generate-nfo':
          await batchGenerateNFO(filesArray);
          break;
        case 'download-images':
          await batchDownloadImages(filesArray);
          break;
        default:
          throw new Error(`Unknown operation: ${operationType}`);
      }

      addLog(`Operation completed successfully!`, 'success');
      setProgress(100);
      if (onOperationComplete) {
        onOperationComplete();
      }
    } catch (err) {
      addLog(`Error: ${err.message}`, 'error');
      setError(err.message);
    } finally {
      setIsRunning(false);
      setTimeout(() => {
        setOperation(null);
        setProgress(0);
      }, 3000);
    }
  };

  const batchFetchMetadata = async (files) => {
    const fileInfos = files.map(file => ({
      file_path: file.file_path || file.path,
      media_type: file.media_type,
      parsed_info: file.parsed_info || {}
    }));

    addLog(`Fetching metadata for ${fileInfos.length} file(s)...`);

    const response = await fetch(`${API_BASE_URL}/api/library/batch/fetch-metadata`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fileInfos)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch metadata');
    }

    const results = await response.json();
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    addLog(`Metadata fetched: ${successful} successful, ${failed} failed`);
    setProgress(100);
  };

  const batchGenerateNFO = async (files) => {
    // Need to get metadata for files first
    const fileInfos = files.map(file => ({
      file_path: file.file_path || file.path,
      media_type: file.media_type,
      parsed_info: file.parsed_info || {}
    }));

    addLog(`Generating NFO files for ${fileInfos.length} file(s)...`);

    // For now, we'll create files with metadata if available
    // In a real implementation, we'd fetch metadata first if needed
    const filesWithMetadata = fileInfos.map(fileInfo => ({
      file_info: fileInfo,
      metadata: fileInfo.metadata || {}
    }));

    const response = await fetch(`${API_BASE_URL}/api/library/batch/generate-nfo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(filesWithMetadata)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to generate NFO files');
    }

    const results = await response.json();
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    addLog(`NFO files generated: ${successful} successful, ${failed} failed`);
    setProgress(100);
  };

  const batchDownloadImages = async (files) => {
    const fileInfos = files.map(file => ({
      file_path: file.file_path || file.path,
      media_type: file.media_type,
      parsed_info: file.parsed_info || {}
    }));

    addLog(`Downloading images for ${fileInfos.length} file(s)...`);

    const filesWithMetadata = fileInfos.map(fileInfo => ({
      file_info: fileInfo,
      metadata: fileInfo.metadata || {}
    }));

    const response = await fetch(`${API_BASE_URL}/api/library/batch/download-images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        files_with_metadata: filesWithMetadata,
        image_types: ['poster', 'fanart', 'banner']
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to download images');
    }

    const results = await response.json();
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    addLog(`Images downloaded: ${successful} successful, ${failed} failed`);
    setProgress(100);
  };

  return (
    <div className="batch-operations-panel">
      <h3>Batch Operations</h3>
      
      {filesArray.length > 0 && (
        <div className="batch-selection-info">
          {filesArray.length} file(s) selected
        </div>
      )}

      <div className="batch-buttons">
        <button
          className="btn btn-primary"
          onClick={() => handleBatchOperation('fetch-metadata')}
          disabled={isRunning || filesArray.length === 0}
        >
          Fetch Metadata
        </button>
        <button
          className="btn btn-primary"
          onClick={() => handleBatchOperation('generate-nfo')}
          disabled={isRunning || filesArray.length === 0}
        >
          Generate NFO
        </button>
        <button
          className="btn btn-primary"
          onClick={() => handleBatchOperation('download-images')}
          disabled={isRunning || filesArray.length === 0}
        >
          Download Images
        </button>
      </div>

      {isRunning && (
        <div className="batch-progress">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="progress-text">{progress}%</div>
        </div>
      )}

      {error && (
        <div className="batch-error">
          Error: {error}
        </div>
      )}

      {log.length > 0 && (
        <div className="batch-log">
          <h4>Operation Log</h4>
          <div className="log-entries">
            {log.map((entry, index) => (
              <div key={index} className={`log-entry log-${entry.type}`}>
                <span className="log-time">{entry.timestamp}</span>
                <span className="log-message">{entry.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default BatchOperationsPanel;

