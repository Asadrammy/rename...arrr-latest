import React, { useState, useMemo } from 'react';
import { Search, Filter, Star, Plus, FileText, Grid3x3, Folder, MessageCircle, Play, Settings, ChevronUp, ChevronDown } from 'lucide-react';
import './TMMListView.css';

function TMMListView({ 
  files = [], 
  onFileSelect, 
  selectedIndex,
  searchPlaceholder = 'Search...',
  onSearchScrape,
  onEdit,
  onRename,
  onUpdateSource,
  mediaType = 'movie'
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [sortColumn, setSortColumn] = useState('title');
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterYear, setFilterYear] = useState('');
  const [filterGenre, setFilterGenre] = useState('');

  const filteredAndSortedFiles = useMemo(() => {
    let filtered = files.filter(file => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const title = (file.parsed_info?.title || file.name || file.file_name || file.original_name || '').toLowerCase();
        if (!title.includes(query)) return false;
      }
      
      // Year filter
      if (filterYear) {
        const fileYear = file.parsed_info?.year || file.metadata?.year || '';
        if (fileYear.toString() !== filterYear) return false;
      }
      
      // Genre filter
      if (filterGenre) {
        const genres = file.metadata?.genres || [];
        if (!genres.some(g => g.toLowerCase().includes(filterGenre.toLowerCase()))) return false;
      }
      
      return true;
    });

    // Sorting
    filtered.sort((a, b) => {
      let aVal, bVal;
      
      if (sortColumn === 'title') {
        aVal = (a.parsed_info?.title || a.name || a.file_name || '').toLowerCase();
        bVal = (b.parsed_info?.title || b.name || b.file_name || '').toLowerCase();
      } else if (sortColumn === 'year') {
        aVal = parseInt(a.parsed_info?.year || a.metadata?.year || '0') || 0;
        bVal = parseInt(b.parsed_info?.year || b.metadata?.year || '0') || 0;
      } else {
        return 0;
      }
      
      if (sortDirection === 'asc') {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
      } else {
        return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
      }
    });

    return filtered;
  }, [files, searchQuery, filterYear, filterGenre, sortColumn, sortDirection]);

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const handleIconClick = (e, iconType, file, index) => {
    e.stopPropagation();
    
    switch (iconType) {
      case 'search':
        onSearchScrape?.('selected', file, index);
        break;
      case 'edit':
        onEdit?.('edit-movie', file, index);
        break;
      case 'play':
        // Open file location or play
        if (file.file_path && window.electronAPI?.shell?.openPath) {
          window.electronAPI.shell.openPath(file.file_path);
        }
        break;
      case 'folder':
        // Open folder
        if (file.file_path) {
          const path = file.file_path;
          const lastSlash = Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/'));
          const folderPath = lastSlash > 0 ? path.substring(0, lastSlash) : path;
          if (window.electronAPI?.shell?.openPath) {
            window.electronAPI.shell.openPath(folderPath);
          }
        }
        break;
      default:
        break;
    }
  };

  return (
    <div className="tmm-list-view">
      <div className="tmm-list-header">
        <div className="tmm-list-tabs">
          <button className="tmm-tab active">Movies</button>
        </div>
        <div className="tmm-list-controls">
          <div className="tmm-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button 
            className="tmm-filter-btn"
            onClick={() => setShowFilter(!showFilter)}
          >
            <Filter size={16} />
            Filter
            <span className="tmm-filter-arrow">▾</span>
          </button>
        </div>
      </div>
      {showFilter && (
        <div className="tmm-filter-panel">
          <div className="tmm-filter-row">
            <label>Year:</label>
            <input
              type="text"
              placeholder="Filter by year"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="tmm-filter-input"
            />
          </div>
          <div className="tmm-filter-row">
            <label>Genre:</label>
            <input
              type="text"
              placeholder="Filter by genre"
              value={filterGenre}
              onChange={(e) => setFilterGenre(e.target.value)}
              className="tmm-filter-input"
            />
          </div>
          <button
            className="tmm-filter-clear"
            onClick={() => {
              setFilterYear('');
              setFilterGenre('');
            }}
          >
            Clear Filters
          </button>
        </div>
      )}

      <div className="tmm-list-table-container">
        <table className="tmm-list-table">
          <thead>
            <tr>
              <th 
                className="tmm-col-title tmm-sortable"
                onClick={() => handleSort('title')}
              >
                Title
                {sortColumn === 'title' && (
                  <span className="tmm-sort-indicator">
                    {sortDirection === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </span>
                )}
              </th>
              <th 
                className="tmm-col-year tmm-sortable"
                onClick={() => handleSort('year')}
              >
                Year
                {sortColumn === 'year' && (
                  <span className="tmm-sort-indicator">
                    {sortDirection === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </span>
                )}
              </th>
              <th className="tmm-col-icons">
                <div className="tmm-icon-columns">
                  <span title="Rating"><Star size={14} /></span>
                  <span title="New"><Plus size={14} /></span>
                  <span title="NFO"><FileText size={14} /></span>
                  <span title="Images"><Grid3x3 size={14} /></span>
                  <span title="Folder"><Folder size={14} /></span>
                  <span title="Comments"><MessageCircle size={14} /></span>
                  <span title="Play"><Play size={14} /></span>
                  <span title="Edit"><Settings size={14} /></span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedFiles.length === 0 ? (
              <>
                {/* Show empty striped rows like tinyMediaManager */}
                {Array.from({ length: 25 }).map((_, idx) => (
                  <tr key={`empty-${idx}`} className="tmm-empty-row">
                    <td className="tmm-col-title"></td>
                    <td className="tmm-col-year"></td>
                    <td className="tmm-col-icons">
                      <div className="tmm-icon-columns">
                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </td>
                  </tr>
                ))}
              </>
            ) : (
              filteredAndSortedFiles.map((file, index) => {
                const originalIndex = files.indexOf(file);
                const isSelected = selectedIndex === originalIndex;
                const title = file.parsed_info?.title || file.name || file.file_name || 'Unknown';
                const year = file.parsed_info?.year || file.metadata?.year || '';
                const hasNFO = file.metadata?.nfo_file || false;
                const hasImages = file.metadata?.has_images || false;
                const rating = file.metadata?.rating || file.metadata?.vote_average;
                
                return (
                  <tr
                    key={originalIndex}
                    className={isSelected ? 'selected' : ''}
                    onClick={() => onFileSelect?.(originalIndex)}
                  >
                    <td className="tmm-col-title">{title}</td>
                    <td className="tmm-col-year">{year}</td>
                    <td className="tmm-col-icons">
                      <div className="tmm-icon-columns">
                        <span 
                          title={rating ? `Rating: ${rating}` : 'No rating'}
                          className={rating ? 'has-rating' : ''}
                          onClick={(e) => handleIconClick(e, 'rating', file, originalIndex)}
                        >
                          <Star size={14} fill={rating ? '#ffd700' : 'none'} />
                        </span>
                        <span title="New"><Plus size={14} /></span>
                        <span 
                          title={hasNFO ? 'Has NFO' : 'No NFO'}
                          className={hasNFO ? 'has-nfo' : ''}
                        >
                          <FileText size={14} />
                        </span>
                        <span 
                          title={hasImages ? 'Has images' : 'No images'}
                          className={hasImages ? 'has-images' : ''}
                        >
                          <Grid3x3 size={14} />
                        </span>
                        <span 
                          title="Open folder"
                          onClick={(e) => handleIconClick(e, 'folder', file, originalIndex)}
                          className="tmm-icon-clickable"
                        >
                          <Folder size={14} />
                        </span>
                        <span title="Comments"><MessageCircle size={14} /></span>
                        <span 
                          title="Play/Open file"
                          onClick={(e) => handleIconClick(e, 'play', file, originalIndex)}
                          className="tmm-icon-clickable"
                        >
                          <Play size={14} />
                        </span>
                        <span 
                          title="Edit"
                          onClick={(e) => handleIconClick(e, 'edit', file, originalIndex)}
                          className="tmm-icon-clickable"
                        >
                          <Settings size={14} />
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="tmm-list-footer">
        <span>{mediaType === 'movie' ? 'Movies' : 'TV Shows'}: {filteredAndSortedFiles.length} of {files.length}</span>
      </div>
    </div>
  );
}

export default TMMListView;

