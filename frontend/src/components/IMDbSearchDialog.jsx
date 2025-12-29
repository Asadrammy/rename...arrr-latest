import React, { useState, useEffect } from 'react';
import './IMDbSearchDialog.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function IMDbSearchDialog({ isOpen, onClose, onSelect, initialQuery = '' }) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && initialQuery) {
      handleSearch(initialQuery);
    }
  }, [isOpen]);

  const handleSearch = async (query = searchQuery) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/metadata/search/imdb?query=${encodeURIComponent(query)}&limit=20`
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      setResults(data.results || []);
    } catch (err) {
      console.error('Error searching IMDb:', err);
      setError(err.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleSelect = (result) => {
    if (onSelect) {
      onSelect(result);
    }
    onClose();
  };

  const handleOpenInBrowser = (url) => {
    if (window.electronAPI && window.electronAPI.isElectron) {
      window.electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="imdb-search-overlay" onClick={onClose}>
      <div className="imdb-search-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="imdb-search-header">
          <h2>IMDb Search</h2>
          <button className="imdb-search-close" onClick={onClose}>×</button>
        </div>

        <div className="imdb-search-input-container">
          <input
            type="text"
            className="imdb-search-input"
            placeholder="Search for movies or TV shows..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            autoFocus
          />
          <button
            className="imdb-search-button"
            onClick={() => handleSearch()}
            disabled={loading || !searchQuery.trim()}
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {error && (
          <div className="imdb-search-error">
            Error: {error}
          </div>
        )}

        <div className="imdb-search-results">
          {loading && (
            <div className="imdb-search-loading">
              Searching IMDb...
            </div>
          )}

          {!loading && results.length === 0 && searchQuery && !error && (
            <div className="imdb-search-empty">
              No results found. Try a different search term.
            </div>
          )}

          {!loading && results.length > 0 && (
            <div className="imdb-results-list">
              {results.map((result, index) => (
                <div
                  key={result.imdb_id || index}
                  className="imdb-result-item"
                  onClick={() => handleSelect(result)}
                >
                  <div className="imdb-result-content">
                    <div className="imdb-result-title">
                      {result.title}
                      {result.year && (
                        <span className="imdb-result-year"> ({result.year})</span>
                      )}
                    </div>
                    {result.type && (
                      <div className="imdb-result-type">{result.type}</div>
                    )}
                  </div>
                  <div className="imdb-result-actions">
                    <button
                      className="imdb-result-open"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenInBrowser(result.url);
                      }}
                      title="Open in browser"
                    >
                      🔗
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !searchQuery && (
            <div className="imdb-search-placeholder">
              Enter a movie or TV show title to search IMDb
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default IMDbSearchDialog;

