import React, { useState, useEffect } from 'react';
import EpisodesBrowser from './EpisodesBrowser';
import './MetadataPanel.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

const FETCH_MENU_SECTIONS = [
  {
    id: 'episode',
    title: 'Episode Mode',
    tabIcon: '📺',
    highlight: true,
    links: [
      { label: 'TheTVDB', icon: '📺', href: 'https://www.thetvdb.com/' },
      { label: 'AniDB', icon: '🐉', href: 'https://anidb.net/' },
      { label: 'TheMovieDB', icon: '🎬', href: 'https://www.themoviedb.org/' },
      { label: 'TVmaze', icon: '📡', href: 'https://www.tvmaze.com/' },
    ],
  },
  {
    id: 'movie',
    title: 'Movie Mode',
    tabIcon: '🎬',
    highlight: true,
    links: [
      { label: 'TheMovieDB', icon: '🎬', href: 'https://www.themoviedb.org/' },
      { label: 'OMDb', icon: '🎞', href: 'https://www.omdbapi.com/' },
    ],
  },
  {
    id: 'music',
    title: 'Music Mode',
    tabIcon: '🎵',
    highlight: true,
    links: [
      { label: 'AcoustID', icon: '🎧', href: 'https://acoustid.org/' },
      { label: 'ID3 Tags', icon: '🎼', href: 'https://en.wikipedia.org/wiki/ID3' },
    ],
  },
  {
    id: 'smart',
    title: 'Smart Mode',
    tabIcon: '🧠',
    highlight: true,
    links: [
      { label: 'Automatic', icon: '🤖', action: () => alert('Automatic mode will be available soon.') },
      { label: 'Attributes', icon: '🧭', action: () => alert('Attributes page is coming soon.') },
    ],
  },
  {
    id: 'options',
    title: 'Options',
    tabIcon: '⚙️',
    links: [
      { label: 'Edit Format', icon: '📝', action: () => alert('Format editor is still in progress.') },
      { label: 'Preferences', icon: '⚙️', action: () => alert('Preferences are not available yet.') },
    ],
  },
];

const SEARCH_SOURCES = [
  { value: 'tmdb', label: 'themoviedb.org' },
  { value: 'imdb', label: 'imdb.com' },
  { value: 'thetvdb', label: 'thetvdb.com' },
  { value: 'tvmaze', label: 'tvmaze.com' },
  { value: 'hdtrailers', label: 'hdtrailers.com' },
];

const SEARCH_LANGUAGES = [
  { value: 'en', label: 'English (United States) (en)' },
  { value: 'de', label: 'German (de)' },
  { value: 'es', label: 'Spanish (es)' },
];

