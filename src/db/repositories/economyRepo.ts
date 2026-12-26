import { and, eq } from 'drizzle-orm';
import type { SoundPackId } from '@/catalog/shopItems';
import { db } from '@/db/client';
import {
  badgesUnlocked,
  economyLedger,
  habitLogs,
  habits,
  inventoryItems,
  userProfile,
} from '@/db/schema';
import { LOCAL_USER_ID } from '@/db/seedData';
import {
  buildHourlyProductivityMatrix,
  buildWeeklySummary,
  serializeExportCsv,
  serializeExportJson,
} from '@/engine/analytics';
import { toLocalDateKey } from '@/engine/dates';
import { hasProAccess } from '@/engine/entitlements';
import { planDailyChestClaim, planShopPurchase } from '@/engine/orchestrator';
import { initI18n, type SupportedLocale } from '@/i18n';
import { adService, MAX_DAILY_TOPUP_ADS, TOPUP_COINS_PER_AD } from '@/services/ads';
import { feedbackService } from '@/services/feedback';
import { monetizationService, type ProPlanId } from '@/services/monetization';
import { useAppStore } from '@/store/useAppStore';
import { getUserProfileRow } from './habitsRepo';
import { generateId } from './id';

async function syncProfileToStore() {
  const profile = await getUserProfileRow();
  useAppStore.getState().hydrateProfile({
    totalXp: profile.totalXp,
    globalLevel: profile.globalLevel,
    coins: profile.coins,
    streakFreezes: profile.streakFreezes,
    isPro: hasProAccess({ isPro: profile.isPro, proExpiresAt: profile.proExpiresAt }),
    proExpiresAt: profile.proExpiresAt,
    activeSoundPack: profile.activeSoundPack as SoundPackId,
    locale: profile.locale,
  });
  useAppStore.getState().bumpDataRevision();
  return profile;
}

export async function getInventoryState() {
  const [profile, inventory] = await Promise.all([
    getUserProfileRow(),
    db.select().from(inventoryItems),
  ]);
  const todayKey = toLocalDateKey();
  const usedToday = profile.rewardedTopupDate === todayKey ? profile.rewardedTopupCount : 0;
  const remainingTopUps = Math.max(0, MAX_DAILY_TOPUP_ADS - usedToday);

  const xpPotionRow = inventory.find((i) => i.itemId === 'xp_potion_2x');

  return {
    profile,
    inventory,
    ownedKeys: new Set(inventory.map((i) => `${i.itemType}:${i.itemId}`)),
    remainingTopUps,
    xpPotionCount: xpPotionRow?.quantity ?? 0,
  };
}

export async function purchaseShopItem(itemId: string) {
  const nowIso = new Date().toISOString();
  const { profile, ownedKeys, inventory } = await getInventoryState();

  const plan = planShopPurchase({
    itemId,
    currentCoins: profile.coins,
    ownedKeys,
    nowIso,
  });

  if (!plan.ok || !plan.item) {
    return { ok: false as const, reason: plan.reason };
  }

  await db
    .update(userProfile)
    .set({
      coins: plan.remainingCoins,
      streakFreezes: profile.streakFreezes + plan.streakFreezeDelta,
      updatedAt: nowIso,
    })
    .where(eq(userProfile.id, LOCAL_USER_ID));

  if (plan.item.id !== 'streak_freeze_shield') {
    const existing = inventory.find(
      (i) => i.itemId === plan.item!.id && i.itemType === plan.item!.itemType
    );
    if (existing) {
      await db
        .update(inventoryItems)
        .set({
          quantity:
            plan.item.itemType === 'consumable' ? existing.quantity + 1 : 1,
          expiresAt: plan.expiresAt ?? existing.expiresAt,
          unlockedAt: nowIso,
        })
        .where(eq(inventoryItems.id, existing.id));
    } else {
      await db.insert(inventoryItems).values({
        id: generateId(),
        itemId: plan.item.id,
        itemType: plan.item.itemType,
        quantity: 1,
        unlockedAt: nowIso,
        expiresAt: plan.expiresAt,
      });
    }
  }

  await db.insert(economyLedger).values({
    id: generateId(),
    deltaCoins: -plan.item.priceCoins,
    reason: 'shop_purchase',
    referenceId: plan.item.id,
    createdAt: nowIso,
  });

  await syncProfileToStore();
  void feedbackService.trigger('chest_open', profile.activeSoundPack as SoundPackId);
  return { ok: true as const, item: plan.item };
}

