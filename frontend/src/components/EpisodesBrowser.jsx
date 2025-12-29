import React, { useState, useEffect } from 'react';
import './EpisodesBrowser.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

const formatAirDate = (value) => {
  if (!value) return 'Unknown air date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString();
};

function EpisodesBrowser({ fileInfo, metadata }) {
  const isSeries = !!fileInfo && ['series', 'anime'].includes((fileInfo.media_type || '').toLowerCase());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [availableSeasons, setAvailableSeasons] = useState([]);
  const [selectedShow, setSelectedShow] = useState(null);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [seasonEpisodes, setSeasonEpisodes] = useState([]);
  const [seasonLoading, setSeasonLoading] = useState(false);
  const [seasonError, setSeasonError] = useState('');
  const [activeFileKey, setActiveFileKey] = useState('');

  useEffect(() => {
    if (!fileInfo || !isSeries) {
      if (activeFileKey) {
        setActiveFileKey('');
      }
      return;
    }

    const key = `${fileInfo.file_path || fileInfo.file_name || ''}:${metadata?.title || ''}`;
    if (key && key !== activeFileKey) {
      setActiveFileKey(key);
      const baseTitle = metadata?.title || fileInfo?.parsed_info?.title || fileInfo?.file_name || '';
      setSearchQuery(baseTitle);
      setSearchResults([]);
      setSelectedShow(null);
      setAvailableSeasons([]);
      setSelectedSeason(null);
      setSeasonEpisodes([]);
      setSearchError('');
      setSeasonError('');
    }
  }, [
    fileInfo?.file_path,
    fileInfo?.file_name,
    fileInfo?.parsed_info?.title,
    metadata?.title,
    isSeries,
    activeFileKey,
  ]);

  useEffect(() => {
    if (!selectedShow || selectedSeason == null) {
      setSeasonEpisodes([]);
      return;
    }

    let cancelled = false;
    const loadEpisodes = async () => {
      setSeasonLoading(true);
      setSeasonError('');
      try {
        const response = await fetch(`${API_BASE_URL}/api/tmdb/tv/${selectedShow.id}/season/${selectedSeason}?language=en-US`);
        if (!response.ok) {
          const text = await response.text();
          throw new Error(text || `HTTP ${response.status}`);
        }
        const data = await response.json();
        if (!cancelled) {
          setSeasonEpisodes(data.episodes || []);
        }
      } catch (err) {
        if (!cancelled) {
          setSeasonError(err.message || 'Unable to load season data.');
          setSeasonEpisodes([]);
        }
      } finally {
        if (!cancelled) {
          setSeasonLoading(false);
        }
      }
    };

    loadEpisodes();
    return () => {
      cancelled = true;
    };
  }, [selectedShow, selectedSeason]);

  const determineDefaultSeason = (seasons) => {
    const parsedSeason = Number(fileInfo?.parsed_info?.season || fileInfo?.parsed_info?.disc || 0);
    if (parsedSeason && seasons.some((season) => season.season_number === parsedSeason)) {
      return parsedSeason;
    }
    const normalizedSeasons = seasons
      .filter((season) => typeof season.season_number === 'number')
      .sort((a, b) => a.season_number - b.season_number);

    return normalizedSeasons.length ? normalizedSeasons[0].season_number : null;
  };

  const handleSearch = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchError('Enter a series title to search.');
      return;
    }
    setSearchError('');
    setSearchLoading(true);
    setSearchResults([]);
    setSelectedShow(null);
    setAvailableSeasons([]);
    setSelectedSeason(null);
    setSeasonEpisodes([]);
    setSeasonError('');

    try {
      const params = new URLSearchParams({
        query: trimmed,
        media_type: 'tv',
        language: 'en-US',
        page: '1',
      });
      const response = await fetch(`${API_BASE_URL}/api/tmdb/search?${params.toString()}`);
      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || `HTTP ${response.status}`);
      }
      const data = await response.json();
      setSearchResults(data.results || []);
    } catch (err) {
      setSearchError(err.message || 'Search failed. Try again later.');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleShowSelect = async (show) => {
    if (!show?.id) {
      return;
    }
    setSelectedShow(null);
    setAvailableSeasons([]);
    setSelectedSeason(null);
    setSeasonEpisodes([]);
    setSeasonError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/tmdb/tv/${show.id}?language=en-US`);
      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || `HTTP ${response.status}`);
      }
      const showDetails = await response.json();
      const seasons = Array.isArray(showDetails.seasons) ? showDetails.seasons : [];
      const defaultSeason = determineDefaultSeason(seasons);
      setAvailableSeasons(seasons);
      setSelectedShow({
        ...showDetails,
        title: showDetails.title || show.title || show.name,
      });
      setSelectedSeason(defaultSeason);
    } catch (err) {
      setSeasonError(err.message || 'Unable to load show details.');
    }
  };

  const hasFile = !!fileInfo;
  const hasSeries = hasFile && isSeries;

  return (
    <div className="episodes-browser">
      <div className="episodes-header">
        <div>
          <h3>Episode Browser</h3>
          <p className="episodes-note">
            Search TMDB like TinyMediaManager to browse seasons and episode details.
          </p>
          {hasSeries ? (
            <p className="episodes-note-secondary">
              A series file is selected, so the search input is prefilled with its title.
            </p>
          ) : hasFile ? (
            <p className="episodes-note-secondary">
              The selected file is not recognized as TV/anime; use the search box to browse anyway.
            </p>
          ) : (
            <p className="episodes-note-secondary">
              Search manually or select a series/anime file to seed the best match before browsing.
            </p>
          )}
        </div>
        <button className="episodes-open-external" type="button" onClick={() => window.open('https://www.tinymediamanager.org/', '_blank')}>
          Visit TinyMediaManager
        </button>
      </div>

      <div className="episodes-search-row">
        <input
          type="text"
          placeholder="Search for a TV show (e.g. Attack on Titan)"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />
        <button onClick={handleSearch} disabled={searchLoading}>
          {searchLoading ? 'Searching…' : 'Search'}
        </button>
      </div>

      {searchError && <p className="episodes-error">{searchError}</p>}

      <div className="episodes-grid">
        <div className="episodes-results">
          <div className="episodes-results-header">
            <span>Search Results</span>
            <span className="episodes-results-count">
              {searchResults.length} result{searchResults.length === 1 ? '' : 's'}
            </span>
          </div>
          {searchLoading && <p className="episodes-loading">Searching TMDB…</p>}
          {!searchLoading && searchResults.length === 0 && (
            <p className="episodes-placeholder">Use the search field above to look up a series.</p>
          )}
          <div className="episodes-results-list">
            {searchResults.map((result) => (
              <button
                key={result.id}
                className={`episodes-result-card ${selectedShow?.id === result.id ? 'active' : ''}`}
                type="button"
                onClick={() => handleShowSelect(result)}
              >
                <div className="episodes-result-poster">
                  {result.poster_url ? (
                    <img src={result.poster_url} alt={`${result.title} poster`} />
                  ) : (
                    <span>No image</span>
                  )}
                </div>
                <div className="episodes-result-content">
                  <strong>{result.title}</strong>
                  <span className="episodes-result-meta">
                    {result.first_air_date ? `First aired ${result.first_air_date}` : 'Unknown premiere'}
                  </span>
                  <p>
                    {result.overview || 'No overview available.'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="episodes-details">
          {selectedShow ? (
            <>
              <div className="episodes-show-card">
                <div className="episodes-show-poster">
                  {selectedShow.poster_url ? (
                    <img src={selectedShow.poster_url} alt={`${selectedShow.title} poster`} />
                  ) : (
                    <span>No poster</span>
                  )}
                </div>
                <div className="episodes-show-copy">
                  <h4>{selectedShow.title}</h4>
                  <p>{selectedShow.overview || 'No overview provided.'}</p>
                  <div className="episodes-show-meta">
                    <span>{selectedShow.status || 'Status unknown'}</span>
                    <span>{selectedShow.first_air_date ? `First aired ${selectedShow.first_air_date}` : ''}</span>
                  </div>
                </div>
              </div>

              <div className="episodes-season-controls">
                <label htmlFor="episode-season-select">Season</label>
                <select
                  id="episode-season-select"
                  value={selectedSeason ?? ''}
                  onChange={(event) => setSelectedSeason(Number(event.target.value))}
                  disabled={!availableSeasons.length}
                >
                  {availableSeasons.map((season) => (
                    <option key={`season-${season.season_number}`} value={season.season_number}>
                      Season {season.season_number}{season.episode_count ? ` (${season.episode_count} eps)` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {seasonError && <p className="episodes-error">{seasonError}</p>}

              {seasonLoading ? (
                <p className="episodes-loading">Loading episodes…</p>
              ) : (
                <div className="episodes-season-episodes">
                  {seasonEpisodes.length === 0 ? (
                    <p className="episodes-placeholder">
                      {selectedSeason ? 'No episode information is available for this season yet.' : 'Select a season to see episodes.'}
                    </p>
                  ) : (
                    seasonEpisodes.map((episode) => (
                      <article key={episode.id || `${selectedSeason}-${episode.episode_number}`} className="episodes-episode-card">
                        <div className="episodes-episode-index">
                          S{String(selectedSeason).padStart(2, '0')}E{String(episode.episode_number || 0).padStart(2, '0')}
                        </div>
                        <div className="episodes-episode-body">
                          <h5>{episode.title || `Episode ${episode.episode_number}`}</h5>
                          <p>{episode.overview || 'No synopsis available.'}</p>
                          <div className="episodes-episode-meta">
                            <span>{formatAirDate(episode.air_date)}</span>
                            {episode.runtime && <span>{episode.runtime} min</span>}
                          </div>
                        </div>
                        {episode.still_url && (
                          <div className="episodes-episode-still">
                            <img src={episode.still_url} alt={`S${selectedSeason}E${episode.episode_number} still`} />
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="episodes-placeholder">
              Select a search result to load show details and seasons.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default EpisodesBrowser;

