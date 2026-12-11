// User preferences, kept in this browser's localStorage. Every option here changes something real:
// theme, density and text size restyle the whole app; the background options control the animated
// home and sign-in backdrop.
import { applyTheme, resolveTheme } from './theme.js';

const KEY = 'workflow-hub.settings.v1';
const EVENT = 'workflow-hub:settings';

export const DEFAULTS = {
  theme: 'light', // light | dark | system (signed-in pages)
  themePublic: 'light', // light | dark (landing and sign-in, before login)
  density: 'comfortable', // comfortable | compact
  textSize: 'default', // small | default | large
  background: 'on', // on | off  (animated backdrop on the home and sign-in pages)
  backgroundStyle: 'video', // neural | aurora | video
  reduceMotion: false,
  startPage: 'dashboard', // dashboard | history | account  (where signing in lands)
  accent: 'crimson', // crimson | navy | teal | indigo | forest | graphite | sapphire | emerald | plum | bronze | steel | wine
  topbar: 'auto', // auto (hides until the pointer is near the top) | fixed
};

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function applySettings(s = loadSettings()) {
  const root = document.documentElement;
  // The landing/sign-in pages and the signed-in app each keep their own light/dark mode.
  applyTheme(resolveTheme(root.dataset.scope === 'app' ? s.theme : s.themePublic));
  root.dataset.density = s.density;
  root.dataset.text = s.textSize;
  root.dataset.motion = s.reduceMotion ? 'reduced' : 'full';
  root.dataset.topbar = s.topbar;
  root.dataset.accent = s.accent;
}

export function saveSettings(patch) {
  const next = { ...loadSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  applySettings(next);
  window.dispatchEvent(new Event(EVENT));
  return next;
}

export function resetSettings() {
  localStorage.removeItem(KEY);
  applySettings(DEFAULTS);
  window.dispatchEvent(new Event(EVENT));
  return { ...DEFAULTS };
}

export function subscribeSettings(fn) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
