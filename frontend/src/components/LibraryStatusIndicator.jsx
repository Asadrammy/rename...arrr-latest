import React from 'react';
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import './LibraryStatusIndicator.css';

function LibraryStatusIndicator({ status, size = 'normal' }) {
  const getStatusIcon = () => {
    const iconSize = size === 'small' ? 14 : size === 'large' ? 20 : 16;
    if (status === 'complete') {
      return <CheckCircle size={iconSize} />;
    } else if (status === 'partial') {
      return <AlertTriangle size={iconSize} />;
    } else {
      return <XCircle size={iconSize} />;
    }
  };

  const getStatusClass = () => {
    return `status-indicator status-${status} status-${size}`;
  };

  return (
    <span className={getStatusClass()} title={status}>
      {getStatusIcon()}
    </span>
  );
}

export default LibraryStatusIndicator;

