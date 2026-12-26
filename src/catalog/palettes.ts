import { heatmapPalettes, type HeatmapPaletteId, type HeatmapPaletteToken } from '@/theme/tokens';

export interface PaletteCatalogEntry extends HeatmapPaletteToken {
  id: HeatmapPaletteId;
  nameKey: string;
}

export const PALETTE_CATALOG: readonly PaletteCatalogEntry[] = [
  { ...heatmapPalettes.emerald_core, nameKey: 'catalog.palettes.emerald_core' },
  { ...heatmapPalettes.electric_indigo, nameKey: 'catalog.palettes.electric_indigo' },
  { ...heatmapPalettes.matrix_emerald, nameKey: 'catalog.palettes.matrix_emerald' },
  { ...heatmapPalettes.amber_gold, nameKey: 'catalog.palettes.amber_gold' },
  { ...heatmapPalettes.sakura_pink, nameKey: 'catalog.palettes.sakura_pink' },
  { ...heatmapPalettes.cyberpunk_neon, nameKey: 'catalog.palettes.cyberpunk_neon' },
  { ...heatmapPalettes.monochrome_ice, nameKey: 'catalog.palettes.monochrome_ice' },
] as const;

export const DEFAULT_FREE_PALETTE_IDS: readonly HeatmapPaletteId[] = [
  'emerald_core',
  'electric_indigo',
];