export async function consumeXpPotion(): Promise<boolean> {
  const rows = await db
    .select()
    .from(inventoryItems)
    .where(
      and(
        eq(inventoryItems.itemId, 'xp_potion_2x'),
        eq(inventoryItems.itemType, 'consumable')
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row || row.quantity < 1) {
    return false;
  }

  await db
    .update(inventoryItems)
    .set({ quantity: row.quantity - 1 })
    .where(eq(inventoryItems.id, row.id));
  useAppStore.getState().bumpDataRevision();
  return true;
}

export async function watchTopUpRewardedAd() {
  const todayKey = toLocalDateKey();
  const nowIso = new Date().toISOString();
  const profile = await getUserProfileRow();
  const usedToday = profile.rewardedTopupDate === todayKey ? profile.rewardedTopupCount : 0;

  if (usedToday >= MAX_DAILY_TOPUP_ADS) {
    return { ok: false as const, reason: 'daily_limit_reached' as const, coinsAdded: 0 };
  }

  const adRes = await adService.showRewardedAd('shop_topup', todayKey);
  if (!adRes.rewarded) {
    return { ok: false as const, reason: adRes.reason ?? ('dismissed' as const), coinsAdded: 0 };
  }

  await db
    .update(userProfile)
    .set({
      coins: profile.coins + TOPUP_COINS_PER_AD,
      rewardedTopupDate: todayKey,
      rewardedTopupCount: usedToday + 1,
      updatedAt: nowIso,
    })
    .where(eq(userProfile.id, LOCAL_USER_ID));

  await db.insert(economyLedger).values({
    id: generateId(),
    deltaCoins: TOPUP_COINS_PER_AD,
    reason: 'rewarded_ad',
    referenceId: 'shop_topup',
    createdAt: nowIso,
  });

  await syncProfileToStore();
  void feedbackService.trigger('chest_open', profile.activeSoundPack as SoundPackId);
  return { ok: true as const, coinsAdded: TOPUP_COINS_PER_AD };
}

export async function claimDailyChest(input: {
  allDailyTargetsMet: boolean;
  doubleViaAd: boolean;
}) {
  const todayKey = toLocalDateKey();
  const nowIso = new Date().toISOString();
  const profile = await getUserProfileRow();

  if (input.doubleViaAd) {
    const adRes = await adService.showRewardedAd('daily_chest_2x', todayKey);
    if (!adRes.rewarded) {
      return { ok: false as const, coinsAwarded: 0 };
    }
  }

  const plan = planDailyChestClaim({
    todayKey,
    lastDailyChestDate: profile.lastDailyChestDate,
    allDailyTargetsMet: input.allDailyTargetsMet,
    doubleViaAd: input.doubleViaAd,
  });

  if (!plan.ok) {
    return { ok: false as const, coinsAwarded: 0, reason: plan.reason };
  }

  await db
    .update(userProfile)
    .set({
      coins: profile.coins + plan.finalCoins,
      lastDailyChestDate: todayKey,
      updatedAt: nowIso,
    })
    .where(eq(userProfile.id, LOCAL_USER_ID));

  await db.insert(economyLedger).values({
    id: generateId(),
    deltaCoins: plan.finalCoins,
    reason: 'daily_chest',
    referenceId: todayKey,
    createdAt: nowIso,
  });

  await syncProfileToStore();
  void feedbackService.trigger('chest_open', profile.activeSoundPack as SoundPackId);
  return { ok: true as const, coinsAwarded: plan.finalCoins, baseCoins: plan.baseCoins };
}

export async function purchaseProSubscription(planId: ProPlanId) {
  const nowIso = new Date().toISOString();
  const entitlement = await monetizationService.purchasePlan(planId);
  const profile = await getUserProfileRow();

  await db
    .update(userProfile)
    .set({
      isPro: entitlement.isPro,
      proExpiresAt: entitlement.proExpiresAt,
      streakFreezes: profile.streakFreezes + 2, // 2 Pro Streak Freezes grant
      updatedAt: nowIso,
    })
    .where(eq(userProfile.id, LOCAL_USER_ID));

  await syncProfileToStore();
  void feedbackService.trigger('level_up', profile.activeSoundPack as SoundPackId);
  return entitlement;
}

export async function restoreProSubscription() {
  const nowIso = new Date().toISOString();
  const entitlement = await monetizationService.restorePurchases();
  await db
    .update(userProfile)
    .set({
      isPro: entitlement.isPro,
      proExpiresAt: entitlement.proExpiresAt,
      updatedAt: nowIso,
    })
    .where(eq(userProfile.id, LOCAL_USER_ID));
  await syncProfileToStore();
  return entitlement;
}

export async function setActiveSoundPack(packId: SoundPackId) {
  await db
    .update(userProfile)
    .set({ activeSoundPack: packId, updatedAt: new Date().toISOString() })
    .where(eq(userProfile.id, LOCAL_USER_ID));
  useAppStore.getState().setActiveSoundPack(packId);
  useAppStore.getState().bumpDataRevision();
}

export async function setUserLocale(locale: SupportedLocale) {
  await db
    .update(userProfile)
    .set({ locale, updatedAt: new Date().toISOString() })
    .where(eq(userProfile.id, LOCAL_USER_ID));
  initI18n(locale);
  useAppStore.getState().setLocale(locale);
  useAppStore.getState().bumpDataRevision();
}

export async function getStatsAndExportData() {
  const todayKey = toLocalDateKey();
  const [profile, allHabits, allLogs, unlocked] = await Promise.all([
    getUserProfileRow(),
    db.select().from(habits),
    db.select().from(habitLogs),
    db.select().from(badgesUnlocked),
  ]);

  const totalMinutes = allLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const bestStreak = Math.max(0, ...allHabits.map((h) => h.longestStreak));
  const hourly = buildHourlyProductivityMatrix(allLogs);
  const weekly = buildWeeklySummary({ todayKey, logs: allLogs });

  const habitNames = new Map(allHabits.map((h) => [h.id, h.name]));
  const csv = serializeExportCsv(
    allLogs.map((l) => ({
      dateKey: l.dateKey,
      habitName: habitNames.get(l.habitId) ?? l.habitId,
      durationMinutes: l.durationMinutes,
      xpEarned: l.xpEarned,
      coinsEarned: l.coinsEarned,
      source: l.source,
    }))
  );
  const json = serializeExportJson({
    exportedAt: new Date().toISOString(),
    habits: allHabits,
    logs: allLogs,
  });

  return {
    profile,
    isPro: hasProAccess({ isPro: profile.isPro, proExpiresAt: profile.proExpiresAt }),
    totalMinutes,
    totalLogs: allLogs.length,
    bestStreak,
    unlockedBadgeIds: new Set(unlocked.map((u) => u.badgeId)),
    hourly,
    weekly,
    csv,
    json,
  };
}
