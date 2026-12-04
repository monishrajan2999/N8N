// Light / dark theme. Light until the user picks dark; the choice is kept in localStorage.
const KEY = 'workflow-hub.theme';

export function currentTheme() {
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return 'light';
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme) {
  localStorage.setItem(KEY, theme);
  applyTheme(theme);
}
