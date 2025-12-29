import React from 'react';
import './LoadingSpinner.css';

function LoadingSpinner({ size = 'medium', text = null }) {
  const sizeClass = `spinner-${size}`;
  
  return (
    <div className="loading-spinner">
      <div className={`spinner ${sizeClass}`}></div>
      {text && <p className="loading-text">{text}</p>}
    </div>
  );
}

export default LoadingSpinner;

