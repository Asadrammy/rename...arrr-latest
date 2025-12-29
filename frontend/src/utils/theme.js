// Theme management utilities

export const themes = {
  light: {
    name: 'Light',
    colors: {
      primary: '#667eea',
      secondary: '#764ba2',
      background: '#ffffff',
      surface: '#f5f5f5',
      text: '#333333',
      textSecondary: '#666666',
      border: '#e0e0e0',
      success: '#4caf50',
      warning: '#ff9800',
      error: '#f44336',
      info: '#2196f3',
    }
  },
  dark: {
    name: 'Dark',
    colors: {
      primary: '#8b9aff',
      secondary: '#a78bfa',
      background: '#0f0f0f',
      surface: '#1e1e1e',
      text: '#ffffff',
      textSecondary: '#d1d5db',
      border: '#3a3a3a',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#f87171',
      info: '#60a5fa',
    }
  },
  purple: {
    name: 'Purple',
    colors: {
      primary: '#9c27b0',
      secondary: '#673ab7',
      background: '#f3e5f5',
      surface: '#e1bee7',
      text: '#4a148c',
      textSecondary: '#6a1b9a',
      border: '#ce93d8',
      success: '#4caf50',
      warning: '#ff9800',
      error: '#f44336',
      info: '#2196f3',
    }
  },
  shizuku: {
    name: 'Shizuku Edition',
    colors: {
      primary: '#f59e0b',
      secondary: '#fbbf24',
      background: '#fff8f0',
      surface: '#fffdf6',
      text: '#1f1b30',
      textSecondary: '#475569',
      border: '#fde68a',
      success: '#2dd4bf',
      warning: '#f97316',
      error: '#dc2626',
      info: '#2563eb',
    },
    decoration: {
      background: 'linear-gradient(180deg, #fff8ec 0%, #fff2ff 60%, #ffeaea 100%)',
      stripes: 'repeating-linear-gradient(135deg, rgba(255, 209, 26, 0.45) 0 20px, transparent 0 40px)',
      paneBorder: '4px solid #fbbf24',
      paneGlow: '0 25px 70px rgba(251, 191, 36, 0.35)',
      panelPattern: 'linear-gradient(135deg, rgba(255, 255, 255, 0.25) 0 40px, transparent 0 80px)'
    },
    preview: {
      background: 'linear-gradient(135deg, rgba(255,235,205,0.9), rgba(255,215,132,0.3))',
      tiles: [
        { color: '#fcd34d' },
        { color: '#fff8f2' }
      ],
      badge: 'S'
    }
  },
  kurei: {
    name: 'Kurei Kei Edition',
    colors: {
      primary: '#38bdf8',
      secondary: '#60a5fa',
      background: '#e6f0ff',
      surface: '#f2f8ff',
      text: '#0f172a',
      textSecondary: '#475569',
      border: '#93c5fd',
      success: '#22d3ee',
      warning: '#fb7185',
      error: '#ef4444',
      info: '#93c5fd',
    },
    decoration: {
      background: 'linear-gradient(160deg, #0f172a 0%, #1d4ed8 55%, #7dd3fc 100%)',
      stripes: 'repeating-linear-gradient(140deg, rgba(15, 99, 235, 0.35) 0 22px, transparent 0 44px)',
      paneBorder: '4px solid rgba(56,189,248,0.9)',
      paneGlow: '0 25px 70px rgba(56,189,248,0.25)',
      panelPattern: 'radial-gradient(circle at 10% 20%, rgba(248, 250, 252, 0.6), transparent 45%)'
    },
    preview: {
      background: 'radial-gradient(circle at top right, rgba(152, 197, 255, 0.7), rgba(15, 23, 42, 0.9))',
      tiles: [
        { color: '#1e3a8a' },
        { color: '#93c5fd' }
      ],
      badge: 'K'
    }
  }
};

export const getTheme = () => {
  const saved = localStorage.getItem('theme') || 'light';
  return themes[saved] || themes.light;
};

export const setTheme = (themeName) => {
  if (themes[themeName]) {
    localStorage.setItem('theme', themeName);
    applyTheme(themes[themeName]);
    return true;
  }
  return false;
};

export const applyTheme = (theme) => {
  const root = document.documentElement;
  const decoration = theme.decoration || {};

  // Set CSS variables
  root.style.setProperty('--color-primary', theme.colors.primary);
  root.style.setProperty('--color-secondary', theme.colors.secondary);
  root.style.setProperty('--color-background', theme.colors.background);
  root.style.setProperty('--color-surface', theme.colors.surface);
  root.style.setProperty('--color-text', theme.colors.text);
  root.style.setProperty('--color-text-secondary', theme.colors.textSecondary);
  root.style.setProperty('--color-border', theme.colors.border);
  root.style.setProperty('--color-success', theme.colors.success);
  root.style.setProperty('--color-warning', theme.colors.warning);
  root.style.setProperty('--color-error', theme.colors.error);
  root.style.setProperty('--color-info', theme.colors.info);

  root.style.setProperty('--theme-background-graphic', decoration.background || theme.colors.background);
  root.style.setProperty('--theme-stripe-pattern', decoration.stripes || 'none');
  root.style.setProperty('--theme-pane-border', decoration.paneBorder || `2px solid ${theme.colors.border}`);
  root.style.setProperty('--theme-pane-glow', decoration.paneGlow || '0 20px 55px rgba(0, 0, 0, 0.08)');
  root.style.setProperty('--theme-panel-pattern', decoration.panelPattern || 'none');

  // Apply background
  document.body.style.backgroundColor = theme.colors.background;
  document.body.style.color = theme.colors.text;
  
  // Add data attribute for theme-based CSS selectors
  const themeName = Object.keys(themes).find(key => themes[key] === theme) || 'light';
  document.body.setAttribute('data-theme', themeName);
  
  // Remove other theme attributes
  Object.keys(themes).forEach(key => {
    if (key !== themeName) {
      document.body.removeAttribute(`data-theme-${key}`);
    }
  });
};

// Initialize theme on load
export const initTheme = () => {
  const theme = getTheme();
  applyTheme(theme);
  return theme;
};

