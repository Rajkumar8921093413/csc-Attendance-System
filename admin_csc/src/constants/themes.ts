export type ThemeMode = 'light' | 'dark';

export type ThemePalette =
  | 'imperial-gold'
  | 'sapphire-sky'
  | 'royal-emerald'
  | 'imperial-violet'
  | 'peacock-teal';

export interface RoyalThemePaletteMeta {
  id: ThemePalette;
  name: string;
  shortName: string;
  tagline: string;
  daySidebar: string;
  dayCanvas: string;
  dayAccent: string;
  nightSidebar: string;
  nightCanvas: string;
  nightAccent: string;
}

export const THEME_MODE_STORAGE_KEY = 'csc_theme_mode';
export const THEME_PALETTE_STORAGE_KEY = 'csc_theme_palette';

export const DEFAULT_THEME_MODE: ThemeMode = 'light';
export const DEFAULT_THEME_PALETTE: ThemePalette = 'imperial-gold';

export const ROYAL_THEME_PALETTES: RoyalThemePaletteMeta[] = [
  {
    id: 'imperial-gold',
    name: 'Royal Ivory & Imperial Gold',
    shortName: 'Imperial Gold',
    tagline: 'CSC Signature Navy & Sovereign Gold',
    daySidebar: '#0f1e3a',
    dayCanvas: '#fbf9f5',
    dayAccent: '#c5961a',
    nightSidebar: '#090e1c',
    nightCanvas: '#0c1222',
    nightAccent: '#f5c542',
  },
  {
    id: 'sapphire-sky',
    name: 'Sapphire Sky & Pearl',
    shortName: 'Sapphire Sky',
    tagline: 'Royal Azure Sidebar & Crisp Pearl Canvas',
    daySidebar: '#1e3a8a',
    dayCanvas: '#f4f8ff',
    dayAccent: '#2563eb',
    nightSidebar: '#081226',
    nightCanvas: '#0b1730',
    nightAccent: '#38bdf8',
  },
  {
    id: 'royal-emerald',
    name: 'Royal Emerald & Cream Silk',
    shortName: 'Royal Emerald',
    tagline: 'Forest Velvet Jewel Tone & Warm Ivory',
    daySidebar: '#064e3b',
    dayCanvas: '#f6faf7',
    dayAccent: '#059669',
    nightSidebar: '#051410',
    nightCanvas: '#071b16',
    nightAccent: '#10b981',
  },
  {
    id: 'imperial-violet',
    name: 'Imperial Violet & Rose Gold',
    shortName: 'Imperial Violet',
    tagline: 'Amethyst Crown & Silk Rose Highlights',
    daySidebar: '#4c1d95',
    dayCanvas: '#faf7fc',
    dayAccent: '#7c3aed',
    nightSidebar: '#0c0719',
    nightCanvas: '#120b24',
    nightAccent: '#a78bfa',
  },
  {
    id: 'peacock-teal',
    name: 'Royal Peacock Teal & Amber',
    shortName: 'Peacock Teal',
    tagline: 'Deep Peacock Cyan & Sunlit Amber',
    daySidebar: '#0f4c5c',
    dayCanvas: '#f8fafc',
    dayAccent: '#0e7490',
    nightSidebar: '#051217',
    nightCanvas: '#071a21',
    nightAccent: '#2dd4bf',
  },
];

const VALID_PALETTES = new Set<ThemePalette>(ROYAL_THEME_PALETTES.map(p => p.id));

export function getStoredThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_MODE_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // ignore storage access errors
  }
  return DEFAULT_THEME_MODE;
}

export function getStoredThemePalette(): ThemePalette {
  try {
    const raw = localStorage.getItem(THEME_PALETTE_STORAGE_KEY) as ThemePalette | null;
    if (raw && VALID_PALETTES.has(raw)) {
      return raw;
    }
  } catch {
    // ignore storage access errors
  }
  return DEFAULT_THEME_PALETTE;
}
