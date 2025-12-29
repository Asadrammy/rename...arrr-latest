import React, { useState } from 'react';
import './FileFilter.css';

function FileFilter({ files, onFilterChange }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [mediaTypeFilter, setMediaTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('');
  const [hasMetadata, setHasMetadata] = useState('all');
  const [hasNewName, setHasNewName] = useState('all');

  const handleSearchChange = (e) => {
    const term = e.target.value;
    setSearchTerm(term);
    applyFilters(term, mediaTypeFilter, statusFilter, yearFilter, hasMetadata, hasNewName);
  };

  const handleMediaTypeChange = (e) => {
    const type = e.target.value;
    setMediaTypeFilter(type);
    applyFilters(searchTerm, type, statusFilter, yearFilter, hasMetadata, hasNewName);
  };

  const handleStatusChange = (e) => {
    const status = e.target.value;
    setStatusFilter(status);
    applyFilters(searchTerm, mediaTypeFilter, status, yearFilter, hasMetadata, hasNewName);
  };

  const handleYearChange = (e) => {
    const year = e.target.value;
    setYearFilter(year);
    applyFilters(searchTerm, mediaTypeFilter, statusFilter, year, hasMetadata, hasNewName);
  };

  const handleMetadataChange = (e) => {
    const value = e.target.value;
    setHasMetadata(value);
    applyFilters(searchTerm, mediaTypeFilter, statusFilter, yearFilter, value, hasNewName);
  };

  const handleNewNameChange = (e) => {
    const value = e.target.value;
    setHasNewName(value);
    applyFilters(searchTerm, mediaTypeFilter, statusFilter, yearFilter, hasMetadata, value);
  };

  const applyFilters = (search, type, status, year, metadata, newName) => {
    if (!onFilterChange) return;

    const filtered = files.filter(file => {
      // Search filter
      if (search) {
        const searchLower = search.toLowerCase();
        const matchesSearch = 
          (file.original_name || '').toLowerCase().includes(searchLower) ||
          (file.new_name || '').toLowerCase().includes(searchLower) ||
          (file.parsed_info?.title || '').toLowerCase().includes(searchLower) ||
          (file.file_name || '').toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Media type filter
      if (type !== 'all' && file.media_type !== type) {
        return false;
      }

      // Status filter
      if (status !== 'all' && file.status !== status) {
        return false;
      }

      // Year filter
      if (year) {
        const fileYear = file.parsed_info?.year || file.metadata?.year;
        if (!fileYear || String(fileYear) !== year) {
          return false;
        }
      }

      // Has metadata filter
      if (metadata === 'yes' && !file.metadata) {
        return false;
      }
      if (metadata === 'no' && file.metadata) {
        return false;
      }

      // Has new name filter
      if (newName === 'yes' && !file.new_name) {
        return false;
      }
      if (newName === 'no' && file.new_name) {
        return false;
      }

      return true;
    });

    onFilterChange(filtered);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setMediaTypeFilter('all');
    setStatusFilter('all');
    setYearFilter('');
    setHasMetadata('all');
    setHasNewName('all');
    if (onFilterChange) {
      onFilterChange(files);
    }
  };

  // Get unique media types, statuses, and years
  const mediaTypes = ['all', ...new Set(files.map(f => f.media_type).filter(Boolean))];
  const statuses = ['all', ...new Set(files.map(f => f.status).filter(Boolean))];
  const years = ['', ...new Set(files.map(f => f.parsed_info?.year || f.metadata?.year).filter(Boolean).sort().reverse())];

  const hasActiveFilters = searchTerm || mediaTypeFilter !== 'all' || statusFilter !== 'all' || yearFilter || hasMetadata !== 'all' || hasNewName !== 'all';

  return (
    <div className="file-filter">
      <div className="filter-row">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search files..."
            value={searchTerm}
            onChange={handleSearchChange}
          />
        </div>

        <div className="filter-group">
          <label>Media Type</label>
          <select
            className="filter-select"
            value={mediaTypeFilter}
            onChange={handleMediaTypeChange}
          >
            {mediaTypes.map(type => (
              <option key={type} value={type}>
                {type === 'all' ? 'All Types' : type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Status</label>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={handleStatusChange}
          >
            {statuses.map(status => (
              <option key={status} value={status}>
                {status === 'all' ? 'All Status' : status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Year</label>
          <select
            className="filter-select"
            value={yearFilter}
            onChange={handleYearChange}
          >
            <option value="">All Years</option>
            {years.map(year => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Has Metadata</label>
          <select
            className="filter-select"
            value={hasMetadata}
            onChange={handleMetadataChange}
          >
            <option value="all">All</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Has New Name</label>
          <select
            className="filter-select"
            value={hasNewName}
            onChange={handleNewNameChange}
          >
            <option value="all">All</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button className="clear-filters-btn" onClick={clearFilters} title="Clear Filters">
            ✕ Clear
          </button>
        )}
      </div>

      {hasActiveFilters && (
        <div className="filter-info">
          Showing {files.filter(f => {
            if (searchTerm) {
              const searchLower = searchTerm.toLowerCase();
              if (!(
                (f.original_name || '').toLowerCase().includes(searchLower) ||
                (f.new_name || '').toLowerCase().includes(searchLower) ||
                (f.parsed_info?.title || '').toLowerCase().includes(searchLower)
              )) return false;
            }
            if (mediaTypeFilter !== 'all' && f.media_type !== mediaTypeFilter) return false;
            if (statusFilter !== 'all' && f.status !== statusFilter) return false;
            if (yearFilter) {
              const fileYear = f.parsed_info?.year || f.metadata?.year;
              if (!fileYear || String(fileYear) !== yearFilter) return false;
            }
            if (hasMetadata === 'yes' && !f.metadata) return false;
            if (hasMetadata === 'no' && f.metadata) return false;
            if (hasNewName === 'yes' && !f.new_name) return false;
            if (hasNewName === 'no' && f.new_name) return false;
            return true;
          }).length} of {files.length} files
        </div>
      )}
    </div>
  );
}

export default FileFilter;

