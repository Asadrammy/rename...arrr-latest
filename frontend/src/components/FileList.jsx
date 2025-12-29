import React, { useState, useEffect, useRef } from 'react';
import './FileList.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function FileList({ files, onFileClick, selectedIndex, filteredFiles }) {
  const displayFiles = filteredFiles || files;
  const [localImages, setLocalImages] = useState({}); // Cache of file_path -> image paths
  const checkedPathsRef = useRef(new Set()); // Track which file paths we've already checked

  // Fallback function to check for images using direct path construction
  const tryDirectImageCheck = (filePath, newLocalImages) => {
    try {
      // Extract directory from file path
      // Handle both Windows (\) and Unix (/) paths
      const normalizedPath = filePath.replace(/\\/g, '/');
      const pathParts = normalizedPath.split('/');
      pathParts.pop(); // Remove filename
      const directory = pathParts.join('/');
      
      // Standard image filenames to check (in priority order)
      const imageNames = ['poster.jpg', 'folder.jpg', 'cover.jpg', 'poster.png', 'thumb.jpg'];
      
      // Store the first potential image path
      // The img tag will handle 404 if it doesn't exist
      if (!newLocalImages[filePath] && directory) {
        const imagePath = `${directory}/${imageNames[0]}`;
        newLocalImages[filePath] = { poster: imagePath };
      }
    } catch (err) {
      // Ignore errors in fallback
      console.debug('Direct image check failed:', err);
    }
  };

  // Check for local images when files change
  useEffect(() => {
    const checkLocalImages = async () => {
      const newLocalImages = {};
      const filePaths = displayFiles.map(f => f.file_path || f.path).filter(Boolean);
      const filesKey = filePaths.sort().join('|');
      
      // Reset checked paths if the file list changed significantly
      if (filesKey !== checkedPathsRef.current.filesKey) {
        checkedPathsRef.current.clear();
        checkedPathsRef.current.filesKey = filesKey;
      }
      
      for (const filePath of filePaths) {
        // Skip if we already checked this file
        if (checkedPathsRef.current.has(filePath)) {
          continue;
        }
        
        // Mark as checked immediately to avoid duplicate requests
        checkedPathsRef.current.add(filePath);
        
        try {
          const encodedPath = encodeURIComponent(filePath);
          const response = await fetch(`${API_BASE_URL}/api/images/local/check?file_path=${encodedPath}`);
          
          if (response.ok) {
            const data = await response.json();
            if (data.images && data.images.poster) {
              // Store the local image path
              newLocalImages[filePath] = data.images;
            }
          } else if (response.status === 404) {
            // Endpoint might not be available (server not restarted), try direct file check
            // This is a fallback - we'll try to construct the path directly
            console.debug(`Local images endpoint returned 404 for ${filePath} - server may need restart. Trying direct check.`);
            tryDirectImageCheck(filePath, newLocalImages);
          } else {
            // Other error status, also try direct check
            tryDirectImageCheck(filePath, newLocalImages);
          }
        } catch (err) {
          // Silently fail - will fall back to remote URLs
          console.debug(`Could not check local images for ${filePath}:`, err);
          // Try direct check as fallback
          tryDirectImageCheck(filePath, newLocalImages);
        }
      }
      
      if (Object.keys(newLocalImages).length > 0) {
        setLocalImages(prev => ({ ...prev, ...newLocalImages }));
      }
    };
    
    if (displayFiles.length > 0) {
      checkLocalImages();
    }
  }, [displayFiles]);
  
  // Force re-render when files metadata changes to update images
  useEffect(() => {
    // This effect ensures images refresh when metadata is updated
    // The dependency on displayFiles will trigger a re-render
  }, [displayFiles.map(f => f.metadata?.poster_url || f.metadata?.thumb_url || '').join('|')]);

  const getPosterUrl = (file) => {
    const filePath = file.file_path || file.path;
    
    // PRIORITY 1: Use metadata poster URLs first (title-specific images)
    // These are the correct images for each specific title from TMDB/other sources
    // Check multiple possible metadata fields
    const metadataPoster = (
      file.metadata?.poster_url ||
      file.metadata?.thumb_url ||
      file.metadata?.poster ||
      file.metadata?.image ||
      file.metadata?.images?.posters?.[0] ||
      file.metadata?.art?.poster
    );
    
    if (metadataPoster && typeof metadataPoster === 'string' && metadataPoster.trim()) {
      // Ensure it's a valid URL (starts with http:// or https://)
      if (metadataPoster.startsWith('http://') || metadataPoster.startsWith('https://')) {
        // Add a cache-busting parameter based on file path to ensure uniqueness
        // This prevents different files from sharing the same image URL
        const uniqueKey = filePath ? encodeURIComponent(filePath).substring(0, 20) : Date.now();
        return `${metadataPoster}${metadataPoster.includes('?') ? '&' : '?'}file=${uniqueKey}`;
      }
    }
    
    // PRIORITY 2: Check for file-specific local images
    // Look for images named after the file (e.g., "Game of Thrones S02E05...poster.jpg")
    if (filePath) {
      try {
        const pathParts = filePath.replace(/\\/g, '/').split('/');
        const fileName = pathParts.pop();
        const directory = pathParts.join('/');
        const baseName = fileName.replace(/\.[^/.]+$/, ''); // Remove extension
        
        // Check for file-specific poster images
        const fileSpecificNames = [
          `${baseName}-poster.jpg`,
          `${baseName}.poster.jpg`,
          `${baseName}_poster.jpg`,
          `${baseName}-poster.png`,
          `${baseName}.poster.png`
        ];
        
        for (const imgName of fileSpecificNames) {
          const fileSpecificPath = `${directory}/${imgName}`;
          // Check if this specific image exists in our cache
          if (localImages[filePath] && localImages[filePath].poster === fileSpecificPath) {
            const encodedPath = encodeURIComponent(fileSpecificPath);
            // Add file path as query param to ensure browser treats each file's image as unique
            return `${API_BASE_URL}/api/images/local/serve?file_path=${encodedPath}&file=${encodeURIComponent(filePath).substring(0, 20)}`;
          }
        }
      } catch (err) {
        // Ignore errors
      }
    }
    
    // PRIORITY 3: Use generic local images (poster.jpg in same directory)
    // IMPORTANT: Only use if this specific file doesn't have metadata
    // Add file path to URL to ensure browser cache treats each file uniquely
    if (filePath && localImages[filePath] && localImages[filePath].poster && !metadataPoster) {
      const localImagePath = localImages[filePath].poster;
      // Try to serve through the API endpoint first
      try {
        const encodedPath = encodeURIComponent(localImagePath);
        // Add unique file identifier to prevent image sharing between files
        const fileId = encodeURIComponent(filePath).substring(0, 30);
        return `${API_BASE_URL}/api/images/local/serve?file_path=${encodedPath}&file=${fileId}`;
      } catch (err) {
        // If API fails, try direct file path (for Electron)
        return localImagePath;
      }
    }
    
    // No image found
    return null;
  };

  const getYear = (file) => {
    return file.metadata?.year || file.parsed_info?.year || null;
  };

  const getTitle = (file) => {
    return (
      file.metadata?.title ||
      file.parsed_info?.title ||
      file.original_name ||
      file.name ||
      'Unknown'
    );
  };

  const buildEpisodeLabel = (file) => {
    const season = file.parsed_info?.season;
    const episode = file.parsed_info?.episode;
    if (season !== undefined && episode !== undefined) {
      return `S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`;
    }
    if (episode !== undefined) {
      return `Episode ${episode}`;
    }
    return null;
  };

  if (!files || files.length === 0) {
    return (
      <div className="file-list empty">
        <p>No files selected</p>
      </div>
    );
  }

  if (displayFiles.length === 0) {
    return (
      <div className="file-list empty">
        <p>No files match the current filters</p>
      </div>
    );
  }

  return (
    <div className="file-list">
      {displayFiles.map((file) => {
        const index = files.findIndex(f => f === file);
        const filePath = file.file_path || file.path;
        const posterUrl = getPosterUrl(file);
        const displayTitle = getTitle(file);
        const displayYear = getYear(file);
        const episodeLabel = buildEpisodeLabel(file);

        return (
          <div
            key={index}
            className={`file-list-item ${index === selectedIndex ? 'selected' : ''}`}
            onClick={() => onFileClick && onFileClick(index)}
          >
            <div className="file-poster">
              {posterUrl ? (
                <img 
                  key={`${filePath || index}-${posterUrl}`}
                  src={posterUrl} 
                  alt={`${displayTitle} poster`} 
                  loading="lazy"
                  onError={(e) => {
                    // If image fails to load, hide it and show placeholder
                    e.target.style.display = 'none';
                    const parent = e.target.parentElement;
                    if (parent) {
                      let placeholder = parent.querySelector('.file-poster-placeholder');
                      if (!placeholder) {
                        placeholder = document.createElement('div');
                        placeholder.className = 'file-poster-placeholder';
                        placeholder.innerHTML = '<span>No Image</span>';
                        parent.appendChild(placeholder);
                      }
                      placeholder.style.display = 'flex';
                    }
                  }}
                />
              ) : null}
              {!posterUrl && (
                <div className="file-poster-placeholder">
                  <span>No Image</span>
                </div>
              )}
            </div>

            <div className="file-info">
              <div className="file-title-row">
                <div className="file-name">{displayTitle}</div>
                {displayYear && <span className="file-year">({displayYear})</span>}
              </div>
              {file.new_name && (
                <div className="file-new-name">{file.new_name}</div>
              )}
              {(file.media_type || episodeLabel || file.metadata?.network) && (
                <div className="file-meta">
                  {file.media_type && (
                    <span className="file-type">{file.media_type}</span>
                  )}
                  {episodeLabel && (
                    <span className="file-episode">{episodeLabel}</span>
                  )}
                  {file.metadata?.network && (
                    <span className="file-network">{file.metadata.network}</span>
                  )}
                </div>
              )}
            </div>

            {file.status && (
              <div className={`file-status ${file.status}`}>
                {file.status === 'identified' && '✓'}
                {file.status === 'error' && '✗'}
                {file.status === 'processing' && '⟳'}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default FileList;

