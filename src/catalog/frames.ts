import { cardFrames, type CardFrameId, type CardFrameToken } from '@/theme/tokens';

export interface FrameCatalogEntry extends CardFrameToken {
  id: CardFrameId;
  nameKey: string;
}

export const FRAME_CATALOG: readonly FrameCatalogEntry[] = [
  { ...cardFrames.default, nameKey: 'catalog.frames.default' },
  { ...cardFrames.neon_pulse, nameKey: 'catalog.frames.neon_pulse' },
  { ...cardFrames.solar_flare, nameKey: 'catalog.frames.solar_flare' },
  { ...cardFrames.obsidian_gold, nameKey: 'catalog.frames.obsidian_gold' },
  { ...cardFrames.astral_prism, nameKey: 'catalog.frames.astral_prism' },
] as const;
