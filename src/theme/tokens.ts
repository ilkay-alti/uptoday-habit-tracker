export type ThemeId =
  | 'obsidian_telemetry'
  | 'phosphor_amber'
  | 'nordic_ice'
  | 'monochrome_terminal';

export type CellShape = 'squircle' | 'dot' | 'capsule';

export type ShareCardThemeId = 'obsidian' | 'carbon' | 'chalk';

export interface ThemePalette {
  id: ThemeId;
  canvas: string;
  surface: string;
  recessed: string;
  active: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  emptyCell: string;
  accent: string;
  cyan: string;
  coral: string;
  amber: string;
  coin: string;
  onAccent: string;
  tintMint: string;
  tintCyan: string;
  tintCoral: string;
  tintAmber: string;
}

export interface MatrixInkColor {
  id: string;
  name: string;
  hex: string;
}

// 21 unique calm, muted-rich iOS/Tailwind 400-500 tones (3x7 grid, zero neon eye-strain)
export const MATRIX_INK_COLORS: readonly MatrixInkColor[] = [
  { id: 'emerald', name: 'Emerald', hex: '#10B981' },
  { id: 'sky', name: 'Sky', hex: '#38BDF8' },
  { id: 'indigo', name: 'Indigo', hex: '#818CF8' },
  { id: 'violet', name: 'Violet', hex: '#A78BFA' },
  { id: 'rose', name: 'Rose', hex: '#F43F5E' },
  { id: 'amber', name: 'Amber', hex: '#F59E0B' },
  { id: 'orange', name: 'Orange', hex: '#FB923C' },
  { id: 'teal', name: 'Teal', hex: '#14B8A6' },
  { id: 'sage', name: 'Sage', hex: '#65A30D' },
  { id: 'slate', name: 'Slate', hex: '#94A3B8' },
  { id: 'blue', name: 'Blue', hex: '#3B82F6' },
  { id: 'cyan', name: 'Cyan', hex: '#06B6D4' },
  { id: 'purple', name: 'Purple', hex: '#9333EA' },
  { id: 'pink', name: 'Pink', hex: '#EC4899' },
  { id: 'red', name: 'Red', hex: '#EF4444' },
  { id: 'yellow', name: 'Yellow', hex: '#EAB308' },
  { id: 'lime', name: 'Lime', hex: '#84CC16' },
  { id: 'mint', name: 'Mint', hex: '#34D399' },
  { id: 'periwinkle', name: 'Periwinkle', hex: '#6366F1' },
  { id: 'coral', name: 'Coral', hex: '#FB7185' },
  { id: 'sand', name: 'Sand', hex: '#D97706' },
] as const;

export const SIGNALS = {
  mint: '#10B981',
  cyan: '#38BDF8',
  coral: '#F43F5E',
  amber: '#F59E0B',
  coin: '#F59E0B',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
} as const;

export const radii = {
  cell: 2.5,
  well: 10,
  card: 16,
  pill: 999,
} as const;

export const fontFamilies = {
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
  monoRegular: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  monoSemiBold: 'JetBrainsMono_600SemiBold',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

export const typography = {
  display: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.45,
  },
  title: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.25,
  },
  heading: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  bodySmall: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  label: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.4,
  },
  monoBig: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.35,
    fontVariant: ['tabular-nums' as const],
  },
  monoMedium: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    lineHeight: 18,
    fontVariant: ['tabular-nums' as const],
  },
  monoSmall: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11.5,
    lineHeight: 15,
    fontVariant: ['tabular-nums' as const],
  },
} as const;

export function hexToRgba(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const clean = hex.replace('#', '');
  if (clean.length !== 6) {
    return `rgba(16, 185, 129, ${clamped})`;
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(16, 185, 129, ${clamped})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}
