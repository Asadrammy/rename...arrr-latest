import React, { useState, useEffect } from 'react';
import { BarChart3, CheckCircle, AlertTriangle, XCircle, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import LibraryStatusIndicator from './LibraryStatusIndicator';
import LoadingSpinner from './LoadingSpinner';
import BatchOperationsPanel from './BatchOperationsPanel';
import './LibraryManager.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function LibraryManager() {
  const [libraryPath, setLibraryPath] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [fileStatuses, setFileStatuses] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [sortColumn, setSortColumn] = useState('title');
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterStatus, setFilterStatus] = useState('all'); // all, complete, partial, missing
  const [filterType, setFilterType] = useState('all'); // all, movie, series, anime
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  const scanLibrary = async () => {
    if (!libraryPath) {
      alert('Please enter a library path');
      return;
    }

    setIsScanning(true);
    try {
      // First scan the directory
      const scanResponse = await fetch(`${API_BASE_URL}/api/library/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directory: libraryPath.trim(),
          recursive: true
        })
      });

      if (!scanResponse.ok) {
        throw new Error(`Scan failed: ${scanResponse.statusText}`);
      }

      // Then get detailed status
      const statusResponse = await fetch(`${API_BASE_URL}/api/library/status-detailed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directory: libraryPath.trim(),
          recursive: true
        })
      });

      if (!statusResponse.ok) {
        throw new Error(`Status check failed: ${statusResponse.statusText}`);
      }

      const statuses = await statusResponse.json();
      setFileStatuses(statuses);
    } catch (error) {
      console.error('Error scanning library:', error);
      alert(`Error scanning library: ${error.message}`);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const handleSelectFile = (filePath) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(filePath)) {
      newSelected.delete(filePath);
    } else {
      newSelected.add(filePath);
    }
    setSelectedFiles(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedFiles.size === filteredAndSortedFiles.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(filteredAndSortedFiles.map(f => f.file_path)));
    }
  };

  const sortedFiles = [...fileStatuses].sort((a, b) => {
    let aVal = a[sortColumn];
    let bVal = b[sortColumn];

    if (sortColumn === 'year' || sortColumn === 'season' || sortColumn === 'episode') {
      aVal = aVal || 0;
      bVal = bVal || 0;
    } else {
      aVal = (aVal || '').toString().toLowerCase();
      bVal = (bVal || '').toString().toLowerCase();
    }

    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const filteredAndSortedFiles = sortedFiles.filter(file => {
    if (filterStatus !== 'all' && file.status !== filterStatus) {
      return false;
    }
    if (filterType !== 'all' && file.media_type !== filterType) {
      return false;
    }
    return true;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredAndSortedFiles.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedFiles = filteredAndSortedFiles.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterType]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const getSortIcon = (column) => {
    if (sortColumn !== column) return <ArrowUpDown size={16} />;
    return sortDirection === 'asc' ? <ArrowUp size={16} /> : <ArrowDown size={16} />;
  };

  return (
    <div className="library-manager">
      <div className="library-header">
        <h2>Library Manager</h2>
        <div className="library-controls">
          <input
            type="text"
            placeholder="Library path..."
            value={libraryPath}
            onChange={(e) => setLibraryPath(e.target.value)}
            className="library-path-input"
          />
          <button
            onClick={scanLibrary}
            disabled={isScanning}
            className="btn btn-primary"
          >
            {isScanning ? 'Scanning...' : 'Scan Library'}
          </button>
        </div>
      </div>

      {isScanning && <LoadingSpinner />}

      {fileStatuses.length > 0 && (
        <>
          <div className="library-summary">
            <div className="kpi-card">
              <div className="kpi-icon">
                <BarChart3 size={20} />
              </div>
              <span className="kpi-label">TOTAL</span>
              <span className="kpi-value">{fileStatuses.length} files</span>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon">
                <CheckCircle size={20} />
              </div>
              <span className="kpi-label">COMPLETE</span>
              <span className="kpi-value">{fileStatuses.filter(f => f.status === 'complete').length}</span>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon">
                <AlertTriangle size={20} />
              </div>
              <span className="kpi-label">PARTIAL</span>
              <span className="kpi-value">{fileStatuses.filter(f => f.status === 'partial').length}</span>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon">
                <XCircle size={20} />
              </div>
              <span className="kpi-label">MISSING</span>
              <span className="kpi-value">{fileStatuses.filter(f => f.status === 'missing').length}</span>
            </div>
          </div>

          <div className="library-table-container">
            <div className="library-table-wrapper">
              <table className="library-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={selectedFiles.size === paginatedFiles.length && paginatedFiles.length > 0 && paginatedFiles.every(f => selectedFiles.has(f.file_path))}
                      onChange={() => {
                        if (selectedFiles.size === paginatedFiles.length && paginatedFiles.every(f => selectedFiles.has(f.file_path))) {
                          // Deselect all on current page
                          const newSelected = new Set(selectedFiles);
                          paginatedFiles.forEach(f => newSelected.delete(f.file_path));
                          setSelectedFiles(newSelected);
                        } else {
                          // Select all on current page
                          const newSelected = new Set(selectedFiles);
                          paginatedFiles.forEach(f => newSelected.add(f.file_path));
                          setSelectedFiles(newSelected);
                        }
                      }}
                    />
                  </th>
                  <th onClick={() => handleSort('title')} className="sortable">
                    Title {getSortIcon('title')}
                  </th>
                  <th onClick={() => handleSort('media_type')} className="sortable">
                    Type {getSortIcon('media_type')}
                  </th>
                  <th onClick={() => handleSort('year')} className="sortable">
                    Year {getSortIcon('year')}
                  </th>
                  <th onClick={() => handleSort('status')} className="sortable">
                    Status {getSortIcon('status')}
                  </th>
                  <th>NFO</th>
                  <th>Poster</th>
                  <th>Fanart</th>
                  <th>Banner</th>
                  <th>Trailer</th>
                  <th>Metadata</th>
                </tr>
              </thead>
              <tbody>
                {paginatedFiles.map((file, index) => (
                  <tr
                    key={file.file_path}
                    className={selectedFiles.has(file.file_path) ? 'selected' : ''}
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedFiles.has(file.file_path)}
                        onChange={() => handleSelectFile(file.file_path)}
                      />
                    </td>
                    <td>
                      <div className="file-title-cell">
                        <div className="file-title">{file.title}</div>
                        {file.season && file.episode && (
                          <div className="file-episode">
                            S{file.season.toString().padStart(2, '0')}E{file.episode.toString().padStart(2, '0')}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="media-type-badge">{file.media_type}</span>
                    </td>
                    <td>{file.year || '-'}</td>
                    <td>
                      <LibraryStatusIndicator status={file.status} />
                    </td>
                    <td className={file.has_nfo ? 'status-check' : 'status-cross'}>
                      {file.has_nfo ? '✓' : '✗'}
                    </td>
                    <td className={file.has_poster ? 'status-check' : 'status-cross'}>
                      {file.has_poster ? '✓' : '✗'}
                    </td>
                    <td className={file.has_fanart ? 'status-check' : 'status-cross'}>
                      {file.has_fanart ? '✓' : '✗'}
                    </td>
                    <td className={file.has_banner ? 'status-check' : 'status-cross'}>
                      {file.has_banner ? '✓' : '✗'}
                    </td>
                    <td className={file.has_trailer ? 'status-check' : 'status-cross'}>
                      {file.has_trailer ? '✓' : '✗'}
                    </td>
                    <td className={file.has_metadata ? 'status-check' : 'status-cross'}>
                      {file.has_metadata ? '✓' : '✗'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="library-table-footer">
              <div className="library-pagination">
                <div className="pagination-info">
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredAndSortedFiles.length)} of {filteredAndSortedFiles.length}
                </div>
                <div className="pagination-controls">
                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    title="First page"
                  >
                    ««
                  </button>
                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    title="Previous page"
                  >
                    ‹
                  </button>
                  <span className="pagination-page-info">
                    Page {currentPage} of {totalPages || 1}
                  </span>
                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    title="Next page"
                  >
                    ›
                  </button>
                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage >= totalPages}
                    title="Last page"
                  >
                    »»
                  </button>
                </div>
                <div className="pagination-items-per-page">
                  <label>Items per page:</label>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>
              <div className="library-filters">
                <div className="filter-group">
                  <label>Status:</label>
                  <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                    <option value="all">All</option>
                    <option value="complete">Complete</option>
                    <option value="partial">Partial</option>
                    <option value="missing">Missing</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label>Type:</label>
                  <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                    <option value="all">All</option>
                    <option value="movie">Movies</option>
                    <option value="series">TV Series</option>
                    <option value="anime">Anime</option>
                  </select>
                </div>
                <div className="selected-count">
                  {selectedFiles.size} selected
                </div>
              </div>
            </div>
          </div>

          {selectedFiles.size > 0 && (
            <div className="library-batch-operations">
              <BatchOperationsPanel
                selectedFiles={filteredAndSortedFiles.filter(f => selectedFiles.has(f.file_path))}
                onOperationComplete={() => {
                  // Refresh library status after operation
                  scanLibrary();
                }}
              />
            </div>
          )}
        </>
      )}

      {!isScanning && fileStatuses.length === 0 && (
        <div className="library-empty">
          <p>No library scanned. Enter a path and click "Scan Library" to begin.</p>
        </div>
      )}
    </div>
  );
}

export default LibraryManager;

