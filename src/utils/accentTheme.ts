export type ThemeMode = 'dark' | 'light';

export interface AccentPreset {
  id: string;
  name: string;
  hex: string;
}

export const DEFAULT_DARK_ACCENT_HEX = '#0057FF';
export const DEFAULT_LIGHT_ACCENT_HEX = '#0057FF';
export const DEFAULT_ACCENT_HEX = DEFAULT_DARK_ACCENT_HEX;

const THEME_STORAGE_KEY = 'lumina_theme_mode_v2';
const ACCENT_STORAGE_KEYS: Record<ThemeMode, string> = {
  dark: 'lumina_accent_color_dark_v4',
  light: 'lumina_accent_color_light_v4',
};

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'electric-cobalt', name: 'Electric Cobalt', hex: '#0057FF' },
  { id: 'midnight-indigo', name: 'Midnight Indigo', hex: '#0B0D42' },
  { id: 'obsidian-ink', name: 'Obsidian Ink', hex: '#141821' },
  { id: 'periwinkle-sky', name: 'Periwinkle Sky', hex: '#5D8BF4' },
  { id: 'violet-spark', name: 'Violet Spark', hex: '#6E42F5' },
  { id: 'glacier-blue', name: 'Glacier Blue', hex: '#1B85FF' },
];

export function getDefaultAccentForTheme(mode: ThemeMode): string {
  return mode === 'light' ? DEFAULT_LIGHT_ACCENT_HEX : DEFAULT_DARK_ACCENT_HEX;
}

export function getDefaultAccentNameForTheme(_mode: ThemeMode): string {
  return 'Electric Cobalt';
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixColors(
  base: { r: number; g: number; b: number },
  target: { r: number; g: number; b: number },
  targetWeight: number
): string {
  const w = Math.max(0, Math.min(1, targetWeight));
  return rgbToHex(
    base.r * (1 - w) + target.r * w,
    base.g * (1 - w) + target.g * w,
    base.b * (1 - w) + target.b * w
  );
}

function relativeLuminance(rgb: { r: number; g: number; b: number }): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function deriveAccentTokens(
  rawHex: string,
  mode: ThemeMode = 'dark'
): {
  accent: string;
  accentHover: string;
  accentInk: string;
  accentFg: string;
  accentSoft: string;
  accentSoftStrong: string;
} {
  const accent = normalizeHex(rawHex) ?? getDefaultAccentForTheme(mode);
  const rgb = hexToRgb(accent);
  const dark = { r: 11, g: 16, b: 38 };
  const white = { r: 255, g: 255, b: 255 };
  const sky = { r: 148, g: 185, b: 255 };
  const lum = relativeLuminance(rgb);

  const accentHover =
    mode === 'dark'
      ? lum < 0.35
        ? mixColors(rgb, white, 0.16)
        : mixColors(rgb, dark, 0.2)
      : mixColors(rgb, dark, 0.2);

  const accentInk =
    mode === 'dark'
      ? accent === '#0057FF'
        ? '#6BA1FF'
        : lum < 0.28
          ? mixColors(rgb, sky, 0.65)
          : mixColors(rgb, white, 0.25)
      : lum > 0.35
        ? mixColors(rgb, dark, 0.52)
        : accent;

  const accentFg = lum > 0.42 ? '#0B1026' : '#FFFFFF';

  return {
    accent,
    accentHover,
    accentInk,
    accentFg,
    accentSoft:
      mode === 'dark'
        ? mixColors(rgb, dark, 0.8)
        : mixColors(rgb, white, 0.9),
    accentSoftStrong:
      mode === 'dark'
        ? mixColors(rgb, dark, 0.66)
        : mixColors(rgb, white, 0.8),
  };
}

export function getStoredThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeMode(mode: ThemeMode): ThemeMode {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = mode;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage quota / privacy mode issues
    }
  }
  return mode;
}

export function getStoredAccentHex(mode: ThemeMode = getStoredThemeMode()): string {
  const fallback = getDefaultAccentForTheme(mode);
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(ACCENT_STORAGE_KEYS[mode]);
    return normalizeHex(saved ?? '') ?? fallback;
  } catch {
    return fallback;
  }
}

export function applyAccentColor(
  rawHex: string,
  mode: ThemeMode = getStoredThemeMode()
): string {
  const tokens = deriveAccentTokens(rawHex, mode);
  if (typeof document !== 'undefined') {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--accent', tokens.accent);
    rootStyle.setProperty('--accent-hover', tokens.accentHover);
    rootStyle.setProperty('--accent-ink', tokens.accentInk);
    rootStyle.setProperty('--accent-fg', tokens.accentFg);
    rootStyle.setProperty('--accent-soft', tokens.accentSoft);
    rootStyle.setProperty('--accent-soft-strong', tokens.accentSoftStrong);
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEYS[mode], tokens.accent);
    } catch {
      // Ignore storage quota / privacy mode issues
    }
  }
  return tokens.accent;
}
