import React, { useState, useEffect } from 'react';
import FormatBuilder from './FormatBuilder';
import LicenseDisplay from './LicenseDisplay';
import { t, getCurrentLanguage, setCurrentLanguage } from '../utils/i18n';
import './SettingsDialog.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

const POST_PROCESSING_OPTIONS = [
  { key: 'fetch_artwork', label: 'Fetch artwork' },
  { key: 'fetch_cover_images', label: 'Fetch cover images' },
  { key: 'export_nfo_files', label: 'Export NFO files' },
  { key: 'export_url_files', label: 'Export URL files' },
  { key: 'export_xattr_folders', label: 'Export .xattr folders' },
  { key: 'import_companion_files', label: 'Import companion files' },
  { key: 'transcode_subtitle_files', label: 'Transcode subtitle files' },
  { key: 'fetch_subtitle_files', label: 'Fetch subtitle files' },
  { key: 'set_creation_date', label: 'Set creation date' },
  { key: 'update_time_stamp', label: 'Update time stamp' },
  { key: 'reveal_files', label: 'Reveal files' }
];

const LANGUAGE_OPTIONS = [
  'English',
  'Afrikaans',
  'Albanian',
  'Arabic',
  'Armenian',
  'Azerbaijani',
  'Basque',
  'Belarusian',
  'Bengali',
  'Bosnian',
  'Bulgarian',
  'Catalan; Valencian',
  'Chinese',
  'Croatian',
  'Czech',
  'Danish',
  'Dutch',
  'Estonian',
  'Finnish',
  'French',
  'German',
  'Greek',
  'Hindi',
  'Hungarian',
  'Icelandic',
  'Indonesian',
  'Italian',
  'Japanese',
  'Korean',
  'Latvian',
  'Lithuanian',
  'Malay',
  'Norwegian',
  'Polish',
  'Portuguese',
  'Romanian',
  'Russian',
  'Serbian',
  'Slovak',
  'Slovenian',
  'Spanish',
  'Swedish',
  'Thai',
  'Turkish',
  'Ukrainian',
  'Vietnamese'
];

const SEARCH_ENGINE_OPTIONS = ['Germany', 'United States', 'Japan', 'United Kingdom', 'France', 'Canada', 'Australia'];

const MATCH_MODE_OPTIONS = [
  { value: 'opportunistic', label: 'Opportunistic' },
  { value: 'strict', label: 'Strict' }
];

const EPISODE_ORDER_OPTIONS = [
  { value: 'airdate', label: 'Airdate' },
  { value: 'dvd', label: 'DVD' },
  { value: 'absolute', label: 'Absolute' },
  { value: 'date_and_title', label: 'Date and Title' }
];

const RATING_OPTIONS = ['UK', 'New Zealand', 'Australia', 'Canada', 'France', 'Ireland', 'Italy', 'Spain'];

const MENU_BUTTONS = [
  { key: 'open_file', label: 'Open File' },
  { key: 'copy', label: 'Copy' },
  { key: 'archive', label: 'Archive' },
  { key: 'presets', label: 'Presets' },
  { key: 'frame_grabber', label: 'Frame Grabber' },
  { key: 'imdb', label: 'IMDb' },
  { key: 'check_all', label: 'Check All' },
  { key: 'write', label: 'Write' },
  { key: 'autotag', label: 'Autotag' },
  { key: 'watch', label: 'Watch' }
];

const AUTOTAG_OPTIONS = [
  { key: 'only_use_first_source', label: 'Only Use First Source' },
  { key: 'dont_write_if_multiple_primary_search_results', label: "Don't Write If Multiple Primary Search Results" },
  { key: 'write_after_autotag', label: 'Write After autoTag' },
  { key: 'clear_queue_after_writing', label: 'Clear Queue After Writing' },
  { key: 'exit_after_autotag', label: 'Exit After autoTag' }
];

const PARSING_LIST_KEYS = [
  { key: 'tv_regular_expressions', label: 'TV Regular Expressions' },
  { key: 'movie_regular_expressions', label: 'Movie Regular Expressions' },
  { key: 'tv_strings_to_remove', label: 'TV Strings to Remove' },
  { key: 'movie_strings_to_remove', label: 'Movie Strings to Remove' }
];

const PARSING_CHECKBOXES = [
  { key: 'strip_parentheses_info', label: 'Strip () info' },
  { key: 'strip_leading_articles', label: 'Strip leading articles' },
  { key: 'use_episode_name_over_number', label: 'Use Episode Name over Number' }
];

const LINKAGE_OPTIONS = [
  { key: 'link_short_long_description', label: 'Link Short <-> Long Description' },
  { key: 'force_season_to_disc', label: 'Force Season -> Disc' },
  { key: 'force_long_to_short_description', label: 'Force Long to Short Description' },
  { key: 'force_artists_to_actors', label: 'Force Artists to Actors' },
  { key: 'dont_write_artists', label: "Don't Write Artists" },
  { key: 'force_episode_to_track', label: 'Force Episode to Track' },
  { key: 'force_episode_name_to_subtitle', label: 'Force Episode Name to Subtitle' },
  { key: 'force_short_description_to_comment', label: 'Force Short Description to Comment' },
  { key: 'force_long_description_to_comment', label: 'Force Long Description to Comment' },
  { key: 'force_short_description_to_subtitle', label: 'Force Short Description to Subtitle' },
  { key: 'force_long_description_to_subtitle', label: 'Force Long Description to Subtitle' },
  { key: 'force_short_to_tv_series_description', label: 'Force Short Description to TV Series Description' },
  { key: 'force_tv_episode_to_sort_title', label: 'Force TV episode to Sort Title' },
  { key: 'force_title_to_sort_title', label: 'Force Title to Sort Title' },
  { key: 'force_tv_episode_to_title', label: 'Force TV episode to Title' },
  { key: 'force_showname_to_artist', label: 'Force Showname to Artist' }
];

