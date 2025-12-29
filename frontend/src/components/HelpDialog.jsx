import React from 'react';
import './HelpDialog.css';

function HelpDialog({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="help-overlay" onClick={onClose}>
      <div className="help-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="help-header">
          <h2>Rename...arrr Help</h2>
          <button className="close-btn" onClick={onClose} title="Close">
            ×
          </button>
        </div>
        <div className="help-content">
          <section className="help-section">
            <h3>Basic Usage</h3>
            <ol>
              <li>Click the <strong>folder icon</strong> (📁) to select media files</li>
              <li>Click <strong>"AUTO TAG"</strong> to identify your files</li>
              <li>Click <strong>"Generate"</strong> to create new names based on metadata</li>
              <li>Click <strong>"Rename"</strong> to apply the changes</li>
            </ol>
          </section>

          <section className="help-section">
            <h3>Features</h3>
            <ul>
              <li><strong>Media Types:</strong> Support for Movies, TV Shows, Anime, eBooks, and Audiobooks</li>
              <li><strong>Metadata Sources:</strong> Automatic fetching from TMDB, IMDb, TVDB, TVMaze, and more</li>
              <li><strong>Custom Formats:</strong> Create custom naming formats using the Format Builder</li>
              <li><strong>Batch Operations:</strong> Process multiple files at once</li>
              <li><strong>Library Management:</strong> Scan and manage your entire media library</li>
              <li><strong>Subtitle Management:</strong> Organize and rename subtitle files</li>
              <li><strong>Watch Folders:</strong> Automatically process files added to watched folders</li>
              <li><strong>NFO Generation:</strong> Create Kodi-compatible NFO files</li>
              <li><strong>Image Download:</strong> Fetch posters, fanart, and banners</li>
            </ul>
          </section>

          <section className="help-section">
            <h3>Navigation</h3>
            <ul>
              <li><strong>Rename</strong> (📁): Main file renaming interface</li>
              <li><strong>Episodes</strong> (💿): Browse episode information for TV shows and anime</li>
              <li><strong>Subtitles</strong> (📄): Manage subtitle files</li>
              <li><strong>SFV</strong> (✓): Check file integrity using SFV files</li>
              <li><strong>Filter</strong> (🔍): Filter and search your file list</li>
              <li><strong>List</strong> (📋): View files in a detailed list format</li>
            </ul>
          </section>

          <section className="help-section">
            <h3>Tips</h3>
            <ul>
              <li>Use the <strong>Preset selector</strong> to choose the media type (Series, Animes, Movies, etc.)</li>
              <li>Click on a file in the list to view and edit its metadata</li>
              <li>Use <strong>IMDb Search</strong> to manually search and apply metadata</li>
              <li>Check the <strong>Settings</strong> (⚙️) to configure API keys and preferences</li>
              <li>Use <strong>Preview</strong> (🎬) to see what changes will be made before renaming</li>
            </ul>
          </section>

          <section className="help-section">
            <h3>Documentation</h3>
            <p>
              For more detailed information, check the documentation files in the <code>docs/</code> folder:
            </p>
            <ul>
              <li><code>README.md</code> - Overview and getting started</li>
              <li><code>INSTALL_GUIDE.md</code> - Installation instructions</li>
              <li><code>TESTING_GUIDE.md</code> - Testing and troubleshooting</li>
              <li><code>API_CONFIGURATION.md</code> - API setup and configuration</li>
            </ul>
          </section>
        </div>
        <div className="help-footer">
          <button className="help-close-button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default HelpDialog;

