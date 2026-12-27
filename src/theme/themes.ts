import type { ShareCardThemeId, ThemeId, ThemePalette } from './tokens';

export const APP_THEMES: Record<ThemeId, ThemePalette> = {
  obsidian_telemetry: {
    id: 'obsidian_telemetry',
    canvas: '#000000',
    surface: '#141417',
    recessed: '#1C1C21',
    active: '#24242B',
    border: 'rgba(255, 255, 255, 0.06)',
    borderSubtle: 'rgba(255, 255, 255, 0.04)',
    textPrimary: '#F4F4F6',
    textSecondary: '#8E8E93',
    textMuted: '#5C5C66',
    emptyCell: '#1C1C21',
    accent: '#10B981',
    cyan: '#38BDF8',
    coral: '#F43F5E',
    amber: '#F59E0B',
    coin: '#F59E0B',
    onAccent: '#FFFFFF',
    tintMint: 'rgba(16, 185, 129, 0.12)',
    tintCyan: 'rgba(56, 189, 248, 0.12)',
    tintCoral: 'rgba(244, 63, 94, 0.12)',
    tintAmber: 'rgba(245, 158, 11, 0.12)',
  },
  phosphor_amber: {
    id: 'phosphor_amber',
    canvas: '#09090B',
    surface: '#161412',
    recessed: '#1F1C18',
    active: '#28241E',
    border: 'rgba(255, 255, 255, 0.06)',
    borderSubtle: 'rgba(255, 255, 255, 0.04)',
    textPrimary: '#F5F2ED',
    textSecondary: '#9A8F7E',
    textMuted: '#645C50',
    emptyCell: '#1F1C18',
    accent: '#F59E0B',
    cyan: '#D97706',
    coral: '#F43F5E',
    amber: '#F59E0B',
    coin: '#F59E0B',
    onAccent: '#09090B',
    tintMint: 'rgba(245, 158, 11, 0.12)',
    tintCyan: 'rgba(217, 119, 6, 0.12)',
    tintCoral: 'rgba(244, 63, 94, 0.12)',
    tintAmber: 'rgba(245, 158, 11, 0.14)',
  },
  nordic_ice: {
    id: 'nordic_ice',
    canvas: '#05080D',
    surface: '#11161E',
    recessed: '#19202B',
    active: '#222B39',
    border: 'rgba(255, 255, 255, 0.06)',
    borderSubtle: 'rgba(255, 255, 255, 0.04)',
    textPrimary: '#F1F5F9',
    textSecondary: '#8B9BB0',
    textMuted: '#58677A',
    emptyCell: '#19202B',
    accent: '#38BDF8',
    cyan: '#818CF8',
    coral: '#FB7185',
    amber: '#F59E0B',
    coin: '#F59E0B',
    onAccent: '#05080D',
    tintMint: 'rgba(56, 189, 248, 0.12)',
    tintCyan: 'rgba(129, 140, 248, 0.12)',
    tintCoral: 'rgba(251, 113, 133, 0.12)',
    tintAmber: 'rgba(245, 158, 11, 0.12)',
  },
  monochrome_terminal: {
    id: 'monochrome_terminal',
    canvas: '#09090B',
    surface: '#141417',
    recessed: '#1C1C21',
    active: '#27272D',
    border: 'rgba(255, 255, 255, 0.06)',
    borderSubtle: 'rgba(255, 255, 255, 0.04)',
    textPrimary: '#F4F4F6',
    textSecondary: '#8E8E93',
    textMuted: '#5C5C66',
    emptyCell: '#1C1C21',
    accent: '#F4F4F6',
    cyan: '#94A3B8',
    coral: '#F43F5E',
    amber: '#F59E0B',
    coin: '#F59E0B',
    onAccent: '#09090B',
    tintMint: 'rgba(244, 244, 246, 0.10)',
    tintCyan: 'rgba(148, 163, 184, 0.12)',
    tintCoral: 'rgba(244, 63, 94, 0.12)',
    tintAmber: 'rgba(245, 158, 11, 0.12)',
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
    bg: '#000000',
    cardBg: '#141417',
    border: 'rgba(255, 255, 255, 0.08)',
    textPrimary: '#F4F4F6',
    textSecondary: '#8E8E93',
    accent: '#10B981',
    emptyCell: 'rgba(16, 185, 129, 0.12)',
  },
  carbon: {
    id: 'carbon',
    bg: '#09090B',
    cardBg: '#18181B',
    border: 'rgba(255, 255, 255, 0.08)',
    textPrimary: '#F4F4F6',
    textSecondary: '#94A3B8',
    accent: '#38BDF8',
    emptyCell: 'rgba(56, 189, 248, 0.12)',
  },
  chalk: {
    id: 'chalk',
    bg: '#F2F2F7',
    cardBg: '#FFFFFF',
    border: 'rgba(0, 0, 0, 0.06)',
    textPrimary: '#1C1C1E',
    textSecondary: '#6E6E73',
    accent: '#10B981',
    emptyCell: 'rgba(16, 185, 129, 0.12)',
  },
};

export function getThemePalette(themeId: ThemeId): ThemePalette {
  return APP_THEMES[themeId] ?? APP_THEMES.obsidian_telemetry;
}
