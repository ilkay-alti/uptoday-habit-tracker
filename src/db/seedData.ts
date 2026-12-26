import { DEFAULT_FREE_PALETTE_IDS } from '@/catalog/palettes';
import type { NewInventoryItem, NewUserProfile } from './schema';

export const LOCAL_USER_ID = 'local_user';

export interface InitialSeedBundle {
  profile: NewUserProfile;
  inventory: NewInventoryItem[];
}

export function buildInitialSeedData(
  nowIso: string,
  locale: 'en' | 'tr' = 'en'
): InitialSeedBundle {
  const profile: NewUserProfile = {
    id: LOCAL_USER_ID,
    totalXp: 0,
    globalLevel: 1,
    coins: 0,
    streakFreezes: 0,
    isPro: false,
    proExpiresAt: null,
    activeSoundPack: 'default',
    locale,
    lastDailyChestDate: null,
    rewardedTopupDate: null,
    rewardedTopupCount: 0,
    lastActiveDate: null,
    lastSyncedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const inventory: NewInventoryItem[] = [
    ...DEFAULT_FREE_PALETTE_IDS.map<NewInventoryItem>((paletteId) => ({
      id: `seed_palette_${paletteId}`,
      itemId: paletteId,
      itemType: 'palette',
      quantity: 1,
      unlockedAt: nowIso,
      expiresAt: null,
    })),
    {
      id: 'seed_frame_default',
      itemId: 'default',
      itemType: 'frame',
      quantity: 1,
      unlockedAt: nowIso,
      expiresAt: null,
    },
    {
      id: 'seed_sound_default',
      itemId: 'default',
      itemType: 'sound',
      quantity: 1,
      unlockedAt: nowIso,
      expiresAt: null,
    },
  ];

  return { profile, inventory };
}
