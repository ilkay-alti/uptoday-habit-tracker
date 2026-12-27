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

// 14 unique ink swatches matching screen 02 HTML verbatim (zero duplicate blues)
export const MATRIX_INK_COLORS: readonly MatrixInkColor[] = [
  { id: 'mint', name: 'Electric Mint', hex: '#2EE59D' },
  { id: 'cyan', name: 'Signal Cyan', hex: '#22D3EE' },
  { id: 'cobalt', name: 'Cobalt', hex: '#4D8DFF' },
  { id: 'sage', name: 'Muted Sage', hex: '#7FB08A' },
  { id: 'amber', name: 'Volt Amber', hex: '#FFB020' },
  { id: 'coral', name: 'Laser Coral', hex: '#FF5468' },
  { id: 'violet', name: 'Violet', hex: '#A855F7' },
  { id: 'rust', name: 'Crimson Rust', hex: '#C2410C' },
  { id: 'teal', name: 'Teal', hex: '#14B8A6' },
  { id: 'lime', name: 'Lime', hex: '#84CC16' },
  { id: 'orange', name: 'Orange', hex: '#F97316' },
  { id: 'rose', name: 'Rose', hex: '#EC4899' },
  { id: 'steel', name: 'Steel', hex: '#7E8494' },
  { id: 'chalk', name: 'Chalk', hex: '#EFEFE9' },
] as const;

export const SIGNALS = {
  mint: '#2EE59D',
  cyan: '#22D3EE',
  coral: '#FF5468',
  amber: '#FFB020',
  coin: '#F5C451',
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
  cell: 3,
  well: 6,
  card: 10,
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
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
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
    fontFamily: fontFamilies.monoMedium,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums' as const],
  },
  monoBig: {
    fontFamily: fontFamilies.monoBold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums' as const],
  },
  monoMedium: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 14,
    lineHeight: 18,
    fontVariant: ['tabular-nums' as const],
  },
  monoSmall: {
    fontFamily: fontFamilies.monoMedium,
    fontSize: 11.5,
    lineHeight: 15,
    fontVariant: ['tabular-nums' as const],
  },
} as const;

export function hexToRgba(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const clean = hex.replace('#', '');
  if (clean.length !== 6) {
    return `rgba(46, 229, 157, ${clamped})`;
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(46, 229, 157, ${clamped})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}
