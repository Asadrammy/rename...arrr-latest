import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, BarChart3, RefreshCw } from 'lucide-react';
import './LicenseDisplay.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function LicenseDisplay({ compact = false }) {
  const [usageInfo, setUsageInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadUsageInfo();
    // Refresh every 30 seconds
    const interval = setInterval(loadUsageInfo, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadUsageInfo = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/license/usage`);
      if (response.ok) {
        const data = await response.json();
        setUsageInfo(data);
        setError(null);
      } else {
        setError('Failed to load license information');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`license-display ${compact ? 'compact' : ''}`}>
        <div className="license-loading">Loading license information...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`license-display ${compact ? 'compact' : ''}`}>
        <div className="license-error">
          <AlertTriangle size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
          {error}
        </div>
      </div>
    );
  }

  if (!usageInfo) {
    return null;
  }

  const { licensed, renames, tasks, message } = usageInfo;

  if (licensed) {
    return (
      <div className={`license-display ${compact ? 'compact' : ''} licensed`}>
        <div className="license-status">
          <CheckCircle className="license-icon" size={16} />
          <span className="license-text">Licensed - Unlimited</span>
        </div>
      </div>
    );
  }

  // Defensive checks for renames and tasks
  if (!renames || !tasks) {
    return null;
  }

  if (compact) {
    return (
      <div className="license-display compact">
        <div className="license-status">
          <BarChart3 className="license-icon" size={16} />
          <span className="license-text">
            {renames.count || 0}/{renames.limit || 50} renames, {tasks.count || 0}/{tasks.limit || 10} tasks
          </span>
        </div>
      </div>
    );
  }

  const getProgressColor = (used, limit) => {
    if (!limit || limit === 0) return '#28a745'; // Green if no limit
    const percentage = (used / limit) * 100;
    if (percentage >= 90) return '#dc3545'; // Red
    if (percentage >= 70) return '#ffc107'; // Yellow
    return '#28a745'; // Green
  };

  const renamesPercentage = renames.limit > 0 ? (renames.count / renames.limit) * 100 : 0;
  const tasksPercentage = tasks.limit > 0 ? (tasks.count / tasks.limit) * 100 : 0;

  return (
    <div className="license-display">
      <div className="license-header">
        <h3>License Usage</h3>
        <button className="refresh-btn" onClick={loadUsageInfo} title="Refresh">
          <RefreshCw size={18} />
        </button>
      </div>
      
      <div className="license-content">
        <div className="license-item">
          <div className="license-item-header">
            <span className="license-item-label">Renames</span>
            <span className="license-item-count">
              {renames.count} / {renames.limit}
            </span>
          </div>
          <div className="license-progress-bar">
            <div
              className="license-progress-fill"
              style={{
                width: `${Math.min(renamesPercentage, 100)}%`,
                backgroundColor: getProgressColor(renames.count, renames.limit)
              }}
            />
          </div>
          <div className="license-item-footer">
            <span className="license-item-remaining">
              {renames.remaining} remaining this month
            </span>
          </div>
        </div>

        <div className="license-item">
          <div className="license-item-header">
            <span className="license-item-label">Tasks</span>
            <span className="license-item-count">
              {tasks.count} / {tasks.limit}
            </span>
          </div>
          <div className="license-progress-bar">
            <div
              className="license-progress-fill"
              style={{
                width: `${Math.min(tasksPercentage, 100)}%`,
                backgroundColor: getProgressColor(tasks.count, tasks.limit)
              }}
            />
          </div>
          <div className="license-item-footer">
            <span className="license-item-remaining">
              {tasks.remaining} remaining this month
            </span>
          </div>
        </div>

        <div className="license-info">
          <p className="license-message">{message}</p>
          <p className="license-note">
            Tasks include: library scan, batch metadata fetch, batch NFO generation, batch image download
          </p>
        </div>
      </div>
    </div>
  );
}

export default LicenseDisplay;

