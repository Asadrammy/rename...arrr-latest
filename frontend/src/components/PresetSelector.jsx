import React, { useState, useRef, useEffect } from 'react';
import { Tv, Cherry, Film, BookOpen, Headphones, ChevronDown } from 'lucide-react';
import './PresetSelector.css';

function PresetSelector({ selectedPreset, onPresetChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const presets = [
    { id: 'series', label: 'Series', icon: Tv },
    { id: 'animes', label: 'Animes', icon: Cherry },
    { id: 'movies', label: 'Movies', icon: Film },
    { id: 'ebook', label: 'eBook', icon: BookOpen },
    { id: 'audiobooks', label: 'Audiobooks', icon: Headphones },
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const selectedPresetData = presets.find(p => p.id === selectedPreset) || presets[0];

  return (
    <div className="preset-selector" ref={dropdownRef}>
      <label className="preset-label">Preset:</label>
      <div className="preset-dropdown">
        <button
          className="preset-dropdown-btn"
          onClick={() => setIsOpen(!isOpen)}
        >
          {(() => {
            const IconComponent = selectedPresetData.icon;
            return <IconComponent className="preset-icon" size={18} />;
          })()}
          <span className="preset-name">{selectedPresetData.label}</span>
          <ChevronDown className="preset-arrow" size={16} />
        </button>
        
        {isOpen && (
          <div className="preset-menu">
            {presets.map((preset) => {
              const IconComponent = preset.icon;
              return (
                <button
                  key={preset.id}
                  className={`preset-menu-item ${selectedPreset === preset.id ? 'active' : ''}`}
                  onClick={() => {
                    onPresetChange && onPresetChange(preset.id);
                    setIsOpen(false);
                  }}
                >
                  <IconComponent className="preset-icon" size={18} />
                  <span className="preset-name">{preset.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default PresetSelector;

