import { useQuery } from '@tanstack/react-query';
import {
  Check,
  Coins,
  Crown,
  Shield,
  Sparkles,
  Video,
  Volume2,
  Zap,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FRAME_CATALOG } from '@/catalog/frames';
import { PALETTE_CATALOG } from '@/catalog/palettes';
import {
  SHOP_ITEMS,
  SOUND_PACK_CATALOG,
  type SoundPackId,
} from '@/catalog/shopItems';
import {
  getInventoryState,
  purchaseShopItem,
  setActiveSoundPack,
  watchTopUpRewardedAd,
} from '@/db/repositories/economyRepo';
import { isItemUnlocked } from '@/engine/entitlements';
import { feedbackService } from '@/services/feedback';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function CoinShopScreen() {
  const { t } = useTranslation();
  const coins = useAppStore((s) => s.coins);
  const isPro = useAppStore((s) => s.isPro);
  const streakFreezes = useAppStore((s) => s.streakFreezes);
  const activeSoundPack = useAppStore((s) => s.activeSoundPack);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ['shop-inventory', dataRevision],
    queryFn: getInventoryState,
  });

  const ownedKeys = data?.ownedKeys ?? new Set<string>();
  const remainingTopUps = data?.remainingTopUps ?? 3;
  const xpPotionCount = data?.xpPotionCount ?? 0;

  const utilities = SHOP_ITEMS.filter((i) => i.category === 'utility');
  const shopPalettes = PALETTE_CATALOG.filter((p) => p.tier === 'shop');
  const shopFrames = FRAME_CATALOG.filter((f) => f.tier === 'shop');

  const handleBuy = async (itemId: string) => {
    setBusyId(itemId);
    try {
      const res = await purchaseShopItem(itemId);
      if (!res.ok && res.reason === 'insufficient_coins') {
        Alert.alert(t('shop.insufficientCoins'));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleWatchTopUp = async () => {
    setBusyId('shop_topup');
    try {
      await watchTopUpRewardedAd();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('shop.title')}</Text>
        <View style={styles.coinPill}>
          <Coins size={15} color={colors.coin} />
          <Text style={styles.coinBalance}>{coins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Inventory Strip */}
        <View style={styles.inventoryStrip}>
          <View style={styles.invChip}>
            <Shield size={13} color={colors.streak} />
            <Text style={styles.invText}>
              {t('shop.shieldsCount', { count: streakFreezes })}
            </Text>
          </View>
          <View style={styles.invChip}>
            <Zap size={13} color={colors.xp} />
            <Text style={styles.invText}>
              {t('shop.potionsCount', { count: xpPotionCount })}
            </Text>
          </View>
          {isPro ? (
            <View style={[styles.invChip, styles.proBadge]}>
              <Crown size={13} color={colors.textInverse} />
              <Text style={styles.proBadgeText}>{t('common.pro')}</Text>
            </View>
          ) : null}
        </View>

        {/* Opt-In Rewarded Ad Coin Top-Up (max 3/day) */}
        <Pressable
          disabled={remainingTopUps <= 0 || busyId === 'shop_topup'}
          onPress={() => {
            void handleWatchTopUp();
          }}
          style={[
            styles.topUpCard,
            remainingTopUps <= 0 && styles.topUpDisabled,
          ]}
        >
          <View style={styles.topUpLeft}>
            <View style={styles.videoIcon}>
              <Video size={18} color={colors.coin} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{t('shop.watchAdCoins')}</Text>
              <Text style={styles.itemSub}>
                {remainingTopUps > 0
                  ? t('shop.dailyRemaining', { remaining: remainingTopUps })
                  : t('shop.limitDone')}
              </Text>
            </View>
          </View>
          <Sparkles size={16} color={colors.coin} />
        </Pressable>

        {/* Utilities */}
        <Text style={styles.sectionTitle}>{t('shop.sections.utilities')}</Text>
        {utilities.map((item) => {
          const disabled = busyId === item.id || (item.id === 'extra_habit_slot_7d' && isPro);
          return (
            <View key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.itemTitle}>{t(item.nameKey)}</Text>
                <Text style={styles.itemSub}>{t(item.descriptionKey)}</Text>
              </View>
              <Pressable
                disabled={disabled}
                onPress={() => {
                  void handleBuy(item.id);
                }}
                style={[styles.buyBtn, disabled && styles.buyBtnMuted]}
              >
                <Coins size={13} color={colors.textInverse} />
                <Text style={styles.buyBtnText}>
                  {item.id === 'extra_habit_slot_7d' && isPro
                    ? t('common.pro')
                    : item.priceCoins}
                </Text>
              </Pressable>
            </View>
          );
        })}

        {/* Heatmap Palettes */}
        <Text style={styles.sectionTitle}>{t('shop.sections.palettes')}</Text>
        {shopPalettes.map((palette) => {
          const unlocked = isItemUnlocked({
            itemId: palette.id,
            itemType: 'palette',
            proIncluded: true,
            isPro,
            ownedKeys,
          });
          return (
            <View key={palette.id} style={styles.rowCard}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.itemTitle}>{t(palette.nameKey)}</Text>
                <View style={styles.swatchRow}>
                  {palette.levels.map((hex) => (
                    <View
                      key={hex}
                      style={[styles.swatchBox, { backgroundColor: hex }]}
                    />
                  ))}
                </View>
              </View>
              {unlocked ? (
                <View style={styles.ownedPill}>
                  <Check size={13} color={colors.accent} />
                  <Text style={styles.ownedText}>{t('shop.owned')}</Text>
                </View>
              ) : (
                <Pressable
                  disabled={busyId === palette.id}
                  onPress={() => {
                    void handleBuy(palette.id);
                  }}
                  style={styles.buyBtn}
                >
                  <Coins size={13} color={colors.textInverse} />
                  <Text style={styles.buyBtnText}>{palette.priceCoins}</Text>
                </Pressable>
              )}
            </View>
          );
        })}

        {/* Card Frames */}
        <Text style={styles.sectionTitle}>{t('shop.sections.frames')}</Text>
        {shopFrames.map((frame) => {
          const unlocked = isItemUnlocked({
            itemId: frame.id,
            itemType: 'frame',
            proIncluded: true,
            isPro,
            ownedKeys,
          });
          return (
            <View
              key={frame.id}
              style={[styles.rowCard, { borderColor: frame.borderColor }]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.itemTitle}>{t(frame.nameKey)}</Text>
                <Text style={styles.itemSub}>{t('catalog.descriptions.frame')}</Text>
              </View>
              {unlocked ? (
                <View style={styles.ownedPill}>
                  <Check size={13} color={colors.accent} />
                  <Text style={styles.ownedText}>{t('shop.owned')}</Text>
                </View>
              ) : (
                <Pressable
                  disabled={busyId === frame.id}
                  onPress={() => {
                    void handleBuy(frame.id);
                  }}
                  style={styles.buyBtn}
                >
                  <Coins size={13} color={colors.textInverse} />
                  <Text style={styles.buyBtnText}>{frame.priceCoins}</Text>
                </Pressable>
              )}
            </View>
          );
        })}

        {/* Audio & Haptic Packs */}
        <Text style={styles.sectionTitle}>{t('shop.sections.sounds')}</Text>
        {SOUND_PACK_CATALOG.map((pack) => {
          const unlocked =
            pack.tier === 'free' ||
            isItemUnlocked({
              itemId: pack.id,
              itemType: 'sound',
              proIncluded: true,
              isPro,
              ownedKeys,
            });
          const equipped = activeSoundPack === pack.id;

          return (
            <View key={pack.id} style={styles.rowCard}>
              <Pressable
                onPress={() => {
                  void feedbackService.trigger('habit_checkin', pack.id as SoundPackId);
                }}
                hitSlop={8}
                style={styles.previewBtn}
                accessibilityLabel={t('shop.previewSound')}
              >
                <Volume2 size={16} color={equipped ? colors.accent : colors.textPrimary} />
              </Pressable>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.itemTitle}>{t(pack.nameKey)}</Text>
                <Text style={styles.itemSub}>{t('catalog.descriptions.sound')}</Text>
              </View>
              {equipped ? (
                <View style={styles.ownedPill}>
                  <Check size={13} color={colors.accent} />
                  <Text style={styles.ownedText}>{t('shop.equipped')}</Text>
                </View>
              ) : unlocked ? (
                <Pressable
                  onPress={() => {
                    void setActiveSoundPack(pack.id as SoundPackId);
                  }}
                  style={styles.equipBtn}
                >
                  <Text style={styles.equipText}>{t('shop.equip')}</Text>
                </Pressable>
              ) : (
                <Pressable
                  disabled={busyId === pack.id}
                  onPress={() => {
                    void handleBuy(pack.id);
                  }}
                  style={styles.buyBtn}
                >
                  <Coins size={13} color={colors.textInverse} />
                  <Text style={styles.buyBtnText}>{pack.priceCoins}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.coin,
  },
  coinBalance: {
    ...typography.monoStat,
    color: colors.coin,
  },
  content: {
    padding: spacing.md,
    gap: spacing.xs,
    paddingBottom: spacing.xxl * 2,
  },
  inventoryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  invChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  invText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  proBadge: {
    backgroundColor: colors.proGold,
    borderColor: colors.proGold,
  },
  proBadgeText: {
    ...typography.micro,
    color: colors.textInverse,
    fontWeight: '700',
  },
  topUpCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.coin,
    marginBottom: spacing.xs,
  },
  topUpDisabled: {
    opacity: 0.45,
  },
  topUpLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  videoIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.xxs,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  itemSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 4,
  },
  swatchBox: {
    width: 18,
    height: 18,
    borderRadius: radii.xs,
  },
  buyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.coin,
  },
  buyBtnMuted: {
    opacity: 0.5,
  },
  buyBtnText: {
    ...typography.monoStat,
    color: colors.textInverse,
    fontSize: 12,
  },
  ownedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.accentMuted,
  },
  ownedText: {
    ...typography.caption,
    color: colors.accent,
    fontWeight: '700',
  },
  equipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  equipText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  previewBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
