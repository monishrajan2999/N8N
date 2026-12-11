// Light / dark theme. "system" follows the OS. The choice lives in the settings (see settings.js);
// the old single-key value is still read so an existing choice is not lost.
const LEGACY_KEY = 'workflow-hub.theme';
const SETTINGS_KEY = 'workflow-hub.settings.v1';

const systemTheme = () => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export function resolveTheme(pref) {
  return pref === 'light' || pref === 'dark' ? pref : systemTheme();
}

function preference() {
  try {
    const t = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').theme;
    if (t === 'light' || t === 'dark' || t === 'system') return t;
  } catch {
    /* fall through */
  }
  const legacy = localStorage.getItem(LEGACY_KEY);
  return legacy === 'light' || legacy === 'dark' ? legacy : 'system';
}

export function currentTheme() {
  return resolveTheme(preference());
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

/** Quick toggle from the top bar: stores an explicit light/dark choice in the settings. */
export function saveTheme(theme) {
  let s = {};
  try {
    s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {};
  } catch {
    /* start fresh */
  }
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...s, theme }));
  applyTheme(theme);
  window.dispatchEvent(new Event('workflow-hub:settings'));
}
