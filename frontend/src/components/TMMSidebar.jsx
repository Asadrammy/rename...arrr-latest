import React from 'react';
import { Film, Tv } from 'lucide-react';
import './TMMSidebar.css';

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

function TMMSidebar({ activeSection, onSectionChange }) {
  const sections = [
    { id: 'movies', label: 'Movies', icon: Film, showLabel: true },
    { id: 'film-collection', label: 'Film Collection', icon: FilmCollectionIcon, showLabel: false },
    { id: 'tv', label: 'TV', icon: Tv, showLabel: true },
  ];

  return (
    <div className="tmm-sidebar">
      {sections.map((section) => {
        if (section.isSpacer) {
          return <div key={section.id} className="tmm-sidebar-spacer" />;
        }
        
        const IconComponent = section.icon;
        const isActive = activeSection === section.id;
        return (
          <button
            key={section.id}
            className={`tmm-sidebar-item ${isActive ? 'active' : ''}`}
            onClick={() => onSectionChange?.(section.id)}
            title={section.label}
          >
            <IconComponent size={24} />
            {section.showLabel && (
              <span className="tmm-sidebar-label">{section.label.toUpperCase()}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default TMMSidebar;

