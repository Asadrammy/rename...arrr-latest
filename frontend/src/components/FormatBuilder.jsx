import React, { useState, useEffect } from 'react';
import './FormatBuilder.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function FormatBuilder({ isOpen, onClose, onFormatSelected, fileInfo }) {
  const [formatString, setFormatString] = useState('');
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedSyntax, setSelectedSyntax] = useState('standard');
  const [availableVariables, setAvailableVariables] = useState([]);

  useEffect(() => {
    if (isOpen && fileInfo) {
      // Extract available variables from file info
      const vars = [];
      const parsed = fileInfo.parsed_info || {};
      
      if (parsed && parsed.title) vars.push({ name: 'title', value: parsed.title, description: 'Title' });
      if (parsed && parsed.year) vars.push({ name: 'year', value: parsed.year, description: 'Year' });
      if (parsed && parsed.season !== undefined) vars.push({ name: 'season', value: parsed.season, description: 'Season' });
      if (parsed && parsed.episode !== undefined) vars.push({ name: 'episode', value: parsed.episode, description: 'Episode' });
      if (parsed && parsed.quality) vars.push({ name: 'quality', value: parsed.quality, description: 'Quality' });
      if (parsed && parsed.codec) vars.push({ name: 'codec', value: parsed.codec, description: 'Codec' });
      
      setAvailableVariables(vars);
      
      // Set default format based on media type
      const defaultFormat = getDefaultFormat(fileInfo.media_type || 'movie', selectedSyntax);
      setFormatString(defaultFormat);
    }
  }, [isOpen, fileInfo, selectedSyntax]);

  useEffect(() => {
    if (formatString && fileInfo) {
      const timeoutId = setTimeout(() => {
        generatePreview();
      }, 300); // Debounce preview generation
      return () => clearTimeout(timeoutId);
    }
  }, [formatString, fileInfo, selectedSyntax]);

  const getDefaultFormat = (mediaType, syntax) => {
    if (syntax === 'standard') {
      if (mediaType === 'movie') return '{n} ({y})';
      if (mediaType === 'series' || mediaType === 'anime') return '{n} - {s00e00}';
      return '{n}';
    } else if (syntax === 'extended') {
      if (mediaType === 'movie') return '{title} ({year})';
      if (mediaType === 'series' || mediaType === 'anime') return '{title} - S{season:02d}E{episode:02d}';
      return '{title}';
    } else {
      if (mediaType === 'movie') return '{title} ({year})';
      if (mediaType === 'series' || mediaType === 'anime') return '{title} - S{season:02d}E{episode:02d}';
      return '{title}';
    }
  };

  const generatePreview = async () => {
    if (!formatString || !fileInfo) {
      setPreview('');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/files/generate-name`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          file_info: fileInfo,
          format_string: formatString || null,
          media_type: fileInfo?.media_type || null,
          naming_syntax: selectedSyntax || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      setPreview(data.new_name || '');
    } catch (err) {
      setError(err.message);
      setPreview('');
    } finally {
      setLoading(false);
    }
  };

  const insertVariable = (varName) => {
    const syntaxMap = {
      standard: {
        title: '{n}',
        year: '{y}',
        season: '{s}',
        episode: '{e}',
        quality: '{vf}',
        codec: '{vc}',
      },
      extended: {
        title: '{title}',
        year: '{year}',
        season: '{season}',
        episode: '{episode}',
        quality: '{quality}',
        codec: '{codec}',
      },
      custom: {
        title: '{title}',
        year: '{year}',
        season: '{season}',
        episode: '{episode}',
        quality: '{quality}',
        codec: '{codec}',
      },
    };

    const varCode = syntaxMap[selectedSyntax]?.[varName] || `{${varName}}`;
    const cursorPos = document.activeElement?.selectionStart || formatString.length;
    const newFormat = formatString.slice(0, cursorPos) + varCode + formatString.slice(cursorPos);
    setFormatString(newFormat);
  };

  const handleSave = () => {
    if (onFormatSelected) {
      onFormatSelected(formatString, selectedSyntax);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="format-builder-overlay" onClick={onClose}>
      <div className="format-builder-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="format-builder-header">
          <h2>Episode Format</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="format-builder-content">
          {fileInfo && (
            <div className="format-sample-file">
              {fileInfo.original_name || fileInfo.name || 'Sample file has not been set. Click \'Change Sample\' to select a sample file.'}
            </div>
          )}

          <div className="format-code-editor">
            <textarea
              className="format-code-textarea"
              value={formatString}
              onChange={(e) => setFormatString(e.target.value)}
              placeholder="Enter format string (e.g., {n} - {s00e00} - {t})"
              spellCheck={false}
            />
          </div>

          <div className="format-syntax-examples">
            <div className="format-syntax-section">
              <h4>Syntax</h4>
              <div className="syntax-list">
                <div className="syntax-item"><code>{selectedSyntax === 'standard' ? '{n}' : '{title}'}</code> - name</div>
                <div className="syntax-item"><code>{selectedSyntax === 'standard' ? '{s}' : '{season}'}</code> - season</div>
                <div className="syntax-item"><code>{selectedSyntax === 'standard' ? '{e}' : '{episode}'}</code> - episode</div>
                <div className="syntax-item"><code>{selectedSyntax === 'standard' ? '{t}' : '{episode_title}'}</code> - title</div>
                <div className="syntax-item"><code>{selectedSyntax === 'standard' ? '{y}' : '{year}'}</code> - year</div>
              </div>
            </div>

            <div className="format-examples-section">
              <h4>Examples</h4>
              <div className="examples-list">
                <div className="example-item">
                  <div className="example-format">{selectedSyntax === 'standard' ? '{n} - {s00e00} - {t}' : '{title} - S{season:02d}E{episode:02d} - {episode_title}'}</div>
                  <div className="example-result">{preview || 'Preview will appear here'}</div>
                </div>
                <div className="example-item">
                  <div className="example-format">{selectedSyntax === 'standard' ? '{n} - {sxe} - {t}' : '{title} - {season}x{episode:02d} - {episode_title}'}</div>
                  <div className="example-result">{fileInfo?.parsed_info?.title ? `${fileInfo.parsed_info.title} - ${fileInfo.parsed_info.season || 1}x${String(fileInfo.parsed_info.episode || 1).padStart(2, '0')} - ${fileInfo.parsed_info.episode_title || 'Episode Title'}` : 'Example: Series Name - 1x01 - Episode Title'}</div>
                </div>
                <div className="example-item">
                  <div className="example-format">{selectedSyntax === 'standard' ? '{n} (({airdate})) {t}' : '{title} [{airdate}] {episode_title}'}</div>
                  <div className="example-result">{fileInfo?.parsed_info?.title ? `${fileInfo.parsed_info.title} [${fileInfo.parsed_info.airdate || '2002-12-20'}] ${fileInfo.parsed_info.episode_title || 'Episode Title'}` : 'Example: Series Name [2002-12-20] Episode Title'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="format-builder-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!formatString}>
            Use Format
          </button>
        </div>
      </div>
    </div>
  );
}

export default FormatBuilder;
