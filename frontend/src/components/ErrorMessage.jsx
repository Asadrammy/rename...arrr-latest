import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import './ErrorMessage.css';

function ErrorMessage({ error, onDismiss }) {
  if (!error) return null;

  return (
    <div className="error-message">
      <div className="error-icon">
        <AlertTriangle size={20} />
      </div>
      <div className="error-content">
        <div className="error-title">Error</div>
        <div className="error-text">{error}</div>
      </div>
      {onDismiss && (
        <button className="error-dismiss" onClick={onDismiss}>
          <X size={18} />
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;