function MetadataPanel({ fileInfo, onMetadataFetched }) {
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('details');
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [searchResults, setSearchResults] = useState([]);
  const [activeSearchResultIndex, setActiveSearchResultIndex] = useState(0);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScraper, setSearchScraper] = useState('tmdb');
  const [searchLanguage, setSearchLanguage] = useState('en');
  const [searchError, setSearchError] = useState('');
  const [artworkPicker, setArtworkPicker] = useState({
    open: false,
    type: 'poster',
    filter: 'any',
    language: 'en',
  });
  const [artworkMessage, setArtworkMessage] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');

  const handleFetchMetadata = async () => {
    if (!fileInfo) {
      alert('Please select a file first');
      return;
    }

    if (fileInfo.status !== 'identified' && fileInfo.status !== 'ready') {
      alert('Please identify this file first before fetching metadata');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const filePath = fileInfo.file_path || fileInfo.path;
      if (!filePath) {
        throw new Error('File path is missing. Please identify the file again.');
      }

      const fileInfoPayload = {
        file_path: filePath,
        file_name: fileInfo.file_name || fileInfo.name || fileInfo.original_name,
        file_extension: fileInfo.file_extension || (fileInfo.name ? '.' + fileInfo.name.split('.').pop() : ''),
        file_size: fileInfo.file_size || fileInfo.size || 0,
        file_hash: fileInfo.file_hash || '',
        media_type: fileInfo.media_type || null,
        parsed_info: fileInfo.parsed_info || {},
        mediainfo: fileInfo.mediainfo || {},
        confidence: fileInfo.confidence || 0
      };

      const response = await fetch(`${API_BASE_URL}/api/metadata/fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          file_info: fileInfoPayload,
          use_cache: false,
        }),
      });

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const errorData = await response.json();
          if (errorData.detail) {
            errorMessage = errorData.detail;
          }
        } catch {
          errorMessage = response.statusText || `HTTP ${response.status}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      const fetchedMetadata = data.metadata || null;
      setMetadata(fetchedMetadata);
      if (onMetadataFetched) {
        fetchedMetadata && onMetadataFetched(fetchedMetadata);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching metadata:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateNFO = async () => {
    if (!metadata) {
      alert('Please fetch metadata first');
      return;
    }

    try {
      const filePath = fileInfo.file_path;
      const nfoPath = filePath.replace(/\.[^/.]+$/, '.nfo');

      const response = await fetch(`${API_BASE_URL}/api/nfo/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          metadata: {
            ...metadata,
            media_type: fileInfo.media_type,
            file_info: fileInfo
          },
          output_path: nfoPath,
          format: 'kodi',
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const fileName = data.output_path.split(/[/\\]/).pop();
      alert(`✅ NFO file generated successfully!\n\nFile: ${fileName}\nLocation: ${data.output_path}`);
    } catch (err) {
      alert(`Error generating NFO: ${err.message}`);
      console.error('Error generating NFO:', err);
    }
  };

  const handleDownloadImages = async () => {
    if (!metadata) {
      alert('Please fetch metadata first');
      return;
    }

    try {
      const filePath = fileInfo.file_path;
      if (!filePath) {
        throw new Error('File path is missing');
      }

      const response = await fetch(`${API_BASE_URL}/api/images/organize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          metadata: { ...metadata, media_type: fileInfo.media_type },
          media_path: filePath,
          image_types: ['poster', 'fanart'],
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const results = data.results || data;
      const successCount = data.success_count !== undefined ? data.success_count : Object.values(results).filter(v =>
        typeof v === 'object' ? v.success : v
      ).length;
      const totalCount = data.total !== undefined ? data.total : Object.keys(results).length;
      const failed = data.failed || Object.keys(results).filter(k => {
        const v = results[k];
        return typeof v === 'object' ? !v.success : !v;
      });

      const basePath = data.base_path || filePath.substring(0, filePath.lastIndexOf('\\') || filePath.lastIndexOf('/'));
      const imagePaths = data.image_paths || {};
      const successfulImages = data.successful || [];

      let message = '';
      if (successCount === totalCount) {
        message = `✅ Successfully downloaded ${successCount} image(s)\n\n`;
      } else {
        const failedList = failed.length > 0 ? `\n\nFailed: ${failed.join(', ')}` : '';
        message = `⚠️ Downloaded ${successCount} of ${totalCount} image(s)${failedList}\n\n`;
      }

      message += `📁 Saved to: ${basePath}\n\n`;
      message += `Files:\n`;
      successfulImages.forEach(imgType => {
        const path = imagePaths[imgType] || `${basePath}\\${imgType}.jpg`;
        const fileName = path.split(/[/\\]/).pop();
        message += `  • ${fileName}\n`;
      });

      alert(message);
    } catch (err) {
      alert(`Error downloading images: ${err.message}`);
      console.error('Error downloading images:', err);
    }
  };

  useEffect(() => {
    if (metadata) {
      setActiveTab('details');
      setSelectedMediaIndex(0);
    }
  }, [metadata]);

  const formatValue = (value) => {
    if (value === undefined || value === null) {
      return '';
    }
    if (Array.isArray(value)) {
      return value.filter(Boolean).join(', ');
    }
    if (typeof value === 'object') {
      if (value.name) {
        return value.name;
      }
      if (value.title) {
        return value.title;
      }
      try {
        return JSON.stringify(value);
      } catch {
        return '';
      }
    }
    return String(value);
  };

  const renderField = (label, value, options = {}) => {
    const displayValue = formatValue(value);
    const placeholder = options.placeholder || '';
    return (
      <div className="metadata-field">
        <div className="metadata-field-label-row">
          <label>{label}</label>
          {options.showLock && (
            <input type="checkbox" disabled className="metadata-lock-checkbox" />
          )}
        </div>
        {options.type === 'textarea' ? (
          <textarea readOnly value={displayValue} placeholder={placeholder} />
        ) : (
          <input type="text" readOnly value={displayValue} placeholder={placeholder} />
        )}
      </div>
    );
  };

  const formatDisplayDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
    return String(value);
  };

  const ensureArray = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) {
      return value.filter(Boolean);
    }
    if (typeof value === 'string') {
      return value.split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (typeof value === 'object') {
      return [value];
    }
    return [];
  };

  const formatDateTimeDisplay = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }
    return date.toLocaleString();
  };

  const getDetailFields = () => {
    return {
      dateAdded: formatDateTimeDisplay(
        metadata?.date_added || metadata?.added || metadata?.created_at || metadata?.release_date
      ),
      source: metadata?.source || metadata?.provider,
      edition: metadata?.edition || metadata?.version,
      runtime: formatValue(metadata?.runtime || metadata?.duration),
      movieSet: metadata?.collection?.title || metadata?.movie_set,
      tvShowLink: metadata?.tv_show_link || metadata?.tvdb_url || metadata?.tv_link,
      genres: ensureArray(metadata?.genres || metadata?.genre),
      tags: ensureArray(metadata?.tags || metadata?.tag || metadata?.keywords),
      watched: !!metadata?.watched,
      is3D: metadata?.format?.toLowerCase?.().includes('3d') || metadata?.is_3d,
      sourceType: metadata?.source_type || metadata?.media_source,
    };
  };

  const getIdEntries = () => {
    const idFields = [
      { key: 'tmdb_id', label: 'TMDB' },
      { key: 'tt', label: 'IMDb' },
      { key: 'thetvdb_id', label: 'TheTVDB' },
      { key: 'tvmaze_id', label: 'TVMaze' },
      { key: 'mal_id', label: 'MyAnimeList' },
      { key: 'anidb_id', label: 'AniDB' },
      { key: 'kitsu_id', label: 'Kitsu' },
      { key: 'hdtrailers_id', label: 'HD-Trailers' },
    ];

    const results = [];
    const source = metadata || metadata?.raw_metadata || {};
    idFields.forEach(({ key, label }) => {
      const value = source[key] || source[key.toLowerCase()] || metadata?.[key];
      if (value) {
        results.push({ label, value });
      }
    });

    return results;
  };

  const getArtworkLinks = () => {
    const entries = [
      { type: 'Poster', url: metadata?.poster_url || metadata?.poster },
      { type: 'Fanart', url: metadata?.fanart_url || metadata?.fanart },
      { type: 'Banner', url: metadata?.banner_url || metadata?.banner },
      { type: 'Clearart', url: metadata?.clearart_url || metadata?.clearart },
      { type: 'Disc Art', url: metadata?.disc_art_url || metadata?.disc_art },
      { type: 'Logo', url: metadata?.logo_url || metadata?.logo },
      { type: 'Thumb', url: metadata?.thumb_url || metadata?.thumbnail },
    ];

    return entries.filter((entry) => entry.url);
  };

  const getTrailerLinks = () => {
    const trailerSources = metadata?.trailer_urls
      || metadata?.trailers
      || metadata?.videos?.trailers
      || [];
    return ensureArray(trailerSources).map((item) => {
      if (typeof item === 'string') {
        return { label: 'Trailer', url: item };
      }
      return {
        label: item?.name || item?.title || 'Trailer',
        url: item?.url,
      };
    }).filter((entry) => entry.url);
  };

  const getSearchResultId = (result) => {
    return (
      result?.tmdb_id ||
      result?.imdb_id ||
      result?.thetvdb_id ||
      result?.anidb_id ||
      result?.id ||
      null
    );
  };

  const handleSearchMetadata = async () => {
    if (!searchQuery.trim()) {
      setSearchError('Please enter a title to search.');
      return;
    }

    setIsSearchLoading(true);
    setSearchError('');
    try {
      const payload = {
        file_info: {
          parsed_info: { title: searchQuery.trim(), language: searchLanguage },
          file_name: `${searchQuery.trim()}.mkv`,
          media_type: 'movie',
          file_path: fileInfo?.file_path || ''
        },
        use_cache: false,
        preferred_sources: searchScraper ? [searchScraper] : undefined,
      };

      const response = await fetch(`${API_BASE_URL}/api/metadata/fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const newResult = data.metadata;

      if (!newResult) {
        throw new Error('No metadata received from the source.');
      }

      setSearchResults([newResult]);
      setActiveSearchResultIndex(0);
    } catch (err) {
      setSearchError(err.message || 'Search failed. Try again later.');
    } finally {
      setIsSearchLoading(false);
    }
  };

  const handleApplySearchResult = () => {
    const selected = searchResults[activeSearchResultIndex];
    if (!selected) {
      return;
    }
    setMetadata(selected);
    setActiveTab('details');
    setIsSearchModalOpen(false);
  };

  const openArtworkPicker = (type) => {
    setArtworkPicker({ open: true, type, filter: 'any', language: 'en' });
    setArtworkMessage('');
    setImageUrlInput('');
  };

  const closeArtworkPicker = () => {
    setArtworkPicker((prev) => ({ ...prev, open: false }));
  };

  const getArtworkCollection = () => {
    const entries = [];
    const push = (type, url, meta = {}) => {
      if (!url) return;
      entries.push({ type, url, ...meta });
    };

    push('Poster', metadata?.poster_url || metadata?.poster);
    push('Fanart', metadata?.fanart_url || metadata?.fanart);
    push('Banner', metadata?.banner_url || metadata?.banner);
    push('Clearart', metadata?.clearart_url || metadata?.clearart);
    push('Disc Art', metadata?.disc_art_url || metadata?.disc_art);
    push('Logo', metadata?.logo_url || metadata?.logo);
    push('Thumb', metadata?.thumb_url || metadata?.thumbnail);

    if (Array.isArray(metadata?.images?.posters)) {
      metadata.images.posters.forEach((item) => push('Poster', item));
    }
    if (Array.isArray(metadata?.images?.fanarts)) {
      metadata.images.fanarts.forEach((item) => push('Fanart', item));
    }
    if (Array.isArray(metadata?.images?.backs)) {
      metadata.images.backs.forEach((item) => push('Back', item));
    }

    return entries;
  };

  const handleArtworkSelect = (url) => {
    if (!url) return;
    const type = artworkPicker.type;
    if (type === 'poster') {
      setMetadata((prev) => ({ ...prev, poster_url: url }));
    } else if (type === 'fanart') {
      setMetadata((prev) => ({ ...prev, fanart_url: url }));
    }
    setArtworkMessage('Selected image saved to metadata.');
  };

  const handleArtworkUrlApply = () => {
    if (!imageUrlInput.trim()) {
      setArtworkMessage('Enter an image URL to apply.');
      return;
    }
    handleArtworkSelect(imageUrlInput.trim());
    setImageUrlInput('');
  };

  const handleArtworkFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      handleArtworkSelect(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const getMediaFiles = () => {
    const mediaSources = metadata?.media_files
      || metadata?.files
      || metadata?.media
      || metadata?.mediaFiles
      || [];
    return Array.isArray(mediaSources) && mediaSources.length > 0
      ? mediaSources
      : [{
        filename: fileInfo?.file_name || fileInfo?.original_name || 'Current File',
        type: metadata?.media_type || fileInfo?.media_type,
        size: metadata?.file_size || fileInfo?.file_size || fileInfo?.size,
        video: metadata?.mediainfo?.video?.[0],
        audio: metadata?.mediainfo?.audio,
        subtitles: metadata?.mediainfo?.subtitle,
      }];
  };

  const getCastMembers = () => {
    return ensureArray(
      metadata?.cast ||
      metadata?.actors ||
      metadata?.starring ||
      metadata?.performers ||
      metadata?.cast_list
    );
  };

  const renderCheckboxField = (label, checked) => (
    <label className="metadata-checkbox">
      <input type="checkbox" readOnly checked={!!checked} />
      <span>{label}</span>
    </label>
  );

  const renderIdsTable = () => {
    const ids = getIdEntries();
    if (ids.length === 0) {
      return <p className="metadata-placeholder">No IDs recorded yet.</p>;
    }

    return (
      <table className="metadata-ids-table">
        <tbody>
          {ids.map((entry) => (
            <tr key={entry.label}>
              <td>{entry.label}</td>
              <td className="metadata-ids-value">{entry.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const renderTagsBox = (tags) => (
    <textarea
      readOnly
      value={tags.length > 0 ? tags.join('\n') : ''}
      placeholder="Add tags..."
      className="metadata-tags-box"
    />
  );

  const renderDetailsTab = () => {
    const fields = getDetailFields();
    return (
      <div className="metadata-details-tab">
        <div className="metadata-details-form">
          {renderField('Date added', fields.dateAdded)}
          {renderField('Source', fields.source)}
          {renderField('Edition', fields.edition)}
          {renderField('Runtime (min)', fields.runtime)}
          {renderField('Movie set', fields.movieSet)}
          {renderField('TV show link', fields.tvShowLink)}
        </div>
        <div className="metadata-details-side">
          <div className="metadata-details-controls">
            {renderCheckboxField('Watched', fields.watched)}
            {renderCheckboxField('3D', fields.is3D)}
      </div>
          <div className="metadata-details-ids">
            <div className="metadata-section-title">IDs</div>
            {renderIdsTable()}
          </div>
          <div className="metadata-details-tags">
            <div className="metadata-section-title">Tags</div>
            {renderTagsBox(fields.tags)}
          </div>
        </div>
      </div>
    );
  };

  const renderDetails2Tab = () => {
    const fields = getDetailFields();
    return (
      <div className="metadata-details-tab metadata-details2-tab">
        <div className="metadata-details-form">
          {renderField('Genres', fields.genres)}
          {renderField('Production', metadata?.production_company || metadata?.studio)}
          {renderField('Country', metadata?.country)}
          {renderField('Language', metadata?.language)}
          {renderField('Tagline', metadata?.tagline)}
          {renderField('Rating', metadata?.rating || metadata?.score)}
        </div>
        <div className="metadata-details-overview">
          {metadata?.plot && (
            <>
              <div className="metadata-section-title">Plot</div>
              <p className="metadata-details-overview-text">{metadata.plot}</p>
            </>
          )}
          {metadata?.summary && (
            <>
              <div className="metadata-section-title">Summary</div>
              <p className="metadata-details-overview-text">{metadata.summary}</p>
            </>
          )}
      </div>
    </div>
  );
  };

  const renderCastCrewTab = () => {
    const castMembers = getCastMembers();
    const crewMembers = ensureArray(metadata?.crew || metadata?.staff);
    const rows = castMembers.map((member, idx) => ({
      name: member,
      role: 'Cast',
      key: `cast-${idx}`,
    })).concat(
      crewMembers.map((member, idx) => ({
        name: typeof member === 'string' ? member : member.name || member.job,
        role: typeof member === 'string' ? 'Crew' : member.job || 'Crew',
        key: `crew-${idx}`,
      }))
    );

    if (rows.length === 0) {
      return (
    <div className="metadata-tab-body">
          <p className="metadata-placeholder">No cast and crew data available.</p>
        </div>
      );
    }

    return (
      <div className="metadata-tab-body cast-table">
        <div className="cast-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <td>{row.name}</td>
                  <td>{row.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
      </div>
    </div>
  );
  };

  const renderExtraArtworkTab = () => {
    const artwork = getArtworkLinks();
    if (artwork.length === 0) {
      return (
    <div className="metadata-tab-body">
          <p className="metadata-placeholder">No extra artwork available.</p>
        </div>
      );
    }

    return (
      <div className="metadata-tab-body metadata-artwork-tab">
        <div className="metadata-artwork-grid">
          {artwork.map((item, idx) => (
            <div key={`${item.type}-${idx}`} className="metadata-artwork-item">
              <div className="metadata-artwork-preview">
                <img src={item.url} alt={`${item.type} art`} loading="lazy" />
      </div>
              <div className="metadata-artwork-meta">
                <span>{item.type}</span>
                <a href={item.url} target="_blank" rel="noreferrer noopener">
                  Open
                </a>
        </div>
            </div>
          ))}
      </div>
    </div>
  );
  };

  const renderArtworkTrailerTab = () => {
    const artwork = getArtworkLinks();
    const trailers = getTrailerLinks();
    if (artwork.length === 0 && trailers.length === 0) {
      return (
    <div className="metadata-tab-body">
          <p className="metadata-placeholder">No artwork or trailer URLs yet.</p>
        </div>
      );
    }

    return (
      <div className="metadata-tab-body metadata-artwork-trailers-tab">
        <div className="metadata-artwork-trailer-grid">
          {artwork.map((item) => (
            <div key={item.url} className="metadata-artwork-trailer-row">
              <span className="metadata-artwork-trailer-label">{item.type}</span>
              <a href={item.url} target="_blank" rel="noreferrer noopener">
                {item.url}
              </a>
            </div>
          ))}
          {trailers.map((trailer) => (
            <div key={trailer.url} className="metadata-artwork-trailer-row">
              <span className="metadata-artwork-trailer-label">Trailer</span>
              <a href={trailer.url} target="_blank" rel="noreferrer noopener">
                {trailer.label}
              </a>
            </div>
          ))}
      </div>
    </div>
  );
  };

  const renderMediaFilesTab = () => {
    const entries = getMediaFiles();
    const current = entries[selectedMediaIndex] || entries[0];
    const audioTracks = ensureArray(current?.audio);
    const subtitleTracks = ensureArray(current?.subtitles);
    const resolution = current?.resolution || (current?.width && current?.height ? `${current.width}x${current.height}` : '');

    return (
      <div className="metadata-tab-body metadata-media-tab">
        <div className="media-files-layout">
          <div className="media-files-list">
            {entries.map((entry, idx) => (
              <div
                key={`${entry.filename}-${idx}`}
                className={`media-file-item ${selectedMediaIndex === idx ? 'active' : ''}`}
                onClick={() => setSelectedMediaIndex(idx)}
              >
                <span>{entry.filename || `Track ${idx + 1}`}</span>
                <span className="media-file-type">{entry.type}</span>
        </div>
            ))}
          </div>
          <div className="media-files-details">
            <div className="media-files-detail-row">
              <label>Codec</label>
              <span>{current?.video?.codec || current?.codec || '—'}</span>
            </div>
            <div className="media-files-detail-row">
              <label>Resolution</label>
              <span>{resolution || '—'}</span>
            </div>
            <div className="media-files-detail-row">
              <label>Frame rate</label>
              <span>{current?.video?.frame_rate || current?.frame_rate || '—'}</span>
            </div>
            <div className="media-files-detail-row">
              <label>Bitrate</label>
              <span>{current?.video?.bit_rate || current?.bitrate || '—'}</span>
            </div>
            <div className="media-files-section">
              <div className="metadata-section-title">Audio streams</div>
              <table className="media-streams-table">
                <thead>
                  <tr>
                    <th>Codec</th>
                    <th>Channels</th>
                    <th>Bitrate</th>
                    <th>Language</th>
                  </tr>
                </thead>
                <tbody>
                  {audioTracks.length === 0 ? (
                    <tr>
                      <td colSpan="4">No audio streams</td>
                    </tr>
                  ) : (
                    audioTracks.map((track, idx) => (
                      <tr key={`audio-${idx}`}>
                        <td>{track?.codec || track?.format}</td>
                        <td>{track?.channels || track?.channel_positions}</td>
                        <td>{track?.bit_rate || track?.bitrate}</td>
                        <td>{track?.language || track?.lang || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="media-files-section">
              <div className="metadata-section-title">Subtitles</div>
              <table className="media-streams-table">
              <thead>
                <tr>
                    <th>Language</th>
                    <th>Forced</th>
                    <th>Hard of Hearing</th>
                    <th>Format</th>
                </tr>
              </thead>
              <tbody>
                  {subtitleTracks.length === 0 ? (
                    <tr>
                      <td colSpan="4">No subtitles</td>
                  </tr>
                  ) : (
                    subtitleTracks.map((track, idx) => (
                      <tr key={`sub-${idx}`}>
                        <td>{track?.language || track?.lang || '—'}</td>
                        <td>{track?.forced ? '✓' : '—'}</td>
                        <td>{track?.hearing_impaired ? '✓' : '—'}</td>
                        <td>{track?.format || track?.codec || '—'}</td>
                      </tr>
                    ))
                  )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
    </div>
  );
  };

  const detailTabs = [
    { id: 'details', label: 'Details' },
    { id: 'details2', label: 'Details 2' },
    { id: 'cast', label: 'Cast and crew' },
    { id: 'extraArtwork', label: 'Extra artwork' },
    { id: 'artworkTrailers', label: 'Artwork/Trailer URLs' },
    { id: 'mediaFiles', label: 'Media files' },
  ];

  const renderTabBody = () => {
    switch (activeTab) {
      case 'details':
        return renderDetailsTab();
      case 'details2':
        return renderDetails2Tab();
      case 'cast':
        return renderCastCrewTab();
      case 'extraArtwork':
        return renderExtraArtworkTab();
      case 'artworkTrailers':
        return renderArtworkTrailerTab();
      case 'mediaFiles':
        return renderMediaFilesTab();
      default:
        return renderDetailsTab();
    }
  };

  const activeSearchResult = searchResults[activeSearchResultIndex];
  const artworkEntries = getArtworkCollection();
  const filteredArtworkEntries = artworkEntries.filter((entry) => {
    if (artworkPicker.filter !== 'any' && !entry.type.toLowerCase().includes(artworkPicker.filter)) {
      return false;
    }
    return true;
  });

  const renderSearchResults = () => {
    if (searchResults.length === 0) return null;

    return (
      <div className="metadata-search-results-panel">
        <div className="metadata-search-results-header">
          <div>
            <p className="metadata-search-results-title">Please select from the search results</p>
            <p className="metadata-search-results-subtitle">
              Provide the listed year, network, and status so you can distinguish nearly identical matches.
            </p>
          </div>
          <span className="metadata-search-tip">
            Often the only difference is the year.
          </span>
        </div>
        <div className="metadata-search-results-list">
          {searchResults.map((result, idx) => {
            const title = getSearchResultTitle(result);
            const year = getSearchResultYear(result);
            const posterUrl = getSearchResultPoster(result);
            const firstAired = result?.first_aired || result?.firstAired;
            const network = result?.network || result?.studio;
            const status = result?.status || result?.current_status;
            const resultId = result?.id || result?.thetvdb_id || result?.tmdb_id || result?.anidb_id || result?.imdb_id;
            const extraOverview = truncateText(result?.plot || result?.description || result?.overview, 140);

            return (
              <button
                key={`${title}-${idx}`}
                type="button"
                className={`metadata-search-item ${activeSearchResultIndex === idx ? 'active' : ''}`}
                onClick={() => setActiveSearchResultIndex(idx)}
              >
                <div className="metadata-search-item-poster">
                  {posterUrl ? (
                    <img src={posterUrl} alt={`${title} poster`} loading="lazy" />
                  ) : (
                    <div className="metadata-search-item-poster-placeholder">No Image</div>
                  )}
                </div>
                <div className="metadata-search-item-content">
                  <div className="metadata-search-item-title-row">
                    <span>{title}</span>
                    {year && <span className="metadata-search-item-year">{year}</span>}
                  </div>
                  <div className="metadata-search-item-subtext">
                    {firstAired && <span>First aired {formatDisplayDate(firstAired)}</span>}
                    {network && <span>{network}</span>}
                    {status && <span>{status}</span>}
                  </div>
                  {extraOverview && (
                    <p className="metadata-search-item-overview">
                      {extraOverview}
                    </p>
                  )}
                  {resultId && (
                    <p className="metadata-search-item-ids">ID: {resultId}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const metadataSummary = metadata ? (() => {
    const firstAired = metadata.premiered
      || metadata.first_aired
      || metadata.raw_metadata?.premiered
      || metadata.raw_metadata?.firstAired
      || metadata.raw_metadata?.release_date;

    const network = metadata.network
      || metadata.studio
      || metadata.raw_metadata?.network
      || metadata.raw_metadata?.studio;

    const status = metadata.status || metadata.raw_metadata?.status;
    const aliasList = collectAliases();
    const idDisplay = buildIdDisplay();

    return (
      <div className="metadata-summary">
        <div className="metadata-summary-card">
          <div className="metadata-summary-poster">
            {metadata.poster_url ? (
              <img src={metadata.poster_url} alt={`${metadata.title || 'poster'} poster`} />
            ) : (
              <div className="metadata-poster-placeholder">No Image</div>
            )}
          </div>
          <div className="metadata-summary-details">
            <div className="metadata-title-block">
              <h4>{metadata.title || 'Unknown Title'}</h4>
              {metadata.year && <span className="metadata-year">({metadata.year})</span>}
            </div>
            {metadata.original_title && metadata.original_title !== metadata.title && (
              <p className="original-title">{metadata.original_title}</p>
            )}

            <div className="metadata-detail-grid">
              {firstAired && (
                <div className="metadata-detail-item">
                  <span className="metadata-detail-label">First Aired</span>
                  <span className="metadata-detail-value">{formatDisplayDate(firstAired)}</span>
                </div>
              )}
              {network && (
                <div className="metadata-detail-item">
                  <span className="metadata-detail-label">Network</span>
                  <span className="metadata-detail-value">{network}</span>
                </div>
              )}
              {status && (
                <div className="metadata-detail-item">
                  <span className="metadata-detail-label">Status</span>
                  <span className="metadata-detail-value">{status}</span>
                </div>
              )}
              {metadata.rating && (
                <div className="metadata-detail-item">
                  <span className="metadata-detail-label">Rating</span>
                  <span className="metadata-detail-value">{metadata.rating}</span>
                </div>
              )}
            </div>
            {metadata.plot && (
              <div className="metadata-overview-block">
                <span className="metadata-overview-label">Overview</span>
                <p className="metadata-summary-overview">{metadata.plot}</p>
              </div>
            )}
            {aliasList.length > 0 && (
              <p className="metadata-aliases">
                <strong>AKA:</strong> {aliasList.join(', ')}
              </p>
            )}
            {idDisplay && (
              <p className="metadata-ids">
                <strong>IDs:</strong> {idDisplay}
              </p>
            )}
            {metadata.genres && metadata.genres.length > 0 && (
              <div className="genres">
                {metadata.genres.map((genre, idx) => (
                  <span key={idx} className="genre-tag">{genre}</span>
                ))}
              </div>
            )}
            {metadata.source && (
              <p className="source">Source: {metadata.source}</p>
            )}
          </div>
        </div>
      </div>
    );
  })() : null;

  if (!fileInfo) {
    return (
      <div className="metadata-panel">
        <p className="empty-message">Select a file to view metadata</p>
      </div>
    );
  }

  if (fileInfo.status === 'error') {
    return (
      <div className="metadata-panel">
        <div className="metadata-header">
          <h3>Metadata</h3>
        </div>
        <div className="metadata-placeholder">
          <p className="error-fallback">
            This file could not be identified. Please check the file and try identifying it again.
          </p>
          {fileInfo.error && (
            <p className="error-detail" style={{ fontSize: '0.875rem', color: '#718096', marginTop: '0.5rem' }}>
              {fileInfo.error}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="metadata-panel">
      <div className="metadata-header">
        <h3>Metadata</h3>
        <div className="metadata-header-actions">
          <button
            className="btn btn-primary btn-small"
            onClick={handleFetchMetadata}
            disabled={loading || (fileInfo.status !== 'identified' && fileInfo.status !== 'ready')}
          >
            {loading ? 'Fetching...' : 'Fetch Metadata'}
          </button>
          <button
            className="btn btn-info btn-small"
            type="button"
            onClick={() => setIsSearchModalOpen(true)}
            title="Search online for metadata entries"
          >
            Search metadata
          </button>
          <button
            className="btn btn-secondary btn-small"
            onClick={handleGenerateNFO}
            disabled={!metadata}
          >
            Generate NFO
          </button>
          <button
            className="btn btn-secondary btn-small"
            onClick={handleDownloadImages}
            disabled={!metadata}
          >
            Download Images
          </button>
        </div>
      </div>

      <div className="metadata-layout">
        <aside className="metadata-sidebar">
          <DataFetchMenu />
        </aside>

        <section className="metadata-main">
          {error && (
            <div className="error-message">
              Error: {error}
            </div>
          )}

          <div className="metadata-main-content">
            {!metadata ? (
              <div className="metadata-placeholder-card">
                {loading && <p>Fetching metadata…</p>}
                {!loading && (fileInfo.status === 'identified' || fileInfo.status === 'ready') && (
                  <>
                    <p>Click "Fetch Metadata" to get online metadata</p>
                    <p className="metadata-placeholder-note">
                      Data will be fetched directly from websites such as AniDB, TMDB, and HD-Trailers.
                    </p>
                  </>
                )}
                {!loading && fileInfo.status !== 'identified' && fileInfo.status !== 'ready' && (
                  <p>Please identify this file first</p>
                )}
              </div>
            ) : (
              <>
                <div className="metadata-tabs">
                  {detailTabs.map(tab => (
                    <button
                      key={tab.id}
                      className={`metadata-tab-button ${activeTab === tab.id ? 'active' : ''}`}
                      onClick={() => setActiveTab(tab.id)}
                      type="button"
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="metadata-tab-panel">
                  {renderTabBody()}
                </div>
                <div className="metadata-actions">
                  <button
                    className="btn btn-warning btn-small"
                    onClick={() => openArtworkPicker('poster')}
                    disabled={!metadata}
                  >
                    Choose poster
                  </button>
                  <button
                    className="btn btn-warning btn-small"
                    onClick={() => openArtworkPicker('fanart')}
                    disabled={!metadata}
                  >
                    Choose fanart
                  </button>
                </div>
              </>
            )}
          </div>

          <EpisodesBrowser fileInfo={fileInfo} metadata={metadata} />
        </section>
      </div>
      {isSearchModalOpen && (
        <div className="metadata-modal-overlay">
          <div className="metadata-modal metadata-search-modal">
            <div className="metadata-modal-header">
              <div>
                <h3>Search movie</h3>
                <p className="metadata-modal-path">{fileInfo?.file_path || 'No file path available'}</p>
              </div>
              <button
                type="button"
                className="metadata-modal-close"
                onClick={() => setIsSearchModalOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="metadata-search-fields">
              <div>
                <label>Scraper</label>
                <select value={searchScraper} onChange={(e) => setSearchScraper(e.target.value)}>
                  {SEARCH_SOURCES.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Language</label>
                <select value={searchLanguage} onChange={(e) => setSearchLanguage(e.target.value)}>
                  {SEARCH_LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="metadata-search-input">
                <label htmlFor="metadataSearchInput">Title</label>
                <input
                  id="metadataSearchInput"
                  type="text"
                  placeholder="Aladdin"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="metadata-search-actions-row">
                <button
                  className="btn btn-primary btn-small"
                  type="button"
                  onClick={handleSearchMetadata}
                  disabled={isSearchLoading}
                >
                  {isSearchLoading ? 'Searching…' : 'Search'}
                </button>
              </div>
            </div>
            <div className="metadata-search-grid">
              <div className="metadata-search-results-column">
                {renderSearchResults()}
                {searchError && <p className="metadata-search-error">{searchError}</p>}
              </div>
              <div className="metadata-search-preview-column">
                {activeSearchResult ? (
                  <div className="metadata-search-preview">
                    <div className="metadata-search-preview-poster">
                      {activeSearchResult.poster_url ? (
                        <img src={activeSearchResult.poster_url} alt="Active result poster" />
                      ) : (
                        <div className="metadata-search-item-poster-placeholder">No image</div>
                      )}
                    </div>
                    <div className="metadata-search-preview-content">
                      <h4>{activeSearchResult.title || 'Unknown title'}</h4>
                      <p className="metadata-search-preview-summary">
                        {activeSearchResult.plot || activeSearchResult.overview || 'No overview provided.'}
                      </p>
                      <div className="metadata-search-preview-cast">
                        {ensureArray(activeSearchResult.cast || activeSearchResult.actors).slice(0, 5).map((person, idx) => (
                          <span key={`${person}-${idx}`}>{person}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="metadata-placeholder">Select a search result to preview details.</p>
                )}
              </div>
            </div>
            <div className="metadata-search-actions">
              <button className="btn btn-secondary btn-small" type="button" onClick={() => setIsSearchModalOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-success btn-small"
                type="button"
                onClick={handleApplySearchResult}
                disabled={!activeSearchResult}
              >
                Apply selection
              </button>
            </div>
          </div>
        </div>
      )}
      {artworkPicker.open && (
        <div className="metadata-modal-overlay">
          <div className="metadata-modal metadata-artwork-modal">
            <div className="metadata-modal-header">
              <div>
                <h3>Choose {artworkPicker.type}</h3>
                <p className="metadata-modal-path">Filter artwork items</p>
              </div>
              <button
                type="button"
                className="metadata-modal-close"
                onClick={closeArtworkPicker}
              >
                &times;
              </button>
            </div>
            <div className="metadata-artwork-filters">
              <label>
                Artwork type
                <select
                  value={artworkPicker.filter}
                  onChange={(e) => setArtworkPicker((prev) => ({ ...prev, filter: e.target.value }))}
                >
                  <option value="any">Any</option>
                  <option value="poster">Poster</option>
                  <option value="fanart">Fanart</option>
                  <option value="banner">Banner</option>
                  <option value="clearart">Clearart</option>
                </select>
              </label>
              <label>
                Language
                <select
                  value={artworkPicker.language}
                  onChange={(e) => setArtworkPicker((prev) => ({ ...prev, language: e.target.value }))}
                >
                  {SEARCH_LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>{lang.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="metadata-artwork-gallery">
              {filteredArtworkEntries.length === 0 ? (
                <p className="metadata-placeholder">No artwork available for this set yet.</p>
              ) : (
                filteredArtworkEntries.map((entry, idx) => (
                  <div key={`${entry.url}-${idx}`} className="metadata-artwork-thumb">
                    <div className="metadata-artwork-thumb-inner">
                      <img src={entry.url} alt={`${entry.type} art`} loading="lazy" />
                    </div>
                    <div className="metadata-artwork-thumb-meta">
                      <span>{entry.type}</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        onClick={() => handleArtworkSelect(entry.url)}
                      >
                        Select
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="metadata-artwork-actions">
              <input
                type="text"
                placeholder="Insert image URL here"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
              />
              <button
                className="btn btn-secondary btn-small"
                type="button"
                onClick={handleArtworkUrlApply}
              >
                Download image
              </button>
              <label className="metadata-file-picker">
                Choose file
                <input type="file" accept="image/*" onChange={handleArtworkFile} />
              </label>
              {artworkMessage && <span className="metadata-artwork-message">{artworkMessage}</span>}
            </div>
            <div className="metadata-search-actions">
              <button
                className="btn btn-secondary btn-small"
                type="button"
                onClick={closeArtworkPicker}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DataFetchMenu() {
  const [activeSectionId, setActiveSectionId] = useState(FETCH_MENU_SECTIONS[0]?.id);

  const activeSection = FETCH_MENU_SECTIONS.find((section) => section.id === activeSectionId) || FETCH_MENU_SECTIONS[0];

  const handleTabClick = (sectionId) => {
    setActiveSectionId(sectionId);
  };

  const handleMenuClick = (link) => {
    if (link.href) {
      window.open(link.href, '_blank', 'noopener,noreferrer');
      return;
    }

    if (typeof link.action === 'function') {
      link.action();
      return;
    }

    alert('Page is not implemented yet.');
  };

  return (
    <div className="fetch-menu-panel">
      <div className="fetch-menu-header">
        <span>Fetch &amp; Match Data</span>
      </div>
      <div className="fetch-menu-tabs">
        {FETCH_MENU_SECTIONS.map((section) => (
          <button
            key={section.id}
            type="button"
            className={[
              'fetch-menu-tab',
              section.highlight ? 'fetch-menu-tab-highlight' : '',
              activeSectionId === section.id ? 'active' : '',
            ].join(' ')}
            onClick={() => handleTabClick(section.id)}
          >
            {section.tabIcon && (
              <span className="fetch-menu-tab-icon" aria-hidden="true">
                {section.tabIcon}
              </span>
            )}
            <span>{section.title}</span>
          </button>
        ))}
      </div>
      {activeSection && (
        <div className={`fetch-menu-section${activeSection.highlight ? ' fetch-menu-section-highlight' : ''}`}>
          <div className="fetch-menu-section-title fetch-menu-section-page-title">
            {activeSection.title}
          </div>
          <div className="fetch-menu-links">
            {activeSection.links.map((link) => (
              <button
                key={link.label}
                type="button"
                className="fetch-menu-link"
                onClick={() => handleMenuClick(link)}
              >
                <span className="fetch-menu-link-icon" aria-hidden="true">
                  {link.icon}
                </span>
                <span>{link.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default MetadataPanel;