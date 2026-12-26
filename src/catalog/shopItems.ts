import { FRAME_CATALOG } from './frames';
import { PALETTE_CATALOG } from './palettes';

export type SoundPackId =
  | 'default'
  | 'mechanical_keyboard'
  | 'crystal_chime'
  | 'retro_8bit'
  | 'lofi_rain';

export interface SoundPackEntry {
  id: SoundPackId;
  tier: 'free' | 'shop';
  priceCoins: number;
  nameKey: string;
}

export const SOUND_PACK_CATALOG: readonly SoundPackEntry[] = [
  { id: 'default', tier: 'free', priceCoins: 0, nameKey: 'catalog.sounds.default' },
  {
    id: 'mechanical_keyboard',
    tier: 'shop',
    priceCoins: 200,
    nameKey: 'catalog.sounds.mechanical_keyboard',
  },
  {
    id: 'crystal_chime',
    tier: 'shop',
    priceCoins: 200,
    nameKey: 'catalog.sounds.crystal_chime',
  },
  {
    id: 'retro_8bit',
    tier: 'shop',
    priceCoins: 200,
    nameKey: 'catalog.sounds.retro_8bit',
  },
  {
    id: 'lofi_rain',
    tier: 'shop',
    priceCoins: 200,
    nameKey: 'catalog.sounds.lofi_rain',
  },
] as const;

export type ShopItemCategory = 'palette' | 'frame' | 'sound' | 'utility';

export interface ShopItemEntry {
  id: string;
  category: ShopItemCategory;
  itemType: 'palette' | 'frame' | 'sound' | 'pass' | 'consumable';
  priceCoins: number;
  nameKey: string;
  descriptionKey: string;
  proIncluded: boolean;
  durationDays?: number;
}

const utilityShopItems: readonly ShopItemEntry[] = [
  {
    id: 'streak_freeze_shield',
    category: 'utility',
    itemType: 'consumable',
    priceCoins: 120,
    nameKey: 'catalog.utilities.streak_freeze_shield.name',
    descriptionKey: 'catalog.utilities.streak_freeze_shield.description',
    proIncluded: false,
  },
  {
    id: 'xp_potion_2x',
    category: 'utility',
    itemType: 'consumable',
    priceCoins: 80,
    nameKey: 'catalog.utilities.xp_potion_2x.name',
    descriptionKey: 'catalog.utilities.xp_potion_2x.description',
    proIncluded: false,
  },
  {
    id: 'extra_habit_slot_7d',
    category: 'utility',
    itemType: 'pass',
    priceCoins: 250,
    nameKey: 'catalog.utilities.extra_habit_slot_7d.name',
    descriptionKey: 'catalog.utilities.extra_habit_slot_7d.description',
    proIncluded: true,
    durationDays: 7,
  },
];

export const SHOP_ITEMS: readonly ShopItemEntry[] = [
  ...PALETTE_CATALOG.filter((p) => p.tier === 'shop').map<ShopItemEntry>((p) => ({
    id: p.id,
    category: 'palette',
    itemType: 'palette',
    priceCoins: p.priceCoins,
    nameKey: p.nameKey,
    descriptionKey: 'catalog.descriptions.palette',
    proIncluded: true,
  })),
  ...FRAME_CATALOG.filter((f) => f.tier === 'shop').map<ShopItemEntry>((f) => ({
    id: f.id,
    category: 'frame',
    itemType: 'frame',
    priceCoins: f.priceCoins,
    nameKey: f.nameKey,
    descriptionKey: 'catalog.descriptions.frame',
    proIncluded: true,
  })),
  ...SOUND_PACK_CATALOG.filter((s) => s.tier === 'shop').map<ShopItemEntry>((s) => ({
    id: s.id,
    category: 'sound',
    itemType: 'sound',
    priceCoins: s.priceCoins,
    nameKey: s.nameKey,
    descriptionKey: 'catalog.descriptions.sound',
    proIncluded: true,
  })),
  ...utilityShopItems,
];
