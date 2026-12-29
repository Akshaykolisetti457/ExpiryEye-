import type { AccentTheme, ThemeMode } from '../types';

const MODE_KEY = 'expiryeye_theme_mode';
const ACCENT_KEY = 'expiryeye_accent_theme';

export const ACCENT_PRESETS: Array<{
  id: AccentTheme;
  label: string;
  description: string;
  swatch: string;
}> = [
  {
    id: 'indigo',
    label: 'Royal Indigo',
    description: 'Deep blue & purple SaaS signature',
    swatch: 'linear-gradient(135deg, #1e3a8a, #4338ca, #7c3aed)',
  },
  {
    id: 'emerald',
    label: 'Fresh Emerald',
    description: 'Eco-forward sustainability green',
    swatch: 'linear-gradient(135deg, #065f46, #059669, #0d9488)',
  },
  {
    id: 'ocean',
    label: 'Midnight Ocean',
    description: 'Crisp sky blue & electric indigo',
    swatch: 'linear-gradient(135deg, #0c4a6e, #0284c7, #4f46e5)',
  },
];

export function loadSavedTheme(): { mode: ThemeMode; accent: AccentTheme } {
  if (typeof window === 'undefined') return { mode: 'light', accent: 'indigo' };
  const rawMode = localStorage.getItem(MODE_KEY);
  const rawAccent = localStorage.getItem(ACCENT_KEY);
  const mode: ThemeMode = rawMode === 'dark' ? 'dark' : 'light';
  const accent: AccentTheme =
    rawAccent === 'emerald' || rawAccent === 'ocean' ? rawAccent : 'indigo';
  return { mode, accent };
}

export function applyTheme(mode: ThemeMode, accent: AccentTheme) {
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-accent', accent);
  try {
    localStorage.setItem(MODE_KEY, mode);
    localStorage.setItem(ACCENT_KEY, accent);
  } catch {
    // ignore storage quota errors
  }
}
