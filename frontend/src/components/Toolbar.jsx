import React from 'react';
import { 
  FolderOpen, 
  FileText, 
  ArrowRight, 
  BookOpen, 
  Settings, 
  Film, 
  Search, 
  Check, 
  Play, 
  Eye, 
  HelpCircle 
} from 'lucide-react';
import './Toolbar.css';

function Toolbar({ 
  onOpenFolder, 
  onLoadRecent, 
  onBatchOperations,
  onSettings,
  onPreview,
  onIMDbSearch,
  onChecklist,
  onPlay,
  onAutoTag,
  onWatchFolder,
  onHelp
}) {
  return (
    <div className="metax-toolbar">
      <div className="toolbar-icons">
        <button 
          className="toolbar-btn toolbar-btn-primary" 
          onClick={onOpenFolder}
          title="Open Folder"
        >
          <FolderOpen className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn toolbar-btn-primary" 
          onClick={onLoadRecent}
          title="Load Recent Files"
        >
          <FileText className="toolbar-icon" size={18} />
          <ArrowRight className="toolbar-icon" size={14} style={{ marginLeft: '2px' }} />
        </button>
        
        <button 
          className="toolbar-btn" 
          onClick={onBatchOperations}
          title="Batch Operations"
        >
          <BookOpen className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn" 
          onClick={onSettings}
          title="Settings"
        >
          <Settings className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn" 
          onClick={onPreview}
          title="Preview"
        >
          <Film className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn" 
          onClick={onIMDbSearch}
          title="IMDb Search"
        >
          <Search className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn" 
          onClick={onChecklist}
          title="Checklist"
        >
          <Check className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn" 
          onClick={onPlay}
          title="Play"
        >
          <Play className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn toolbar-btn-primary toolbar-btn-auto-tag" 
          onClick={onAutoTag}
          title="Auto Tag"
        >
          <span className="toolbar-icon-text">AUTO TAG</span>
        </button>
        
        <button 
          className="toolbar-btn toolbar-btn-primary" 
          onClick={onWatchFolder}
          title="Watch Folder"
        >
          <Eye className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn toolbar-btn-secondary" 
          onClick={onSettings}
          title="Advanced Settings"
        >
          <Settings className="toolbar-icon" size={18} />
        </button>
        
        <button 
          className="toolbar-btn toolbar-btn-help" 
          onClick={onHelp}
          title="Help"
        >
          <HelpCircle className="toolbar-icon" size={18} />
        </button>
      </div>
      <div className="toolbar-highlight"></div>
    </div>
  );
}

export default Toolbar;

