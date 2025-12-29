import React, { useState, useEffect, useMemo } from 'react';
import { Play, Image, Download, ExternalLink } from 'lucide-react';
import './TMMDetailsPanel.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function TMMDetailsPanel({ fileInfo, metadata, onDownloadImages, onPlay }) {
  const [activeTab, setActiveTab] = useState('details');
  const [artwork, setArtwork] = useState({});
  const [loadingArtwork, setLoadingArtwork] = useState(false);

  const mergedMetadata = useMemo(() => {
    return metadata || fileInfo?.metadata || {};
  }, [metadata, fileInfo]);

  const parsedInfo = useMemo(() => {
    return fileInfo?.parsed_info || {};
  }, [fileInfo]);

  useEffect(() => {
    if (mergedMetadata && fileInfo) {
      loadArtwork();
    }
  }, [mergedMetadata, fileInfo]);

  const loadArtwork = () => {
    if (!fileInfo?.file_path) return;

    const filePath = fileInfo.file_path || fileInfo.path;
    if (!filePath) return;

    // Try to load artwork from metadata
    const artworkData = {
      poster: mergedMetadata.poster_url || mergedMetadata.poster || null,
      fanart: mergedMetadata.fanart_url || mergedMetadata.fanart || mergedMetadata.backdrop_url || null,
      banner: mergedMetadata.banner_url || mergedMetadata.banner || null,
      thumb: mergedMetadata.thumb_url || mergedMetadata.thumb || null,
      clearlogo: mergedMetadata.clearlogo_url || mergedMetadata.clearlogo || null,
    };

    // Also check if images exist locally
    const basePath = filePath.substring(0, filePath.lastIndexOf('.'));
    const imageExtensions = ['jpg', 'jpeg', 'png'];
    
    // Try to find local images (this would require backend check, but for now use metadata URLs)
    setArtwork(artworkData);
  };

  const handleDownloadArtwork = async (type) => {
    if (!fileInfo?.file_path) return;
    
    setLoadingArtwork(true);
    try {
      if (onDownloadImages) {
        await onDownloadImages(fileInfo, [type]);
      } else {
        // Fallback: use API directly
        const response = await fetch(`${API_BASE_URL}/api/images/organize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            metadata: mergedMetadata,
            media_path: fileInfo.file_path,
            image_types: [type]
          })
        });
        if (response.ok) {
          const result = await response.json();
          loadArtwork(); // Reload artwork
        }
      }
    } catch (err) {
      console.error('Error downloading artwork:', err);
    } finally {
      setLoadingArtwork(false);
    }
  };

  const handlePlay = () => {
    if (onPlay) {
      onPlay(fileInfo);
    } else if (fileInfo?.file_path && window.electronAPI?.shell?.openPath) {
      window.electronAPI.shell.openPath(fileInfo.file_path);
    }
  };

  const tabs = [
    { id: 'details', label: 'Details' },
    { id: 'cast', label: 'Cast' },
    { id: 'media-files', label: 'Media files' },
    { id: 'artwork', label: 'Artwork' },
    { id: 'trailer', label: 'Trailer' },
  ];

  const renderDetails = () => {
    const info = mergedMetadata;
    const parsed = parsedInfo;

    return (
      <div className="tmm-details-content">
        <div className="tmm-details-left">
          <div className="tmm-artwork-grid">
            <div className="tmm-artwork-item large poster">
              {artwork.poster ? (
                <img src={artwork.poster} alt="Poster" className="tmm-artwork-image" />
              ) : (
                <div className="tmm-artwork-placeholder">
                  <Image size={32} />
                  <span className="tmm-artwork-label">Poster</span>
                  {info.poster_url && (
                    <button 
                      className="tmm-artwork-download-btn"
                      onClick={() => handleDownloadArtwork('poster')}
                      title="Download poster"
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="tmm-artwork-item horizontal fanart">
              {artwork.fanart ? (
                <img src={artwork.fanart} alt="Fanart" className="tmm-artwork-image" />
              ) : (
                <div className="tmm-artwork-placeholder">
                  <Image size={24} />
                  <span className="tmm-artwork-label">Fanart</span>
                  {info.fanart_url && (
                    <button 
                      className="tmm-artwork-download-btn"
                      onClick={() => handleDownloadArtwork('fanart')}
                      title="Download fanart"
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="tmm-artwork-item horizontal banner">
              {artwork.banner ? (
                <img src={artwork.banner} alt="Banner" className="tmm-artwork-image" />
              ) : (
                <div className="tmm-artwork-placeholder">
                  <Image size={24} />
                  <span className="tmm-artwork-label">Banner</span>
                  {info.banner_url && (
                    <button 
                      className="tmm-artwork-download-btn"
                      onClick={() => handleDownloadArtwork('banner')}
                      title="Download banner"
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="tmm-artwork-item horizontal thumb">
              {artwork.thumb ? (
                <img src={artwork.thumb} alt="Thumb" className="tmm-artwork-image" />
              ) : (
                <div className="tmm-artwork-placeholder">
                  <Image size={24} />
                  <span className="tmm-artwork-label">Thumb</span>
                  {info.thumb_url && (
                    <button 
                      className="tmm-artwork-download-btn"
                      onClick={() => handleDownloadArtwork('thumb')}
                      title="Download thumb"
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="tmm-artwork-item horizontal clearlogo">
              {artwork.clearlogo ? (
                <img src={artwork.clearlogo} alt="Clearlogo" className="tmm-artwork-image" />
              ) : (
                <div className="tmm-artwork-placeholder">
                  <Image size={24} />
                  <span className="tmm-artwork-label">Clearlogo</span>
                  {info.clearlogo_url && (
                    <button 
                      className="tmm-artwork-download-btn"
                      onClick={() => handleDownloadArtwork('clearlogo')}
                      title="Download clearlogo"
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="tmm-details-right">
          <div className="tmm-details-section">
            <div className="tmm-section-header">
              <div className="tmm-metadata-grid">
                <div className="tmm-metadata-left">
                  <div className="tmm-field">
                    <label>Year</label>
                    <span>{info.year || parsed.year || ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Release date</label>
                    <span>{info.release_date || ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Certification</label>
                    <span>{info.certification || ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Runtime</label>
                    <span>{info.runtime ? `${info.runtime} min` : ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Genres</label>
                    <span>{info.genres?.join(', ') || ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Director</label>
                    <span>{info.director || ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Production</label>
                    <span>{info.production || ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Country</label>
                    <span>{info.country || ''}</span>
                  </div>
                  <div className="tmm-field">
                    <label>Spoken languages</label>
                    <span>{info.spoken_languages?.join(', ') || ''}</span>
                  </div>
                </div>
                <div className="tmm-metadata-right">
                  <div className="tmm-field">
                    <label>IMDb:</label>
                    <span>
                      {info.imdb_id ? (
                        <a 
                          href={`https://www.imdb.com/title/${info.imdb_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tmm-external-link"
                        >
                          {info.imdb_id}
                          <ExternalLink size={12} />
                        </a>
                      ) : ''}
                    </span>
                  </div>
                  <div className="tmm-field">
                    <label>TMDB:</label>
                    <span>
                      {info.tmdb_id ? (
                        <a 
                          href={`https://www.themoviedb.org/${info.media_type === 'tv' ? 'tv' : 'movie'}/${info.tmdb_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tmm-external-link"
                        >
                          {info.tmdb_id}
                          <ExternalLink size={12} />
                        </a>
                      ) : ''}
                    </span>
                  </div>
                </div>
              </div>
              <div className="tmm-section-play-btn">
                <button className="tmm-play-btn-inline" title="Play" onClick={handlePlay}>
                  <Play size={18} />
                </button>
              </div>
            </div>
          </div>
          
          <div className="tmm-section-divider"></div>
          
          <div className="tmm-details-section">
            <div className="tmm-field">
              <label>Tagline</label>
              <span>{info.tagline || ''}</span>
            </div>
            <div className="tmm-field">
              <label>Plot</label>
              <div className="tmm-plot-text">{info.plot || ''}</div>
            </div>
          </div>
          
          <div className="tmm-section-divider"></div>
          
          <div className="tmm-details-section">
            <div className="tmm-additional-fields">
              <div className="tmm-field">
                <label>Movie set</label>
                <span>{info.movie_set || ''}</span>
              </div>
              <div className="tmm-field">
                <label>TV show link</label>
                <span>{info.tv_show_link || ''}</span>
              </div>
              <div className="tmm-field">
                <label>Edition</label>
                <span>{info.edition || ''}</span>
              </div>
              <div className="tmm-field">
                <label>Tags</label>
                <span>{info.tags?.join(', ') || ''}</span>
              </div>
              <div className="tmm-field">
                <label>Path</label>
                <span className="tmm-path-text">{fileInfo?.file_path || fileInfo?.path || ''}</span>
              </div>
              <div className="tmm-field">
                <label>Note</label>
                <textarea 
                  className="tmm-note-textarea"
                  value={info.note || ''}
                  readOnly
                  rows={3}
                />
              </div>
            </div>
          </div>
          
          <div className="tmm-storage-indicator">
            <span>297 / 512M</span>
          </div>
        </div>
      </div>
    );
  };

  const renderCast = () => {
    const cast = mergedMetadata.cast || mergedMetadata.actors || [];
    if (cast.length === 0) {
      return <div className="tmm-tab-content">No cast information available</div>;
    }
    return (
      <div className="tmm-tab-content">
        <div className="tmm-cast-grid">
          {cast.map((actor, index) => (
            <div key={index} className="tmm-cast-item">
              {actor.profile_path && (
                <img 
                  src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                  alt={actor.name}
                  className="tmm-cast-photo"
                />
              )}
              <div className="tmm-cast-info">
                <div className="tmm-cast-name">{actor.name}</div>
                {actor.character && (
                  <div className="tmm-cast-character">{actor.character}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderMediaFiles = () => {
    if (!fileInfo?.file_path) {
      return <div className="tmm-tab-content">No media file information available</div>;
    }
    const filePath = fileInfo.file_path || fileInfo.path;
    const fileName = filePath.split(/[/\\]/).pop();
    const fileSize = fileInfo.file_size || fileInfo.size || 0;
    const fileSizeMB = (fileSize / (1024 * 1024)).toFixed(2);
    
    return (
      <div className="tmm-tab-content">
        <div className="tmm-media-files-list">
          <div className="tmm-media-file-item">
            <div className="tmm-media-file-name">{fileName}</div>
            <div className="tmm-media-file-path">{filePath}</div>
            <div className="tmm-media-file-meta">
              <span>Size: {fileSizeMB} MB</span>
              {fileInfo.mediainfo && (
                <>
                  {fileInfo.mediainfo.video_codec && (
                    <span>Video: {fileInfo.mediainfo.video_codec}</span>
                  )}
                  {fileInfo.mediainfo.audio_codec && (
                    <span>Audio: {fileInfo.mediainfo.audio_codec}</span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderArtwork = () => {
    const artworkTypes = [
      { key: 'poster', label: 'Poster', url: artwork.poster },
      { key: 'fanart', label: 'Fanart', url: artwork.fanart },
      { key: 'banner', label: 'Banner', url: artwork.banner },
      { key: 'thumb', label: 'Thumb', url: artwork.thumb },
      { key: 'clearlogo', label: 'Clearlogo', url: artwork.clearlogo },
    ];

    return (
      <div className="tmm-tab-content">
        <div className="tmm-artwork-gallery">
          {artworkTypes.map((type) => (
            <div key={type.key} className="tmm-artwork-gallery-item">
              <div className="tmm-artwork-gallery-label">{type.label}</div>
              {type.url ? (
                <img src={type.url} alt={type.label} className="tmm-artwork-gallery-image" />
              ) : (
                <div className="tmm-artwork-gallery-placeholder">
                  <Image size={48} />
                  <span>No {type.label.toLowerCase()}</span>
                  {mergedMetadata[`${type.key}_url`] && (
                    <button 
                      className="tmm-artwork-download-btn"
                      onClick={() => handleDownloadArtwork(type.key)}
                      title={`Download ${type.label.toLowerCase()}`}
                    >
                      <Download size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTrailer = () => {
    const trailerUrl = mergedMetadata.trailer_url || mergedMetadata.trailer;
    if (!trailerUrl) {
      return <div className="tmm-tab-content">No trailer information available</div>;
    }
    return (
      <div className="tmm-tab-content">
        <div className="tmm-trailer-container">
          {trailerUrl.includes('youtube.com') || trailerUrl.includes('youtu.be') ? (
            <div className="tmm-trailer-youtube">
              <a 
                href={trailerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tmm-trailer-link"
              >
                <Play size={48} />
                <span>Watch Trailer on YouTube</span>
                <ExternalLink size={16} />
              </a>
            </div>
          ) : (
            <div className="tmm-trailer-link-container">
              <a 
                href={trailerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tmm-trailer-link"
              >
                <Play size={48} />
                <span>Watch Trailer</span>
                <ExternalLink size={16} />
              </a>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'details':
        return renderDetails();
      case 'cast':
        return renderCast();
      case 'media-files':
        return renderMediaFiles();
      case 'artwork':
        return renderArtwork();
      case 'trailer':
        return renderTrailer();
      default:
        return renderDetails();
    }
  };

  return (
    <div className="tmm-details-panel">
      <div className="tmm-details-header">
        <div className="tmm-details-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tmm-details-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <div className="tmm-details-body">
        {renderTabContent()}
      </div>
    </div>
  );
}

export default TMMDetailsPanel;

