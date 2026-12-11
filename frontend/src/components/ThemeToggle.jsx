import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { loadSettings, saveSettings, subscribeSettings } from '../settings.js';

/** Light / dark switch for the pages shown before sign-in. */
export default function ThemeToggle({ className = '' }) {
  const [theme, setTheme] = useState(() => loadSettings().themePublic);
  useEffect(() => subscribeSettings(() => setTheme(loadSettings().themePublic)), []);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" className={`cg-theme ${className}`} onClick={() => saveSettings({ themePublic: next })} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
    </button>
  );
}
