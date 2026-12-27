import type { ShareCardThemeId, ThemeId, ThemePalette } from './tokens';

export const APP_THEMES: Record<ThemeId, ThemePalette> = {
  obsidian_telemetry: {
    id: 'obsidian_telemetry',
    canvas: '#0E0F12',
    surface: '#16181D',
    recessed: '#101216',
    active: '#20232B',
    border: '#242730',
    borderSubtle: '#1A1C22',
    textPrimary: '#EFEFE9',
    textSecondary: '#7E8494',
    emptyCell: '#1E2129',
    accent: '#2EE59D',
    cyan: '#22D3EE',
    coral: '#FF5468',
    amber: '#FFB020',
    coin: '#F5C451',
    onAccent: '#071911',
    tintMint: '#071911',
    tintCyan: '#06181C',
    tintCoral: '#1F060A',
    tintAmber: '#1A1204',
  },
  phosphor_amber: {
    id: 'phosphor_amber',
    canvas: '#0F0D0A',
    surface: '#181510',
    recessed: '#110E0A',
    active: '#231E16',
    border: '#2C251B',
    borderSubtle: '#1D1812',
    textPrimary: '#F5EFE6',
    textSecondary: '#948671',
    emptyCell: '#241F17',
    accent: '#FFB020',
    cyan: '#F5C451',
    coral: '#FF5E57',
    amber: '#FFB020',
    coin: '#F5C451',
    onAccent: '#1A1204',
    tintMint: '#1D1608',
    tintCyan: '#1E180A',
    tintCoral: '#240D0B',
    tintAmber: '#241806',
  },
  nordic_ice: {
    id: 'nordic_ice',
    canvas: '#0B0F14',
    surface: '#131922',
    recessed: '#0D1219',
    active: '#1C2532',
    border: '#222E3E',
    borderSubtle: '#17202B',
    textPrimary: '#ECF2F8',
    textSecondary: '#7B8CA1',
    emptyCell: '#1B2430',
    accent: '#22D3EE',
    cyan: '#4D8DFF',
    coral: '#FF5C77',
    amber: '#FFB020',
    coin: '#F5C451',
    onAccent: '#06181C',
    tintMint: '#071C22',
    tintCyan: '#0B1A2E',
    tintCoral: '#210A10',
    tintAmber: '#1D1506',
  },
  monochrome_terminal: {
    id: 'monochrome_terminal',
    canvas: '#0D0E10',
    surface: '#15171A',
    recessed: '#0F1113',
    active: '#1F2227',
    border: '#262930',
    borderSubtle: '#1B1D22',
    textPrimary: '#EFEFE9',
    textSecondary: '#7E8494',
    emptyCell: '#1E2025',
    accent: '#EFEFE9',
    cyan: '#C8CBD2',
    coral: '#FF5468',
    amber: '#FFB020',
    coin: '#F5C451',
    onAccent: '#0D0E10',
    tintMint: '#1C1E22',
    tintCyan: '#1B1D21',
    tintCoral: '#1F080C',
    tintAmber: '#1B1306',
  },
};

export interface ShareCardPalette {
  id: ShareCardThemeId;
  bg: string;
  cardBg: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  emptyCell: string;
}

export const SHARE_CARD_THEMES: Record<ShareCardThemeId, ShareCardPalette> = {
  obsidian: {
    id: 'obsidian',
    bg: '#0E0F12',
    cardBg: '#16181D',
    border: '#242730',
    textPrimary: '#EFEFE9',
    textSecondary: '#7E8494',
    accent: '#2EE59D',
    emptyCell: '#1E2129',
  },
  carbon: {
    id: 'carbon',
    bg: '#121316',
    cardBg: '#1A1C22',
    border: '#2E323D',
    textPrimary: '#EFEFE9',
    textSecondary: '#8B909E',
    accent: '#22D3EE',
    emptyCell: '#252830',
  },
  chalk: {
    id: 'chalk',
    bg: '#E5E5DE',
    cardBg: '#EFEFE9',
    border: '#CECEC6',
    textPrimary: '#121316',
    textSecondary: '#5E626E',
    accent: '#0E9F6E',
    emptyCell: '#DCDCD4',
  },
};

export function getThemePalette(themeId: ThemeId): ThemePalette {
  return APP_THEMES[themeId] ?? APP_THEMES.obsidian_telemetry;
}