const DATA_CHECKBOXES = [
  { key: 'auto_search_tag_data', label: 'Automatically search for tag data' },
  { key: 'keep_movielibrary_synced', label: 'Keep MovieLibrary Synced' },
  { key: 'use_aired_episode_over_dvd', label: 'Use Aired Episode over DVD' },
  { key: 'get_data_from_tvmaze', label: 'Get data from TVMaze' },
  { key: 'get_data_from_themoviedb', label: 'Get data from theMovieDB' },
  { key: 'get_data_from_itunes', label: 'Get data from iTunes' },
  { key: 'but_dont_match_tv_show', label: "but don't match TV Show" },
  { key: 'get_data_from_thetvdb', label: 'Get data from theTVDB' },
  { key: 'use_exact_match', label: 'Use exact match' },
  { key: 'send_data_to_itunes_after_writing', label: 'Send data to iTunes after writing' },
  { key: 'filter_search_on_year', label: 'Filter Search on Year' },
  { key: 'include_character_name_in_actors', label: 'Include character name in actors' },
  { key: 'use_kodi_xbmc_filename', label: 'Use Kodi/XBMC filename' }
];

const RENAMING_BOOLEAN_OPTIONS = [
  { key: 'file_renaming_movies', label: 'Rename movie files' },
  { key: 'file_renaming_tv', label: 'Rename TV show files' },
  { key: 'title_renaming_movies', label: 'Rename movie titles' },
  { key: 'title_renaming_tv', label: 'Rename TV show titles' },
  { key: 'episode_title_renaming_tv', label: 'Episode title renaming' },
  { key: 'replace_invalid_chars', label: 'Replace invalid chars' },
  { key: 'camel_case_file_name', label: 'CamelCaseFileName' }
];

const RENAME_TEMPLATE_FIELDS = [
  { key: 'file_renaming_movies_template', label: 'Movies template', group: 'file' },
  { key: 'file_renaming_tv_template', label: 'TV Shows template', group: 'file' },
  { key: 'title_renaming_movies_template', label: 'Movies title template', group: 'title' },
  { key: 'title_renaming_tv_template', label: 'TV Shows title template', group: 'title' },
  { key: 'episode_title_renaming_template', label: 'Episode title template', group: 'episode' }
];

const FILE_PREFERENCE_INPUTS = [
  { key: 'place_movie_files_in', label: 'Place movie files in' },
  { key: 'place_tv_files_in', label: 'Place TV files in' }
];

const DATA_DIRECTORY_INPUTS = [
  { key: 'directory_mymovies_xml', label: 'Directory for MyMovies XML files' },
  { key: 'directory_log', label: 'Directory for log file' }
];

const FILE_CHECKBOXES = [
  { key: 'write_nfo_file', label: 'Write NFO File' },
  { key: 'write_wdtv_xml_file', label: 'Write WDTV XML File' },
  { key: 'write_plex_hint_file', label: 'Write Plex Hint File' },
  { key: 'write_kodi_data', label: 'Write Kodi Data' },
  { key: 'write_vsmeta_file', label: 'Write .vsmeta file' }
];

const GENERAL_CHECKBOXES = [
  { key: 'disable_automatic_archiving', label: 'Disable automatic archiving' },
  { key: 'check_all_before_write', label: 'Check All Before Write' },
  { key: 'include_comment_in_check_all', label: 'Include Comment in Check All' },
  { key: 'set_creation_date', label: 'Set Creation Date' }
];

