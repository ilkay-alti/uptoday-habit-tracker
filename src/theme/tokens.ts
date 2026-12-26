export const colors = {
  // Obsidian / Charcoal Surfaces
  bg: '#0B0D10',
  surface: '#14171D',
  surfaceElevated: '#1A1F28',
  surfacePressed: '#1F2530',
  border: '#222730',
  borderStrong: '#2F3744',

  // Typography
  textPrimary: '#F3F6FA',
  textSecondary: '#9AA4B2',
  textMuted: '#636D7D',
  textInverse: '#0B0D10',

  // Semantic Accents
  accent: '#22C55E',
  accentMuted: 'rgba(34, 197, 94, 0.16)',
  xp: '#38BDF8',
  xpMuted: 'rgba(56, 189, 248, 0.16)',
  coin: '#F59E0B',
  coinMuted: 'rgba(245, 158, 11, 0.16)',
  streak: '#FB923C',
  streakMuted: 'rgba(251, 146, 60, 0.16)',
  critical: '#E879F9',
  criticalMuted: 'rgba(232, 121, 249, 0.18)',
  danger: '#EF4444',
  dangerMuted: 'rgba(239, 68, 68, 0.16)',
  proGold: '#FBBF24',

  // Heatmap Indicators
  heatmapEmpty: '#1B2029',
  heatmapTodayRing: '#FFFFFF',
  overlay: 'rgba(5, 7, 10, 0.78)',
} as const;

export type HeatmapLevels = readonly [string, string, string, string, string];

export interface HeatmapPaletteToken {
  id: string;
  tier: 'free' | 'shop';
  priceCoins: number;
  levels: HeatmapLevels;
  glow: string;
  accent: string;
}

export const heatmapPalettes = {
  // Free (2 Default)
  emerald_core: {
    id: 'emerald_core',
    tier: 'free',
    priceCoins: 0,
    levels: ['#1B2029', '#134E2E', '#168043', '#22C55E', '#4ADE80'],
    glow: 'rgba(74, 222, 128, 0.35)',
    accent: '#22C55E',
  },
  electric_indigo: {
    id: 'electric_indigo',
    tier: 'free',
    priceCoins: 0,
    levels: ['#1B2029', '#1E2A5E', '#3144A8', '#4F6EF7', '#819DFF'],
    glow: 'rgba(129, 157, 255, 0.35)',
    accent: '#4F6EF7',
  },
  // Coin Shop / Pro (5 Premium)
  matrix_emerald: {
    id: 'matrix_emerald',
    tier: 'shop',
    priceCoins: 150,
    levels: ['#1B2029', '#0A3D24', '#0F7A43', '#00D26A', '#6BFFB0'],
    glow: 'rgba(0, 210, 106, 0.42)',
    accent: '#00D26A',
  },
  amber_gold: {
    id: 'amber_gold',
    tier: 'shop',
    priceCoins: 200,
    levels: ['#1B2029', '#52320B', '#9A5B13', '#F59E0B', '#FCD34D'],
    glow: 'rgba(252, 211, 77, 0.38)',
    accent: '#F59E0B',
  },
  sakura_pink: {
    id: 'sakura_pink',
    tier: 'shop',
    priceCoins: 200,
    levels: ['#1B2029', '#5A1B3C', '#9D2B67', '#EC4899', '#F9A8D4'],
    glow: 'rgba(249, 168, 212, 0.38)',
    accent: '#EC4899',
  },
  cyberpunk_neon: {
    id: 'cyberpunk_neon',
    tier: 'shop',
    priceCoins: 300,
    levels: ['#1B2029', '#3B1259', '#7E22CE', '#D946EF', '#22D3EE'],
    glow: 'rgba(34, 211, 238, 0.45)',
    accent: '#D946EF',
  },
  monochrome_ice: {
    id: 'monochrome_ice',
    tier: 'shop',
    priceCoins: 350,
    levels: ['#1B2029', '#2E3A4D', '#526782', '#94B2D6', '#E2F1FF'],
    glow: 'rgba(226, 241, 255, 0.35)',
    accent: '#94B2D6',
  },
} as const satisfies Record<string, HeatmapPaletteToken>;

export type HeatmapPaletteId = keyof typeof heatmapPalettes;

export interface CardFrameToken {
  id: string;
  tier: 'free' | 'shop';
  borderColor: string;
  glowColor: string;
  priceCoins: number;
}

export const cardFrames = {
  default: {
    id: 'default',
    tier: 'free',
    borderColor: '#222730',
    glowColor: 'transparent',
    priceCoins: 0,
  },
  neon_pulse: {
    id: 'neon_pulse',
    tier: 'shop',
    borderColor: '#22D3EE',
    glowColor: 'rgba(34, 211, 238, 0.22)',
    priceCoins: 250,
  },
  solar_flare: {
    id: 'solar_flare',
    tier: 'shop',
    borderColor: '#FB923C',
    glowColor: 'rgba(251, 146, 60, 0.24)',
    priceCoins: 300,
  },
  obsidian_gold: {
    id: 'obsidian_gold',
    tier: 'shop',
    borderColor: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.26)',
    priceCoins: 400,
  },
  astral_prism: {
    id: 'astral_prism',
    tier: 'shop',
    borderColor: '#C084FC',
    glowColor: 'rgba(192, 132, 252, 0.28)',
    priceCoins: 500,
  },
} as const satisfies Record<string, CardFrameToken>;

export type CardFrameId = keyof typeof cardFrames;

export const rankAccentColors = {
  Apprentice: '#9AA4B2',
  Practitioner: '#38BDF8',
  Artisan: '#22C55E',
  Master: '#F59E0B',
  Legend: '#E879F9',
} as const;

export type HabitRankName = keyof typeof rankAccentColors;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  xs: 4,
  cell: 3,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
  },
  h1: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  h2: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  micro: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '600' as const,
    letterSpacing: 0.4,
  },
  monoStat: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600' as const,
    fontVariant: ['tabular-nums' as const],
  },
} as const;

export const heatmapMetrics = {
  rows: 7,
  columns: 53,
  cellSize: 10,
  cellGap: 3,
  cornerRadius: 2.5,
} as const;
