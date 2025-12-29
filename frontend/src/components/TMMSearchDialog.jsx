import React, { useState, useEffect } from 'react';
import { Search, X, Film, Tv, Loader } from 'lucide-react';
import './TMMSearchDialog.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function TMMSearchDialog({ isOpen, onClose, onSelect, initialQuery = '', mediaType = 'movie' }) {
  const [query, setQuery] = useState(initialQuery);
  const [searchType, setSearchType] = useState(mediaType);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [year, setYear] = useState('');

  useEffect(() => {
    if (isOpen && initialQuery) {
      handleSearch();
    }
  }, [isOpen]);

  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const params = new URLSearchParams({
        query: query.trim(),
        media_type: searchType,
        limit: '20'
      });
      if (year.trim()) {
        params.append('year', year.trim());
      }

      const response = await fetch(`${API_BASE_URL}/api/metadata/search/browse?${params}`);
      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`);
      }

      const data = await response.json();
      setResults(data.results || []);
    } catch (err) {
      console.error('Search error:', err);
      setError(err.message || 'Failed to search. Please try again.');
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
    onSelect?.(result);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="tmm-search-dialog-overlay" onClick={onClose}>
      <div className="tmm-search-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="tmm-search-dialog-header">
          <h2>Search & Scrape</h2>
          <button className="tmm-search-dialog-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="tmm-search-dialog-content">
          <div className="tmm-search-controls">
            <div className="tmm-search-type-selector">
              <button
                className={`tmm-search-type-btn ${searchType === 'movie' ? 'active' : ''}`}
                onClick={() => setSearchType('movie')}
              >
                <Film size={16} />
                Movies
              </button>
              <button
                className={`tmm-search-type-btn ${searchType === 'tv' ? 'active' : ''}`}
                onClick={() => setSearchType('tv')}
              >
                <Tv size={16} />
                TV Shows
              </button>
            </div>

            <div className="tmm-search-input-group">
              <div className="tmm-search-input-wrapper">
                <Search size={18} className="tmm-search-icon" />
                <input
                  type="text"
                  className="tmm-search-input"
                  placeholder={`Search ${searchType === 'movie' ? 'movies' : 'TV shows'}...`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  autoFocus
                />
              </div>
              <input
                type="text"
                className="tmm-search-year-input"
                placeholder="Year (optional)"
                value={year}
                onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))}
                maxLength={4}
              />
              <button className="tmm-search-btn" onClick={handleSearch} disabled={loading}>
                {loading ? <Loader size={16} className="spinning" /> : <Search size={16} />}
                Search
              </button>
            </div>
          </div>

          {error && (
            <div className="tmm-search-error">
              {error}
            </div>
          )}

          <div className="tmm-search-results">
            {loading && (
              <div className="tmm-search-loading">
                <Loader size={24} className="spinning" />
                <span>Searching...</span>
              </div>
            )}

            {!loading && results.length === 0 && query && !error && (
              <div className="tmm-search-empty">
                No results found. Try a different search term.
              </div>
            )}

            {!loading && results.length > 0 && (
              <div className="tmm-search-results-list">
                {results.map((result, index) => (
                  <div
                    key={`${result.source}-${result.id}-${index}`}
                    className="tmm-search-result-item"
                    onClick={() => handleSelect(result)}
                  >
                    <div className="tmm-search-result-poster">
                      {result.poster_url ? (
                        <img src={result.poster_url} alt={result.title} />
                      ) : (
                        <div className="tmm-search-result-poster-placeholder">
                          <Film size={32} />
                        </div>
                      )}
                    </div>
                    <div className="tmm-search-result-info">
                      <div className="tmm-search-result-title">
                        {result.title}
                        {result.original_title && result.original_title !== result.title && (
                          <span className="tmm-search-result-original"> ({result.original_title})</span>
                        )}
                      </div>
                      <div className="tmm-search-result-meta">
                        {result.year && <span>{result.year}</span>}
                        {result.vote_average && (
                          <span className="tmm-search-result-rating">
                            ⭐ {result.vote_average.toFixed(1)}
                          </span>
                        )}
                        <span className="tmm-search-result-source">{result.source?.toUpperCase()}</span>
                      </div>
                      {result.overview && (
                        <div className="tmm-search-result-overview">
                          {result.overview.length > 150
                            ? `${result.overview.substring(0, 150)}...`
                            : result.overview}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TMMSearchDialog;