function SettingsDialog({ isOpen, onClose }) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [showFormatBuilder, setShowFormatBuilder] = useState(false);
  const [formatBuilderType, setFormatBuilderType] = useState('movie');
  const [formatBuilderField, setFormatBuilderField] = useState('');
  const [currentLanguage, setCurrentLanguageState] = useState(getCurrentLanguage());
  const [selectedAvailableRating, setSelectedAvailableRating] = useState(null);
  const [selectedRatingItem, setSelectedRatingItem] = useState(null);
  const [selectedSearchOrderIndex, setSelectedSearchOrderIndex] = useState(null);
  const [newSubstitution, setNewSubstitution] = useState({ string: '', replacement: '' });

  useEffect(() => {
    if (isOpen) {
      loadConfig();
    }
  }, [isOpen]);

  // Load autostart and minimize to tray settings from Electron on mount
  useEffect(() => {
    if (config && window.electronAPI) {
      // Sync Electron settings with config
      if (config.autostart !== undefined) {
        window.electronAPI.setAutostart(config.autostart);
      }
      if (config.minimize_to_tray !== undefined) {
        window.electronAPI.setMinimizeToTray(config.minimize_to_tray);
      }
    }
  }, [config, isOpen]);

  // Listen for language changes
  useEffect(() => {
    const handleLanguageChange = (e) => {
      setCurrentLanguageState(e.detail.language);
    };
    window.addEventListener('languageChange', handleLanguageChange);
    return () => window.removeEventListener('languageChange', handleLanguageChange);
  }, []);

  const loadConfig = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/config`);
      if (response.ok) {
        const data = await response.json();
        setConfig(data);
      }
    } catch (err) {
      console.error('Error loading config:', err);
    }
  };

  const saveConfig = async () => {
    if (!config) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });

      if (response.ok) {
        alert('Settings saved successfully!');
        onClose();
      } else {
        alert('Error saving settings');
      }
    } catch (err) {
      alert(`Error saving settings: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const updateConfig = (key, value) => {
    setConfig(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const updateNestedConfig = (parent, key, value) => {
    setConfig(prev => ({
      ...prev,
      [parent]: {
        ...(prev[parent] || {}),
        [key]: value
      }
    }));
  };

  // ALL hooks must be called before any early returns
  // Calculate stable keys for dependency tracking
  const ratingsKey = config?.search_preferences?.ratings?.join('|') || '';
  const searchOrderKey = config?.data_preferences?.search_order?.join('|') || '';

  // Effect to sync selected rating items when ratings change
  useEffect(() => {
    if (!config) return;
    const currentRatingsList = config?.search_preferences?.ratings || [];
    const availableRatingsList = RATING_OPTIONS.filter((rating) => !currentRatingsList.includes(rating));
    
    if (selectedRatingItem && !currentRatingsList.includes(selectedRatingItem)) {
      setSelectedRatingItem(null);
    }
    if (selectedAvailableRating && !availableRatingsList.includes(selectedAvailableRating)) {
      setSelectedAvailableRating(null);
    }
  }, [ratingsKey, selectedAvailableRating, selectedRatingItem, config]);

  // Effect to sync selected search order index when search order changes
  useEffect(() => {
    if (!config) return;
    const searchOrderList = config?.data_preferences?.search_order || [];
    if (selectedSearchOrderIndex !== null) {
      if (selectedSearchOrderIndex < 0 || selectedSearchOrderIndex >= searchOrderList.length) {
        setSelectedSearchOrderIndex(null);
      }
    }
  }, [searchOrderKey, selectedSearchOrderIndex, config]);

  // Early return AFTER all hooks
  if (!isOpen || !config) return null;

  const postProcessingConfig = config.post_processing || {};
  const matchPreferencesConfig = config.match_preferences || {};
  const searchPreferencesConfig = config.search_preferences || {};
  const coverArtOptionsConfig = config.cover_art_options || {};
  const generalPreferences = config.general_preferences || {};
  const dataPreferences = config.data_preferences || {};
  const renamingPreferences = config.renaming_preferences || {};
  const filePreferences = config.file_preferences || {};
  const uiPreferences = config.ui_preferences || {};
  const autoTagPreferences = config.auto_tag_preferences || {};
  const parsingPreferences = config.parsing_preferences || {};
  const linkagePreferences = config.linkage_preferences || {};

  // Calculate derived values for render (after early return, config is guaranteed to exist)
  const currentRatings = searchPreferencesConfig?.ratings || [];
  const availableRatings = RATING_OPTIONS.filter((rating) => !currentRatings.includes(rating));
  const searchOrder = dataPreferences.search_order || [];

  const handleAddRating = () => {
    if (!selectedAvailableRating) return;
    const updated = [...currentRatings, selectedAvailableRating];
    updateNestedConfig('search_preferences', 'ratings', updated);
    setSelectedRatingItem(selectedAvailableRating);
    setSelectedAvailableRating(null);
  };

  const handleRemoveRating = () => {
    if (!selectedRatingItem) return;
    const updated = currentRatings.filter((rating) => rating !== selectedRatingItem);
    updateNestedConfig('search_preferences', 'ratings', updated);
  };

  const moveRating = (direction) => {
    if (!selectedRatingItem) return;
    const index = currentRatings.indexOf(selectedRatingItem);
    if (index === -1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentRatings.length) return;
    const updated = [...currentRatings];
    updated.splice(index, 1);
    updated.splice(targetIndex, 0, selectedRatingItem);
    updateNestedConfig('search_preferences', 'ratings', updated);
  };

  const handleMoveSearchOrder = (direction) => {
    if (selectedSearchOrderIndex === null) return;
    const targetIndex = direction === 'up' ? selectedSearchOrderIndex - 1 : selectedSearchOrderIndex + 1;
    if (targetIndex < 0 || targetIndex >= searchOrder.length) return;
    const updatedOrder = [...searchOrder];
    const [item] = updatedOrder.splice(selectedSearchOrderIndex, 1);
    updatedOrder.splice(targetIndex, 0, item);
    updateNestedConfig('data_preferences', 'search_order', updatedOrder);
    setSelectedSearchOrderIndex(targetIndex);
  };

  const handleClearUserGenres = () => {
    alert('User created genres cleared locally.');
  };

  const handleAddSubstitution = () => {
    const trimmed = newSubstitution.string.trim();
    if (!trimmed) return;
    const currentList = renamingPreferences.filename_string_substitution || [];
    const updated = [
      ...currentList,
      { string: trimmed, replacement: newSubstitution.replacement }
    ];
    updateNestedConfig('renaming_preferences', 'filename_string_substitution', updated);
    setNewSubstitution({ string: '', replacement: '' });
  };

  const handleRemoveSubstitution = (index) => {
    const currentList = renamingPreferences.filename_string_substitution || [];
    if (index < 0 || index >= currentList.length) return;
    const updated = [...currentList];
    updated.splice(index, 1);
    updateNestedConfig('renaming_preferences', 'filename_string_substitution', updated);
  };

  const handleMenuButtonToggle = (key) => {
    const updatedButtons = {
      ...(uiPreferences.menu_buttons || {}),
      [key]: !uiPreferences.menu_buttons?.[key]
    };
    updateNestedConfig('ui_preferences', 'menu_buttons', updatedButtons);
  };

  const handleMenuItemSizeChange = (value) => {
    updateNestedConfig('ui_preferences', 'menu_item_size', Number(value) || 0);
  };

  const handleFontSelect = () => {
    const font = prompt('Enter font name for menu labels:', uiPreferences.menu_font || '');
    if (font !== null) {
      updateNestedConfig('ui_preferences', 'menu_font', font);
    }
  };

  const handleAutoTagChange = (key, value) => {
    updateNestedConfig('auto_tag_preferences', key, value);
    if (key === 'write_after_autotag' && !value) {
      updateNestedConfig('auto_tag_preferences', 'clear_queue_after_writing', false);
    }
  };

  const handleParsingListChange = (key, value) => {
    const lines = value.split('\n').map((line) => line.trim()).filter(Boolean);
    updateNestedConfig('parsing_preferences', key, lines);
  };

  const handleParsingCheckboxChange = (key, value) => {
    updateNestedConfig('parsing_preferences', key, value);
  };

  const handleLinkageToggle = (key) => {
    updateNestedConfig('linkage_preferences', key, !linkagePreferences[key]);
  };

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>{t('settings.title')}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="settings-content">
          <div className="settings-tabs">
            <button
              className={`tab ${activeTab === 'general' ? 'active' : ''}`}
              onClick={() => setActiveTab('general')}
            >
              {t('settings.general')}
            </button>
            <button
              className={`tab ${activeTab === 'preferences' ? 'active' : ''}`}
              onClick={() => setActiveTab('preferences')}
            >
              {t('settings.preferences')}
            </button>
            <button
              className={`tab ${activeTab === 'renaming' ? 'active' : ''}`}
              onClick={() => setActiveTab('renaming')}
            >
              {t('settings.renaming')}
            </button>
            <button
              className={`tab ${activeTab === 'metadata' ? 'active' : ''}`}
              onClick={() => setActiveTab('metadata')}
            >
              {t('settings.metadata')}
            </button>
            <button
              className={`tab ${activeTab === 'files' ? 'active' : ''}`}
              onClick={() => setActiveTab('files')}
            >
              {t('settings.files')}
            </button>
            <button
              className={`tab ${activeTab === 'license' ? 'active' : ''}`}
              onClick={() => setActiveTab('license')}
            >
              {t('settings.license')}
            </button>
            <button
              className={`tab ${activeTab === 'about' ? 'active' : ''}`}
              onClick={() => setActiveTab('about')}
            >
              {t('settings.about')}
            </button>
          </div>

          <div className="settings-panel">
            {activeTab === 'general' && (
              <div className="settings-section">
                <h3>{t('settings.general.title')}</h3>
                
                <div className="setting-item">
                  <label>{t('settings.general.language')}</label>
                  <select
                    value={config.language || 'en'}
                    onChange={(e) => {
                      const newLang = e.target.value;
                      updateConfig('language', newLang);
                      setCurrentLanguage(newLang);
                      setCurrentLanguageState(newLang);
                    }}
                  >
                    <option value="en">English</option>
                    <option value="es">Español (Spanish)</option>
                    <option value="fr">Français (French)</option>
                    <option value="de">Deutsch (German)</option>
                  </select>
                </div>

                <div className="setting-item">
                  <label>Naming Syntax</label>
                  <select
                    value={config.naming_syntax || 'standard'}
                    onChange={(e) => updateConfig('naming_syntax', e.target.value)}
                  >
                    <option value="standard">Standard</option>
                    <option value="extended">Extended</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div className="setting-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={config.create_nfo || false}
                      onChange={(e) => updateConfig('create_nfo', e.target.checked)}
                    />
                    {t('settings.general.create_nfo')}
                  </label>
                </div>

                <div className="setting-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={config.download_images || false}
                      onChange={(e) => updateConfig('download_images', e.target.checked)}
                    />
                    {t('settings.general.download_images')}
                  </label>
                </div>

                <div className="setting-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={config.autostart || false}
                      onChange={(e) => {
                        updateConfig('autostart', e.target.checked);
                        // Notify Electron to update autostart
                        if (window.electronAPI) {
                          window.electronAPI.setAutostart(e.target.checked);
                        }
                      }}
                    />
                    {t('settings.general.autostart')}
                  </label>
                </div>

                <div className="setting-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={config.minimize_to_tray || false}
                      onChange={(e) => {
                        updateConfig('minimize_to_tray', e.target.checked);
                        // Notify Electron to update tray behavior
                        if (window.electronAPI) {
                          window.electronAPI.setMinimizeToTray(e.target.checked);
                        }
                      }}
                    />
                    {t('settings.general.minimize_to_tray')}
                  </label>
                  <p style={{ fontSize: '0.75rem', color: '#718096', marginTop: '0.25rem' }}>
                    When enabled, closing the window will minimize to tray instead of exiting
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div className="settings-section preferences-section">
                <h3>{t('settings.preferences.title')}</h3>

                <div className="preferences-grid">
                  <div className="preferences-card ui-card">
                    <div className="preferences-card-title">UI Preferences</div>
                    <div className="menu-checkbox-grid">
                      {MENU_BUTTONS.map((button) => (
                        <label key={button.key} className="preference-checkbox">
                          <input
                            type="checkbox"
                            checked={uiPreferences.menu_buttons?.[button.key] ?? true}
                            onChange={() => handleMenuButtonToggle(button.key)}
                          />
                          {button.label}
                        </label>
                      ))}
                    </div>
                    <div className="ui-controls">
                      <label>
                        Menu Item Size (17 - 68)
                        <input
                          type="number"
                          min="17"
                          max="68"
                          value={uiPreferences.menu_item_size ?? 68}
                          onChange={(e) => handleMenuItemSizeChange(e.target.value)}
                        />
                      </label>
                      <button type="button" onClick={handleFontSelect}>
                        Select Font
                      </button>
                      <p className="input-hint">Font: {uiPreferences.menu_font || 'Default'}</p>
                    </div>
                  </div>

                  <div className="preferences-card auto-tag-card">
                    <div className="preferences-card-title">autoTag Preferences</div>
                    <div className="auto-tag-grid">
                      {AUTOTAG_OPTIONS.map((option) => (
                        <label key={option.key} className="preference-checkbox">
                          <input
                            type="checkbox"
                            checked={autoTagPreferences[option.key] || false}
                            disabled={option.key === 'clear_queue_after_writing' && !autoTagPreferences.write_after_autotag}
                            onChange={(e) => handleAutoTagChange(option.key, e.target.checked)}
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="preferences-card parsing-card">
                    <div className="preferences-card-title">Parsing Preferences</div>
                    {PARSING_LIST_KEYS.map((item) => (
                      <label key={item.key} className="parsing-field">
                        <span>{item.label}</span>
                        <textarea
                          rows={3}
                          value={(parsingPreferences[item.key] || []).join('\n')}
                          onChange={(e) => handleParsingListChange(item.key, e.target.value)}
                        />
                      </label>
                    ))}
                    <div className="parsing-checkbox-row">
                      {PARSING_CHECKBOXES.map((option) => (
                        <label key={option.key} className="preference-checkbox">
                          <input
                            type="checkbox"
                            checked={parsingPreferences[option.key] || false}
                            onChange={(e) => handleParsingCheckboxChange(option.key, e.target.checked)}
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="preferences-card linkage-card">
                    <div className="preferences-card-title">Linkage Preferences</div>
                    <div className="linkage-grid">
                      {LINKAGE_OPTIONS.map((option) => (
                        <label key={option.key} className="preference-checkbox">
                          <input
                            type="checkbox"
                            checked={linkagePreferences[option.key] || false}
                            onChange={() => handleLinkageToggle(option.key)}
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="preferences-card general-card">
                    <div className="preferences-card-title">General Preferences</div>
                    <div className="general-input-row">
                      <span>Check for updates on startup every</span>
                      <input
                        type="number"
                        min="1"
                        value={generalPreferences.check_updates_every ?? 7}
                        onChange={(e) =>
                          updateNestedConfig(
                            'general_preferences',
                            'check_updates_every',
                            Number(e.target.value) || 1
                          )
                        }
                      />
                      <span>days</span>
                    </div>
                    {GENERAL_CHECKBOXES.map((option) => (
                      <label key={option.key} className="preference-checkbox">
                        <input
                          type="checkbox"
                          checked={generalPreferences[option.key] || false}
                          onChange={(e) =>
                            updateNestedConfig('general_preferences', option.key, e.target.checked)
                          }
                        />
                        {option.label}
                      </label>
                    ))}
                    <div className="inline-inputs">
                      <label>
                        Separator for Actors, etc.
                        <input
                          type="text"
                          value={generalPreferences.separator_for_actors || ','}
                          onChange={(e) =>
                            updateNestedConfig('general_preferences', 'separator_for_actors', e.target.value)
                          }
                        />
                      </label>
                    </div>
                    <div className="inline-inputs">
                      <label>
                        Min Width for 720p
                        <input
                          type="number"
                          value={generalPreferences.min_width_720p ?? 1280}
                          min="0"
                          onChange={(e) =>
                            updateNestedConfig(
                              'general_preferences',
                              'min_width_720p',
                              Number(e.target.value) || 0
                            )
                          }
                        />
                      </label>
                      <label>
                        Min Width for 1080p
                        <input
                          type="number"
                          value={generalPreferences.min_width_1080p ?? 1920}
                          min="0"
                          onChange={(e) =>
                            updateNestedConfig(
                              'general_preferences',
                              'min_width_1080p',
                              Number(e.target.value) || 0
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div className="preferences-card data-card">
                    <div className="preferences-card-title">Data Preferences</div>
                    <div className="data-checkbox-grid">
                      {DATA_CHECKBOXES.map((option) => (
                        <label key={option.key} className="preference-checkbox">
                          <input
                            type="checkbox"
                            checked={dataPreferences[option.key] || false}
                            onChange={(e) =>
                              updateNestedConfig('data_preferences', option.key, e.target.checked)
                            }
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                    <div className="data-line">
                      <label>Date Format String</label>
                      <input
                        type="text"
                        value={dataPreferences.date_format_string || 'yyyy-MM-dd'}
                        onChange={(e) =>
                          updateNestedConfig('data_preferences', 'date_format_string', e.target.value)
                        }
                      />
                    </div>
                    {DATA_DIRECTORY_INPUTS.map((input) => (
                      <div key={input.key} className="data-line">
                        <label>{input.label}</label>
                        <input
                          type="text"
                          value={dataPreferences[input.key] || ''}
                          onChange={(e) =>
                            updateNestedConfig('data_preferences', input.key, e.target.value)
                          }
                        />
                      </div>
                    ))}
                    <div className="data-line search-order-panel">
                      <div className="search-order-title">Search Order</div>
                      <div className="search-order-list">
                        {searchOrder.map((engine, index) => (
                          <button
                            type="button"
                            key={`${engine}-${index}`}
                            className={selectedSearchOrderIndex === index ? 'active' : ''}
                            onClick={() => setSelectedSearchOrderIndex(index)}
                          >
                            {engine}
                          </button>
                        ))}
                      </div>
                      <div className="search-order-controls">
                        <button
                          type="button"
                          onClick={() => handleMoveSearchOrder('up')}
                          disabled={selectedSearchOrderIndex === null || selectedSearchOrderIndex === 0}
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveSearchOrder('down')}
                          disabled={
                            selectedSearchOrderIndex === null ||
                            selectedSearchOrderIndex === searchOrder.length - 1 ||
                            searchOrder.length === 0
                          }
                        >
                          ▼
                        </button>
                      </div>
                    </div>
                    <button type="button" className="clear-btn" onClick={handleClearUserGenres}>
                      Clear user created genres
                    </button>
                  </div>

                  <div className="preferences-card renaming-card">
                    <div className="preferences-card-title">Renaming Preferences</div>
                    <div className="renaming-grid">
                      <div className="renaming-column">
                        <p className="renaming-subtitle">File Renaming</p>
                        <div className="renaming-row">
                          <label className="preference-checkbox">
                            <input
                              type="checkbox"
                              checked={renamingPreferences.file_renaming_movies || false}
                              onChange={(e) =>
                                updateNestedConfig('renaming_preferences', 'file_renaming_movies', e.target.checked)
                              }
                            />
                            Movies
                          </label>
                          <input
                            type="text"
                            placeholder="Template"
                            value={renamingPreferences.file_renaming_movies_template || ''}
                            onChange={(e) =>
                              updateNestedConfig(
                                'renaming_preferences',
                                'file_renaming_movies_template',
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="renaming-row">
                          <label className="preference-checkbox">
                            <input
                              type="checkbox"
                              checked={renamingPreferences.file_renaming_tv || false}
                              onChange={(e) =>
                                updateNestedConfig('renaming_preferences', 'file_renaming_tv', e.target.checked)
                              }
                            />
                            TV Shows
                          </label>
                          <input
                            type="text"
                            placeholder="Template"
                            value={renamingPreferences.file_renaming_tv_template || ''}
                            onChange={(e) =>
                              updateNestedConfig(
                                'renaming_preferences',
                                'file_renaming_tv_template',
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="preference-checkbox inline-checkbox">
                          <label>
                            <input
                              type="checkbox"
                              checked={renamingPreferences.replace_invalid_chars || false}
                              onChange={(e) =>
                                updateNestedConfig('renaming_preferences', 'replace_invalid_chars', e.target.checked)
                              }
                            />
                            Replace invalid chars with
                          </label>
                          <input
                            type="text"
                            value={renamingPreferences.replace_invalid_chars_with || ''}
                            placeholder="_"
                            onChange={(e) =>
                              updateNestedConfig(
                                'renaming_preferences',
                                'replace_invalid_chars_with',
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="pref-substitution">
                          <p className="small-title">Filename String Substitution</p>
                          <div className="substitution-table">
                            <div className="substitution-row substitution-header">
                              <span>String</span>
                              <span>Replacement</span>
                              <span />
                            </div>
                            {(renamingPreferences.filename_string_substitution || []).map((row, index) => (
                              <div className="substitution-row" key={`${row.string}-${index}`}>
                                <span>{row.string || '—'}</span>
                                <span>{row.replacement || '—'}</span>
                                <button type="button" onClick={() => handleRemoveSubstitution(index)}>
                                  Remove
                                </button>
                              </div>
                            ))}
                            <div className="substitution-row new-row">
                              <input
                                type="text"
                                value={newSubstitution.string}
                                placeholder="String"
                                onChange={(e) =>
                                  setNewSubstitution((prev) => ({ ...prev, string: e.target.value }))
                                }
                              />
                              <input
                                type="text"
                                value={newSubstitution.replacement}
                                placeholder="Replacement"
                                onChange={(e) =>
                                  setNewSubstitution((prev) => ({ ...prev, replacement: e.target.value }))
                                }
                              />
                              <button type="button" onClick={handleAddSubstitution}>
                                Add
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="renaming-column">
                        <p className="renaming-subtitle">Title Renaming</p>
                        <div className="renaming-row">
                          <label className="preference-checkbox">
                            <input
                              type="checkbox"
                              checked={renamingPreferences.title_renaming_movies || false}
                              onChange={(e) =>
                                updateNestedConfig('renaming_preferences', 'title_renaming_movies', e.target.checked)
                              }
                            />
                            Movies
                          </label>
                          <input
                            type="text"
                            placeholder="Template"
                            value={renamingPreferences.title_renaming_movies_template || ''}
                            onChange={(e) =>
                              updateNestedConfig(
                                'renaming_preferences',
                                'title_renaming_movies_template',
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="renaming-row">
                          <label className="preference-checkbox">
                            <input
                              type="checkbox"
                              checked={renamingPreferences.title_renaming_tv || false}
                              onChange={(e) =>
                                updateNestedConfig('renaming_preferences', 'title_renaming_tv', e.target.checked)
                              }
                            />
                            TV Shows
                          </label>
                          <input
                            type="text"
                            placeholder="Template"
                            value={renamingPreferences.title_renaming_tv_template || ''}
                            onChange={(e) =>
                              updateNestedConfig(
                                'renaming_preferences',
                                'title_renaming_tv_template',
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="renaming-row">
                          <label className="preference-checkbox">
                            <input
                              type="checkbox"
                              checked={renamingPreferences.episode_title_renaming_tv || false}
                              onChange={(e) =>
                                updateNestedConfig(
                                  'renaming_preferences',
                                  'episode_title_renaming_tv',
                                  e.target.checked
                                )
                              }
                            />
                            Episode Title Renaming
                          </label>
                          <input
                            type="text"
                            placeholder="Template"
                            value={renamingPreferences.episode_title_renaming_template || ''}
                            onChange={(e) =>
                              updateNestedConfig(
                                'renaming_preferences',
                                'episode_title_renaming_template',
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="preferences-card file-card">
                    <div className="preferences-card-title">File Preferences</div>
                    {FILE_PREFERENCE_INPUTS.map((input) => (
                      <div key={input.key} className="file-input-row">
                        <label>{input.label}</label>
                        <input
                          type="text"
                          value={filePreferences[input.key] || ''}
                          onChange={(e) =>
                            updateNestedConfig('file_preferences', input.key, e.target.value)
                          }
                          placeholder="Path or template"
                        />
                      </div>
                    ))}
                    <div className="file-checkbox-grid">
                      {FILE_CHECKBOXES.map((option) => (
                        <label key={option.key} className="preference-checkbox">
                          <input
                            type="checkbox"
                            checked={filePreferences[option.key] || false}
                            onChange={(e) =>
                              updateNestedConfig('file_preferences', option.key, e.target.checked)
                            }
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="preferences-card">
                    <div className="preferences-card-title">
                      {t('settings.preferences.post_processing')}
                    </div>
                    <div className="post-processing-grid">
                      {POST_PROCESSING_OPTIONS.map((option) => (
                        <label key={option.key} className="preference-checkbox">
                          <input
                            type="checkbox"
                            checked={postProcessingConfig[option.key] ?? false}
                            onChange={(e) =>
                              updateNestedConfig('post_processing', option.key, e.target.checked)
                            }
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="preferences-card">
                    <div className="preferences-card-title">
                      {t('settings.preferences.match')}
                    </div>
                    <div className="match-section">
                      <label className="match-label">{t('settings.preferences.languages')}</label>
                      <select
                        className="match-language-select"
                        value={matchPreferencesConfig.language || 'English'}
                        onChange={(e) =>
                          updateNestedConfig('match_preferences', 'language', e.target.value)
                        }
                        size={6}
                      >
                        {LANGUAGE_OPTIONS.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="radio-group">
                      <div className="radio-group-title">Match Mode</div>
                      <div className="radio-row">
                        {MATCH_MODE_OPTIONS.map((mode) => (
                          <label key={mode.value} className="radio-chip">
                            <input
                              type="radio"
                              name="matchMode"
                              value={mode.value}
                              checked={matchPreferencesConfig.match_mode === mode.value}
                              onChange={() =>
                                updateNestedConfig('match_preferences', 'match_mode', mode.value)
                              }
                            />
                            {mode.label}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="radio-group">
                      <div className="radio-group-title">Episode Order</div>
                      <div className="radio-row">
                        {EPISODE_ORDER_OPTIONS.map((order) => (
                          <label key={order.value} className="radio-chip">
                            <input
                              type="radio"
                              name="episodeOrder"
                              value={order.value}
                              checked={matchPreferencesConfig.episode_order === order.value}
                              onChange={() =>
                                updateNestedConfig('match_preferences', 'episode_order', order.value)
                              }
                            />
                            {order.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="preferences-card">
                    <div className="preferences-card-title">
                      {t('settings.preferences.search')}
                    </div>
                    <div className="search-field">
                      <label>{t('settings.preferences.search_engine')}</label>
                      <select
                        value={searchPreferencesConfig.search_engine || SEARCH_ENGINE_OPTIONS[0]}
                        onChange={(e) =>
                          updateNestedConfig('search_preferences', 'search_engine', e.target.value)
                        }
                      >
                        {SEARCH_ENGINE_OPTIONS.map((engine) => (
                          <option key={engine} value={engine}>
                            {engine}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="search-field">
                      <label>{t('settings.preferences.languages')}</label>
                      <select
                        multiple
                        className="language-multiselect"
                        value={searchPreferencesConfig.preferred_languages || []}
                        onChange={(e) => {
                          const values = Array.from(e.target.selectedOptions).map(
                            (option) => option.value
                          );
                          updateNestedConfig('search_preferences', 'preferred_languages', values);
                        }}
                        size={8}
                      >
                        {LANGUAGE_OPTIONS.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                      <p className="input-hint">{t('settings.preferences.language_hint')}</p>
                    </div>
                    <div className="ratings-transfer">
                      <div className="list-panel">
                        <span className="list-panel-title">Available Ratings</span>
                        <div className="list-items">
                          {availableRatings.length === 0 ? (
                            <div className="list-empty">All ratings added</div>
                          ) : (
                            availableRatings.map((rating) => (
                              <button
                                type="button"
                                key={rating}
                                className={selectedAvailableRating === rating ? 'active' : ''}
                                onClick={() => setSelectedAvailableRating(rating)}
                              >
                                {rating}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                      <div className="list-tools">
                        <button type="button" onClick={handleAddRating} disabled={!selectedAvailableRating}>
                          ▶
                        </button>
                        <button type="button" onClick={handleRemoveRating} disabled={!selectedRatingItem}>
                          ◀
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRating('up')}
                          disabled={!selectedRatingItem || currentRatings.indexOf(selectedRatingItem) <= 0}
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRating('down')}
                          disabled={
                            !selectedRatingItem ||
                            currentRatings.indexOf(selectedRatingItem) === currentRatings.length - 1
                          }
                        >
                          ▼
                        </button>
                      </div>
                      <div className="list-panel">
                        <span className="list-panel-title">{t('settings.preferences.ratings')}</span>
                        <div className="list-items">
                          {currentRatings.length === 0 ? (
                            <div className="list-empty">No ratings selected yet</div>
                          ) : (
                            currentRatings.map((rating) => (
                              <button
                                type="button"
                                key={rating}
                                className={selectedRatingItem === rating ? 'active' : ''}
                                onClick={() => setSelectedRatingItem(rating)}
                              >
                                {rating}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="preferences-card">
                    <div className="preferences-card-title">
                      {t('settings.preferences.cover_art')}
                    </div>
                    <div className="cover-options-grid">
                      <label className="preference-checkbox">
                        <input
                          type="checkbox"
                          checked={coverArtOptionsConfig.use_episode_cover_art || false}
                          onChange={(e) =>
                            updateNestedConfig('cover_art_options', 'use_episode_cover_art', e.target.checked)
                          }
                        />
                        Use Episode Cover Art
                      </label>
                      <label className="preference-checkbox">
                        <input
                          type="checkbox"
                          checked={coverArtOptionsConfig.save_cover_image || false}
                          onChange={(e) =>
                            updateNestedConfig('cover_art_options', 'save_cover_image', e.target.checked)
                          }
                        />
                        Save Cover Image
                      </label>
                      <label className="preference-checkbox">
                        <input
                          type="checkbox"
                          checked={coverArtOptionsConfig.use_generic_names || false}
                          onChange={(e) =>
                            updateNestedConfig('cover_art_options', 'use_generic_names', e.target.checked)
                          }
                        />
                        Use generic names
                      </label>
                      <label className="preference-checkbox">
                        <input
                          type="checkbox"
                          checked={coverArtOptionsConfig.covers_in_all_languages || false}
                          onChange={(e) =>
                            updateNestedConfig(
                              'cover_art_options',
                              'covers_in_all_languages',
                              e.target.checked
                            )
                          }
                        />
                        Covers in all languages
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'renaming' && (
              <div className="settings-section">
                <h3>Renaming Settings</h3>
                
                <div className="setting-item">
                  <label>Default Movie Format</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={config.default_movie_format || '{title} ({year})'}
                      onChange={(e) => updateConfig('default_movie_format', e.target.value)}
                      placeholder="{title} ({year})"
                      style={{ flex: 1 }}
                    />
                    <button
                      className="btn btn-small"
                      onClick={() => {
                        setFormatBuilderType('movie');
                        setFormatBuilderField('default_movie_format');
                        setShowFormatBuilder(true);
                      }}
                    >
                      Builder
                    </button>
                  </div>
                </div>

                <div className="setting-item">
                  <label>Default Series Format</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={config.default_series_format || '{title} - S{season:02d}E{episode:02d}'}
                      onChange={(e) => updateConfig('default_series_format', e.target.value)}
                      placeholder="{title} - S{season:02d}E{episode:02d}"
                      style={{ flex: 1 }}
                    />
                    <button
                      className="btn btn-small"
                      onClick={() => {
                        setFormatBuilderType('series');
                        setFormatBuilderField('default_series_format');
                        setShowFormatBuilder(true);
                      }}
                    >
                      Builder
                    </button>
                  </div>
                </div>

                <div className="setting-item">
                  <label>Default Anime Format</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={config.default_anime_format || '{title} - S{season:02d}E{episode:02d}'}
                      onChange={(e) => updateConfig('default_anime_format', e.target.value)}
                      placeholder="{title} - S{season:02d}E{episode:02d}"
                      style={{ flex: 1 }}
                    />
                    <button
                      className="btn btn-small"
                      onClick={() => {
                        setFormatBuilderType('anime');
                        setFormatBuilderField('default_anime_format');
                        setShowFormatBuilder(true);
                      }}
                    >
                      Builder
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'metadata' && (
              <div className="settings-section">
                <h3>Metadata Sources</h3>
                
                <div className="setting-item">
                  <label>Preferred Anime Sources</label>
                  <input
                    type="text"
                    value={(config.preferred_sources?.anime || []).join(', ')}
                    onChange={(e) => updateNestedConfig('preferred_sources', 'anime', e.target.value.split(',').map(s => s.trim()))}
                    placeholder="anidb, thetvdb, kitsu"
                  />
                </div>

                <div className="setting-item">
                  <label>Preferred Series Sources</label>
                  <input
                    type="text"
                    value={(config.preferred_sources?.series || []).join(', ')}
                    onChange={(e) => updateNestedConfig('preferred_sources', 'series', e.target.value.split(',').map(s => s.trim()))}
                    placeholder="thetvdb, tvmaze, tmdb"
                  />
                </div>

                <div className="setting-item">
                  <label>Preferred Movie Sources</label>
                  <input
                    type="text"
                    value={(config.preferred_sources?.movies || []).join(', ')}
                    onChange={(e) => updateNestedConfig('preferred_sources', 'movies', e.target.value.split(',').map(s => s.trim()))}
                    placeholder="tmdb, imdb, omdb"
                  />
                </div>

                <div className="setting-item">
                  <label>TMDB API Key (optional)</label>
                  <input
                    type="password"
                    value={config.tmdb_api_key || ''}
                    onChange={(e) => updateConfig('tmdb_api_key', e.target.value)}
                    placeholder="Enter TMDB API key"
                  />
                </div>

                <div className="setting-item">
                  <label>TheTVDB API Key (optional)</label>
                  <input
                    type="password"
                    value={config.thetvdb_api_key || ''}
                    onChange={(e) => updateConfig('thetvdb_api_key', e.target.value)}
                    placeholder="Enter TheTVDB API key"
                  />
                </div>
              </div>
            )}

            {activeTab === 'files' && (
              <div className="settings-section">
                <h3>File Organization</h3>
                
                <div className="setting-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={config.auto_move_files || false}
                      onChange={(e) => updateConfig('auto_move_files', e.target.checked)}
                    />
                    Automatically move files to organized structure
                  </label>
                </div>

                <div className="setting-item">
                  <label>Default Library Path</label>
                  <input
                    type="text"
                    value={config.default_library_path || ''}
                    onChange={(e) => updateConfig('default_library_path', e.target.value)}
                    placeholder="C:\Media\Movies"
                  />
                </div>

                <div className="setting-item">
                  <label>Movie Move Path</label>
                  <input
                    type="text"
                    value={config.move_paths?.movies || ''}
                    onChange={(e) => updateNestedConfig('move_paths', 'movies', e.target.value)}
                    placeholder="Q:\Movies\{title} ({year})"
                  />
                </div>

                <div className="setting-item">
                  <label>Series Move Path</label>
                  <input
                    type="text"
                    value={config.move_paths?.series || ''}
                    onChange={(e) => updateNestedConfig('move_paths', 'series', e.target.value)}
                    placeholder="Q:\Series\{title}\{season}"
                  />
                </div>

                <div className="setting-item">
                  <label>Anime Move Path</label>
                  <input
                    type="text"
                    value={config.move_paths?.anime || ''}
                    onChange={(e) => updateNestedConfig('move_paths', 'anime', e.target.value)}
                    placeholder="Q:\Anime\{title}\{season}"
                  />
                </div>
              </div>
            )}

            {activeTab === 'license' && (
              <div className="settings-section">
                <h3>License & Usage</h3>
                <LicenseDisplay />
              </div>
            )}

            {activeTab === 'about' && (
              <div className="settings-section">
                <h3>{t('about.title')}</h3>
                
                <div className="setting-item">
                  <p style={{ marginBottom: '1rem', color: '#4a5568' }}>
                    {t('about.description')}
                  </p>
                  
                  <div style={{ marginTop: '2rem' }}>
                    <h4 style={{ marginBottom: '0.5rem', color: '#2d3748' }}>{t('about.contact')}</h4>
                    <p style={{ marginBottom: '0.5rem' }}>
                      {t('about.contact_desc')}
                    </p>
                    <a
                      href="mailto:rename@arrr.app"
                      style={{
                        display: 'inline-block',
                        padding: '0.5rem 1rem',
                        backgroundColor: '#667eea',
                        color: 'white',
                        textDecoration: 'none',
                        borderRadius: '6px',
                        fontWeight: '500',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseEnter={(e) => e.target.style.backgroundColor = '#5568d3'}
                      onMouseLeave={(e) => e.target.style.backgroundColor = '#667eea'}
                      onClick={(e) => {
                        e.preventDefault();
                        window.location.href = 'mailto:rename@arrr.app';
                      }}
                    >
                      📧 rename@arrr.app
                    </a>
                  </div>

                  <div style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid #e2e8f0' }}>
                    <h4 style={{ marginBottom: '0.5rem', color: '#2d3748' }}>{t('about.version')}</h4>
                    <p style={{ color: '#718096', fontSize: '0.875rem' }}>
                      {t('about.version')} 1.0.0
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="settings-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button className="btn btn-primary" onClick={saveConfig} disabled={loading}>
            {loading ? t('common.loading') : t('common.save')}
          </button>
        </div>
      </div>

      <FormatBuilder
        isOpen={showFormatBuilder}
        onClose={() => setShowFormatBuilder(false)}
        onSave={(format) => {
          if (formatBuilderField) {
            updateConfig(formatBuilderField, format);
          }
        }}
        initialFormat={config?.[formatBuilderField] || ''}
        mediaType={formatBuilderType}
      />
    </div>
  );
}

export default SettingsDialog;

