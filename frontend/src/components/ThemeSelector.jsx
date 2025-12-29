import React, { useState, useEffect } from 'react';
import { Moon, Sun, Sparkles, X, Check } from 'lucide-react';
import { themes, getTheme, setTheme, applyTheme } from '../utils/theme';
import './ThemeSelector.css';

function ThemeSelector({ onThemeChange }) {
  const [currentTheme, setCurrentTheme] = useState('light');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const theme = getTheme();
    setCurrentTheme(localStorage.getItem('theme') || 'light');
  }, []);

  const handleThemeChange = (themeName) => {
    if (setTheme(themeName)) {
      setCurrentTheme(themeName);
      setIsOpen(false);
      if (onThemeChange) {
        onThemeChange(themeName);
      }
    }
  };

  return (
    <div className="theme-selector">
      <button
        className="theme-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Change Theme"
      >
        {currentTheme === 'dark' ? (
          <Moon size={18} />
        ) : currentTheme === 'purple' ? (
          <Sparkles size={18} />
        ) : (
          <Sun size={18} />
        )}
      </button>
      
      {isOpen && (
        <>
          <div className="theme-overlay" onClick={() => setIsOpen(false)} />
          <div className="theme-menu">
            <div className="theme-menu-header">
              <h3>Select Theme</h3>
              <button className="close-btn" onClick={() => setIsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="theme-options">
              {Object.entries(themes).map(([key, theme]) => {
                const previewTiles = theme.preview?.tiles || [
                  { color: theme.colors.primary },
                  { color: theme.colors.surface }
                ];
                const previewBackground = theme.preview?.background ?? `linear-gradient(180deg, ${theme.colors.background} 0%, ${theme.colors.surface} 100%)`;
                const previewBadge = theme.preview?.badge;

                return (
                  <button
                    key={key}
                    className={`theme-option ${currentTheme === key ? 'active' : ''}`}
                    onClick={() => handleThemeChange(key)}
                  >
                    <div className="theme-preview" style={{ backgroundImage: previewBackground }}>
                      {previewTiles.map((tile, index) => (
                        <span
                          key={index}
                          className="theme-preview-band"
                          style={{ backgroundColor: tile.color }}
                        />
                      ))}
                      {previewBadge && (
                        <span className="theme-preview-badge">{previewBadge}</span>
                      )}
                    </div>
                    <span className="theme-name">{theme.name}</span>
                    {currentTheme === key && (
                      <span className="checkmark">
                        <Check size={16} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ThemeSelector;

