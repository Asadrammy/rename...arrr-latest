import React, { useState } from 'react';
import './SFVChecker.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function SFVChecker({ files }) {
  const [sfvFiles, setSfvFiles] = useState([]);
  const [selectedSfv, setSelectedSfv] = useState(null);
  const [verificationResults, setVerificationResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSelectSfvFile = async () => {
    // Check if we're in Electron and use native dialog
    if (window.electronAPI && window.electronAPI.isElectron) {
      try {
        const result = await window.electronAPI.showOpenDialog({
          properties: ['openFile'],
          filters: [
            { name: 'SFV Files', extensions: ['sfv'] },
            { name: 'All Files', extensions: ['*'] }
          ],
          title: 'Select SFV File'
        });
        
        if (!result.canceled && result.filePaths.length > 0) {
          const selectedPath = result.filePaths[0];
          setSelectedSfv(selectedPath);
          setVerificationResults(null); // Clear previous results when selecting new file
        }
      } catch (err) {
        console.error('Error opening SFV file dialog:', err);
        alert(`Error opening file dialog: ${err.message}`);
      }
    } else {
      // Fallback: Create a hidden file input for web browsers
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.sfv';
      input.onchange = (event) => {
        const file = event.target.files?.[0];
        if (file) {
          // For web, we'll use the file name/path
          const filePath = file.name; // In web, we can't get full path
          setSelectedSfv(filePath);
          setVerificationResults(null);
        }
      };
      input.click();
    }
  };

  const handleVerifySfv = async (sfvPath) => {
    setLoading(true);
    try {
      const encodedPath = encodeURIComponent(sfvPath);
      const response = await fetch(`${API_BASE_URL}/api/sfv/verify?sfv_path=${encodedPath}`);
      
      if (response.ok) {
        const data = await response.json();
        setVerificationResults(data);
      } else {
        const errorText = await response.text();
        alert(`Error verifying SFV: ${errorText}`);
      }
    } catch (err) {
      console.error('Error verifying SFV:', err);
      alert(`Error verifying SFV: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sfv-checker">
      <div className="sfv-header">
        <h2>SFV Checker</h2>
        <p className="sfv-description">
          Verify file integrity using SFV (Simple File Verification) checksums.
        </p>
      </div>

      <div className="sfv-content">
        <div className="sfv-controls">
          <button
            className="btn btn-primary"
            onClick={handleSelectSfvFile}
          >
            Select SFV File
          </button>
          {selectedSfv && (
            <>
              <div className="selected-sfv-info">
                <span className="selected-sfv-label">Selected:</span>
                <span className="selected-sfv-path" title={selectedSfv}>
                  {selectedSfv.split(/[/\\]/).pop()}
                </span>
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => setSelectedSfv(null)}
                  title="Clear selection"
                >
                  ×
                </button>
              </div>
              <button
                className="btn btn-primary btn-verify"
                onClick={() => handleVerifySfv(selectedSfv)}
                disabled={loading}
              >
                {loading ? 'Verifying...' : 'Verify Checksums'}
              </button>
            </>
          )}
        </div>

        {!selectedSfv ? (
          <div className="sfv-placeholder">
            <p>No SFV file selected.</p>
            <p className="hint">
              SFV files contain CRC32 checksums for verifying file integrity. 
              Select an SFV file to begin verification.
            </p>
          </div>
        ) : verificationResults ? (
          <div className="sfv-results">
            <h3>Verification Results</h3>
            <div className="results-summary">
              <div className="summary-item">
                <span className="summary-label">Total Files:</span>
                <span className="summary-value">{verificationResults.total || 0}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Verified:</span>
                <span className="summary-value success">{verificationResults.verified || 0}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Failed:</span>
                <span className="summary-value error">{verificationResults.failed || 0}</span>
              </div>
            </div>
            {verificationResults.files && verificationResults.files.length > 0 && (
              <div className="results-list">
                <table className="results-table">
                  <thead>
                    <tr>
                      <th>File</th>
                      <th>Status</th>
                      <th>Expected CRC32</th>
                      <th>Actual CRC32</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verificationResults.files.map((file, index) => (
                      <tr key={index} className={file.verified ? 'verified' : 'failed'}>
                        <td>{file.file_name}</td>
                        <td>
                          <span className={`status-badge ${file.verified ? 'success' : 'error'}`}>
                            {file.verified ? '✓ Verified' : '✗ Failed'}
                          </span>
                        </td>
                        <td>{file.expected_crc32 || 'N/A'}</td>
                        <td>{file.actual_crc32 || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="sfv-placeholder">
            <p>Click "Verify Checksums" to verify the selected SFV file.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default SFVChecker;

