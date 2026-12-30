import { DEFAULT_SETTINGS } from './inventory.js';

export const THEME_PRESETS = [
  { name: 'Teal', color: '#0f766e' },
  { name: 'Blue', color: '#2563eb' },
  { name: 'Indigo', color: '#4f46e5' },
  { name: 'Violet', color: '#7c3aed' },
  { name: 'Rose', color: '#e11d48' },
  { name: 'Orange', color: '#ea580c' },
  { name: 'Emerald', color: '#059669' },
  { name: 'Slate', color: '#475569' },
];

const STORAGE_KEY = 'pharmastock-theme';
const HEX = /^#[0-9a-fA-F]{6}$/;

export function normalizeTheme({ theme_mode, theme_color } = {}) {
  return {
    theme_mode: theme_mode === 'dark' ? 'dark' : 'light',
    theme_color: HEX.test(theme_color || '') ? theme_color.toLowerCase() : DEFAULT_SETTINGS.theme_color,
  };
}

function contrastText(color) {
  const luminance = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  return luminance > 0.179 ? '#111827' : '#ffffff';
}

/** Applies the theme to the page and remembers it so the sign-in screen uses the same look. */
export function applyTheme(theme) {
  const t = normalizeTheme(theme);
  const root = document.documentElement;
  root.dataset.theme = t.theme_mode;
  root.style.setProperty('--primary', t.theme_color);
  root.style.setProperty('--primary-contrast', contrastText(t.theme_color));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
  } catch {
    // Storage can be unavailable in private browsing; the theme still applies for this visit.
  }
  return t;
}

export function savedTheme() {
  try {
    return normalizeTheme(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));
  } catch {
    return normalizeTheme();
  }
}
