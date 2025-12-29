import React, { useState } from 'react';
import { RefreshCw, Search, Edit, FolderTree, Lock, Bell, ChevronDown, RotateCw, Wrench, Settings, Info, Film, Tv } from 'lucide-react';
import './TMMHeader.css';

// Custom Film Collection Icon (stack of film strips)
const FilmCollectionIcon = ({ size = 24, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Back film strip (angled) */}
    <g transform="rotate(-3 12 12)">
      <rect x="3" y="5" width="18" height="14" rx="0.5" fill="none" stroke="currentColor" opacity="0.3" />
      <circle cx="6" cy="7" r="0.8" fill="currentColor" opacity="0.3" />
      <circle cx="18" cy="7" r="0.8" fill="currentColor" opacity="0.3" />
      <circle cx="6" cy="17" r="0.8" fill="currentColor" opacity="0.3" />
      <circle cx="18" cy="17" r="0.8" fill="currentColor" opacity="0.3" />
    </g>
    {/* Middle film strip with number */}
    <rect x="4" y="6" width="16" height="12" rx="0.5" fill="none" stroke="currentColor" />
    <circle cx="7" cy="8" r="0.8" fill="currentColor" />
    <circle cx="17" cy="8" r="0.8" fill="currentColor" />
    <circle cx="7" cy="16" r="0.8" fill="currentColor" />
    <circle cx="17" cy="16" r="0.8" fill="currentColor" />
    <text x="12" y="13.5" textAnchor="middle" fontSize="7" fill="currentColor" fontWeight="bold" fontFamily="Arial, sans-serif">1</text>
    {/* Front film strip (angled) */}
    <g transform="rotate(3 12 12)">
      <rect x="5" y="7" width="14" height="10" rx="0.5" fill="none" stroke="currentColor" opacity="0.5" />
      <circle cx="8" cy="9" r="0.6" fill="currentColor" opacity="0.5" />
      <circle cx="16" cy="9" r="0.6" fill="currentColor" opacity="0.5" />
      <circle cx="8" cy="15" r="0.6" fill="currentColor" opacity="0.5" />
      <circle cx="16" cy="15" r="0.6" fill="currentColor" opacity="0.5" />
    </g>
  </svg>
);

// Custom Rename & Cleanup Icon (overlapping rectangles with arrows)
const RenameCleanupIcon = ({ size = 20, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Back rectangle (left, slightly offset) */}
    <rect x="3" y="5" width="10" height="12" rx="1" fill="none" stroke="currentColor" opacity="0.7" />
    {/* Front rectangle (right, overlapping) */}
    <rect x="11" y="7" width="10" height="12" rx="1" fill="none" stroke="currentColor" />
    {/* Small arrows pointing outwards from corners */}
    <path d="M2 4l2 2-2 2" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <path d="M22 4l-2 2 2 2" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <path d="M2 20l2-2-2-2" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <path d="M22 20l-2-2 2-2" stroke="currentColor" strokeWidth="1.5" fill="none" />
  </svg>
);

