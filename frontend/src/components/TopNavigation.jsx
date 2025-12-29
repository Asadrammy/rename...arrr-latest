import React from 'react';
import { FolderOpen, Film, Subtitles, CheckCircle, Search, List } from 'lucide-react';
import './TopNavigation.css';

function TopNavigation({ activeView, onViewChange }) {
  // Navigation items matching FileBot reference - unique items only
  const navItems = [
    { id: 'rename', label: 'Rename', icon: FolderOpen },
    { id: 'episodes', label: 'Episodes', icon: Film },
    { id: 'subtitles', label: 'Subtitles', icon: Subtitles },
    { id: 'sfv', label: 'SFV', icon: CheckCircle },
    { id: 'filter', label: 'Filter', icon: Search },
    { id: 'list', label: 'List', icon: List },
  ];

  return (
    <div className="top-navigation">
      {navItems.map((item) => {
        const IconComponent = item.icon;
        return (
          <button
            key={item.id}
            className={`nav-icon-btn ${activeView === item.id ? 'active' : ''}`}
            onClick={() => onViewChange && onViewChange(item.id)}
            title={item.label}
          >
            <IconComponent className="nav-icon" size={18} />
            <span className="nav-label">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default TopNavigation;