function TMMHeader({ 
  onUpdateSources, 
  onSearchScrape, 
  onEdit, 
  onRenameCleanup,
  isLocked = false,
  hasNotifications = false,
  version = '5.2.4',
  onSettings,
  onPreferences,
  onInfo,
  activeSection = 'movies',
  onSectionChange
}) {
  const [activeDropdown, setActiveDropdown] = useState(null);

  const handleDropdownClick = (dropdownId) => {
    setActiveDropdown(activeDropdown === dropdownId ? null : dropdownId);
  };

  const handleClickOutside = (e) => {
    if (!e.target.closest('.tmm-header-dropdown')) {
      setActiveDropdown(null);
    }
  };

  React.useEffect(() => {
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const navigationSections = [
    { id: 'movies', label: 'Movies', icon: Film, showLabel: true },
    { id: 'film-collection', label: 'Film Collection', icon: FilmCollectionIcon, showLabel: false },
    { id: 'tv', label: 'TV', icon: Tv, showLabel: true },
  ];

  return (
    <div className="tmm-header">
      <div className="tmm-header-left">
        <div className="tmm-header-navigation">
          {navigationSections.map((section) => {
            const IconComponent = section.icon;
            const isActive = activeSection === section.id || (section.id === 'film-collection' && activeSection === 'movies');
            return (
              <button
                key={section.id}
                className={`tmm-nav-btn ${isActive ? 'active' : ''}`}
                onClick={() => {
                  if (section.id === 'film-collection') {
                    onSectionChange?.('movies');
                  } else {
                    onSectionChange?.(section.id);
                  }
                }}
                title={section.label}
              >
                <IconComponent size={20} />
                {section.showLabel && (
                  <span className="tmm-nav-label">{section.label.toUpperCase()}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="tmm-header-center">
        <div className="tmm-header-actions">
          <div className="tmm-header-dropdown">
            <button 
              className="tmm-action-btn tmm-btn-update"
              onClick={() => handleDropdownClick('update')}
            >
              <RotateCw size={20} className="tmm-icon-update" />
              <span>Update source(s)</span>
              <ChevronDown size={12} />
            </button>
            {activeDropdown === 'update' && (
              <div className="tmm-dropdown-menu">
                <button onClick={() => { onUpdateSources?.('all'); setActiveDropdown(null); }}>
                  <RefreshCw size={14} />
                  Update all data sources
                </button>
                <button onClick={() => { onUpdateSources?.('selected'); setActiveDropdown(null); }}>
                  <RefreshCw size={14} />
                  Update selected movie(s)
                </button>
                <button onClick={() => { onUpdateSources?.('find-missing'); setActiveDropdown(null); }}>
                  <Search size={14} />
                  Find missing movies in all data sources
                </button>
                <button onClick={() => { onUpdateSources?.('create-offline'); setActiveDropdown(null); }}>
                  <span>+</span>
                  Create new offline movie
                </button>
                <button onClick={() => { onUpdateSources?.('add-source'); setActiveDropdown(null); }}>
                  <span>+</span>
                  Add a new movie data source
                </button>
              </div>
            )}
          </div>

          <div className="tmm-header-dropdown">
            <button 
              className="tmm-action-btn tmm-btn-search"
              onClick={() => handleDropdownClick('search')}
            >
              <Search size={20} className="tmm-icon-search" />
              <span>Search & scrape</span>
              <ChevronDown size={12} />
            </button>
            {activeDropdown === 'search' && (
              <div className="tmm-dropdown-menu">
                <button onClick={() => { onSearchScrape?.('selected'); setActiveDropdown(null); }}>
                  <Search size={14} />
                  Search & scrape selected movie(s)
                </button>
                <button onClick={() => { onSearchScrape?.('force-match'); setActiveDropdown(null); }}>
                  <Search size={14} />
                  Search & scrape selected movie(s) - force best match
                </button>
                <button onClick={() => { onSearchScrape?.('scrape-metadata'); setActiveDropdown(null); }}>
                  <Search size={14} />
                  Scrape metadata for selected movie(s)
                </button>
                <button onClick={() => { onSearchScrape?.('unscraped'); setActiveDropdown(null); }}>
                  <Search size={14} />
                  Search & scrape all unscraped movie(s) - force best match
                </button>
              </div>
            )}
          </div>

          <div className="tmm-header-dropdown">
            <button 
              className="tmm-action-btn tmm-btn-edit"
              onClick={() => handleDropdownClick('edit')}
            >
              <Edit size={20} className="tmm-icon-edit" />
              <span>Edit</span>
              <ChevronDown size={12} />
            </button>
            {activeDropdown === 'edit' && (
              <div className="tmm-dropdown-menu">
                <button onClick={() => { onEdit?.('edit-movie'); setActiveDropdown(null); }}>
                  <Edit size={14} />
                  Edit movie
                </button>
                <button onClick={() => { onEdit?.('bulk-edit'); setActiveDropdown(null); }}>
                  <Edit size={14} />
                  Bulk editing
                </button>
                <button onClick={() => { onEdit?.('lock'); setActiveDropdown(null); }}>
                  Lock movie
                </button>
                <button onClick={() => { onEdit?.('unlock'); setActiveDropdown(null); }}>
                  Unlock movie
                </button>
                <div className="tmm-dropdown-divider" />
                <button onClick={() => { onEdit?.('watched-flag'); setActiveDropdown(null); }}>
                  Switch the "watched" flag for selected movie(s)
                </button>
                <button onClick={() => { onEdit?.('fetch-ratings'); setActiveDropdown(null); }}>
                  Fetch ratings for selected movie(s)
                </button>
                <button onClick={() => { onEdit?.('fetch-imdb-top250'); setActiveDropdown(null); }}>
                  Fetch IMDb Top 250 for selected movie(s)
                </button>
                <button onClick={() => { onEdit?.('find-sets'); setActiveDropdown(null); }}>
                  Find movie sets for selected movie(s)
                </button>
                <button onClick={() => { onEdit?.('change-source'); setActiveDropdown(null); }}>
                  Change data source of selected movie(s)
                </button>
                <div className="tmm-dropdown-divider" />
                <button onClick={() => { onEdit?.('rewrite-nfo'); setActiveDropdown(null); }}>
                  Rewrite NFO for selected movie(s)
                </button>
                <button onClick={() => { onEdit?.('read-nfo'); setActiveDropdown(null); }}>
                  Read data from NFO for selected movie(s)
                </button>
                <button onClick={() => { onEdit?.('update-media-info'); setActiveDropdown(null); }}>
                  Update media information of selected movie(s)
                </button>
                <button onClick={() => { onEdit?.('update-media-info-ignore-cache'); setActiveDropdown(null); }}>
                  Update media information of selected movie(s) (ignore XML cache)
                </button>
                <button onClick={() => { onEdit?.('detect-aspect-ratio'); setActiveDropdown(null); }}>
                  Detect aspect ratio of selected movie(s)
                </button>
              </div>
            )}
          </div>

          <div className="tmm-header-dropdown">
            <button 
              className="tmm-action-btn tmm-btn-rename"
              onClick={() => handleDropdownClick('rename')}
            >
              <RenameCleanupIcon size={20} className="tmm-icon-rename" />
              <span>Rename & cleanup</span>
              <ChevronDown size={12} />
            </button>
            {activeDropdown === 'rename' && (
              <div className="tmm-dropdown-menu">
                <button onClick={() => { onRenameCleanup?.('rename-selected'); setActiveDropdown(null); }}>
                  <FolderTree size={14} />
                  Rename/cleanup selected movie(s)
                </button>
                <button onClick={() => { onRenameCleanup?.('rename-dry-run'); setActiveDropdown(null); }}>
                  <FolderTree size={14} />
                  Rename/cleanup selected movie(s) - dry run
                </button>
                <button onClick={() => { onRenameCleanup?.('undo-rename'); setActiveDropdown(null); }}>
                  <span>↶</span>
                  Undo last rename
                </button>
                <button onClick={() => { onRenameCleanup?.('cleanup-unwanted'); setActiveDropdown(null); }}>
                  <span>✕</span>
                  Clean up "unwanted" files/folders in selected media folder(s)
                </button>
                <button onClick={() => { onRenameCleanup?.('clear-image-cache'); setActiveDropdown(null); }}>
                  Clear image cache for selected movie(s)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="tmm-header-right">
        <button 
          className="tmm-icon-btn"
          onClick={() => onSettings?.()}
          title="Settings"
        >
          <Wrench size={18} />
        </button>
        <button 
          className="tmm-icon-btn"
          onClick={() => onPreferences?.()}
          title="Preferences"
        >
          <Settings size={18} />
        </button>
        <button 
          className="tmm-icon-btn"
          onClick={() => onInfo?.()}
          title="Info"
        >
          <Info size={18} />
        </button>
        <button 
          className={`tmm-icon-btn ${isLocked ? 'locked' : 'unlocked'}`}
          title={isLocked ? 'Locked' : 'Unlocked'}
        >
          <Lock size={18} />
        </button>
        <button 
          className={`tmm-icon-btn ${hasNotifications ? 'has-notifications' : ''}`}
          title="Notifications"
        >
          <Bell size={18} />
          {hasNotifications && <span className="tmm-notification-badge" />}
        </button>
      </div>
    </div>
  );
}

export default TMMHeader;

