import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GeometricBadgeSvg } from '@/components/gamification/GeometricBadgeSvg';
import { MonoText } from '@/components/ui/MonoText';
import { TactileCard } from '@/components/ui/TactileCard';
import {
  BADGE_DEFINITIONS,
  getLevelProgress,
  REWARD_CONSTANTS,
  SHOP_ITEMS,
  type ShopItem,
} from '@/domain/xpCalculator';
import { useI18n } from '@/i18n';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';

export default function VaultScreen() {
  const { t } = useI18n();
  const activeTheme = useSettingsStore((s) => s.theme);
  const activeShape = useSettingsStore((s) => s.cellShape);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setCellShape = useSettingsStore((s) => s.setCellShape);
  const palette = getThemePalette(activeTheme);

  const xp = useGamificationStore((s) => s.xp);
  const coins = useGamificationStore((s) => s.coins);
  const freezeTokens = useGamificationStore((s) => s.freezeTokens);
  const unlockedItems = useGamificationStore((s) => s.unlockedItems);
  const badges = useGamificationStore((s) => s.badges);
  const purchaseOrEquipShopItem = useGamificationStore((s) => s.purchaseOrEquipShopItem);
  const grantRewardedAdCoins = useGamificationStore((s) => s.grantRewardedAdCoins);
  const isPro = useMonetizationStore((s) => s.isPro);

  const [watchingAd, setWatchingAd] = useState(false);
  const [showAllBadges, setShowAllBadges] = useState(false);

  const progress = getLevelProgress(xp);
  const unlockedBadgeSet = new Set(badges.map((b) => b.code));
  const displayedBadges = showAllBadges ? BADGE_DEFINITIONS : BADGE_DEFINITIONS.slice(0, 4);

  const handleWatchAd = async () => {
    setWatchingAd(true);
    try {
      await new Promise((res) => setTimeout(res, 700));
      const gained = await grantRewardedAdCoins();
      if (gained > 0) {
        Alert.alert(`+${gained} ◈`, t('vault.toastCoins', { coins: gained }));
      }
    } finally {
      setWatchingAd(false);
    }
  };

  const handleShopPress = async (item: ShopItem) => {
    if (isPro && item.kind !== 'CONSUMABLE') {
      if (item.kind === 'SHAPE') {
        await setCellShape(item.value as 'squircle' | 'dot' | 'capsule');
      } else {
        await setTheme(
          item.value as
            | 'obsidian_telemetry'
            | 'phosphor_amber'
            | 'nordic_ice'
            | 'monochrome_terminal'
        );
      }
      return;
    }

    const res = await purchaseOrEquipShopItem(item.id);
    if (res === 'insufficient') {
      Alert.alert(t('vault.insufficientCoins'));
    }
  };

  const renderPreview = (item: ShopItem) => {
    if (item.id === 'streak_freeze') {
      return (
        <MonoText variant="small" style={{ color: palette.textSecondary }}>
          <Text style={{ color: palette.amber }}>❄ </Text>
          {t('vault.ownedCount', { count: freezeTokens })}
        </MonoText>
      );
    }
    if (item.id === 'shape_dot') {
      return (
        <View style={styles.previewRow}>
          {[1, 0.72, 0.35, 0.14].map((op, i) => (
            <View
              key={i}
              style={{
                width: 9,
                height: 9,
                borderRadius: 4.5,
                backgroundColor: hexToRgba('#10B981', op),
              }}
            />
          ))}
        </View>
      );
    }
    if (item.id === 'shape_capsule') {
      return (
        <View style={styles.previewRow}>
          {[1, 0.75, 0.45, 0.25].map((op, i) => (
            <View
              key={i}
              style={{
                width: 5,
                height: 13,
                borderRadius: 2.5,
                backgroundColor: hexToRgba('#38BDF8', op),
              }}
            />
          ))}
        </View>
      );
    }
    const swatches =
      item.id === 'theme_phosphor_amber'
        ? ['#F59E0B', '#D97706', '#92400E']
        : item.id === 'theme_nordic_ice'
          ? ['#38BDF8', '#818CF8', '#334155']
          : ['#F4F4F6', '#8E8E93', '#3F3F46'];
    return (
      <View style={styles.previewRow}>
        {swatches.map((hex, i) => (
          <View
            key={i}
            style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: hex }}
          />
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
      {/* Header with Settings Gear */}
      <View style={styles.header}>
        <Text style={[typography.display, { color: palette.textPrimary }]}>
          {t('vault.title')}
        </Text>
        <Pressable
          onPress={() => router.push('/settings')}
          style={[
            styles.gearBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
          accessibilityLabel={t('settings.title')}
        >
          <Settings size={16} color={palette.textSecondary} strokeWidth={1.9} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Level HUD Card */}
        <TactileCard style={styles.levelCard}>
          <View style={styles.levelTop}>
            <MonoText variant="medium" style={{ color: palette.textPrimary, fontSize: 13 }}>
              {t('vault.levelLabel', {
                level: String(progress.level).padStart(2, '0'),
                rank: t(progress.titleKey),
              })}
            </MonoText>
            <View
              style={[
                styles.coinPill,
                { backgroundColor: hexToRgba(palette.coin, 0.14) },
              ]}
            >
              <MonoText variant="small" style={{ color: palette.coin }}>
                ◈ {coins}
              </MonoText>
            </View>
          </View>

          <View style={[styles.xpTrack, { backgroundColor: palette.recessed }]}>
            <View
              style={[
                styles.xpFill,
                {
                  width: `${Math.max(4, Math.round(progress.ratio * 100))}%`,
                  backgroundColor: palette.accent,
                },
              ]}
            />
          </View>

          <MonoText variant="small" style={{ color: palette.textSecondary, fontSize: 11 }}>
            {t('vault.xpMeta', { xp: progress.xpInLevel, next: progress.xpForNextLevel })}
          </MonoText>
        </TactileCard>

        {/* Rewarded Ad Strip (Free only) */}
        {!isPro ? (
          <View
            style={[
              styles.adStrip,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                borderLeftColor: palette.amber,
              },
            ]}
          >
            <Text style={[typography.bodySmall, styles.adText, { color: palette.textPrimary }]}>
              {t('vault.adPrompt', { coins: REWARD_CONSTANTS.rewardedAdCoins })}
            </Text>
            <Pressable
              disabled={watchingAd}
              onPress={() => {
                void handleWatchAd();
              }}
              style={[
                styles.adBtn,
                {
                  backgroundColor: hexToRgba(palette.amber, 0.1),
                  borderColor: palette.amber,
                },
              ]}
            >
              <MonoText variant="small" style={{ color: palette.amber }}>
                {watchingAd
                  ? t('vault.adWatching')
                  : t('vault.adCta', { coins: REWARD_CONSTANTS.rewardedAdCoins })}
              </MonoText>
            </Pressable>
          </View>
        ) : null}

        {/* Tactical Coin Shop (2-column grid) */}
        <MonoText variant="label" style={[styles.sectionLabel, { color: palette.textSecondary }]}>
          {t('vault.shopTitle')}
        </MonoText>

        <View style={styles.shopGrid}>
          {SHOP_ITEMS.map((item) => {
            const isEquipped =
              (item.kind === 'SHAPE' && activeShape === item.value) ||
              (item.kind === 'THEME' && activeTheme === item.value);
            const isOwned =
              item.kind !== 'CONSUMABLE' && (unlockedItems.includes(item.id) || isPro);

            return (
              <TactileCard
                key={item.id}
                style={styles.shopCard}
                borderColor={isEquipped ? hexToRgba(palette.accent, 0.4) : undefined}
              >
                <View
                  style={[
                    styles.previewWell,
                    { backgroundColor: palette.recessed, borderColor: palette.borderSubtle },
                  ]}
                >
                  {renderPreview(item)}
                </View>

                <Text
                  style={[typography.heading, { color: palette.textPrimary, fontSize: 13.5 }]}
                  numberOfLines={1}
                >
                  {t(item.titleKey)}
                </Text>

                <Pressable
                  onPress={() => {
                    void handleShopPress(item);
                  }}
                  style={[
                    styles.shopBtn,
                    isEquipped
                      ? {
                          backgroundColor: hexToRgba(palette.accent, 0.12),
                          borderColor: palette.accent,
                        }
                      : isOwned
                        ? {
                            backgroundColor: palette.active,
                            borderColor: palette.border,
                          }
                        : {
                            backgroundColor: palette.recessed,
                            borderColor: palette.border,
                          },
                  ]}
                >
                  <MonoText
                    variant="small"
                    style={{
                      color: isEquipped
                        ? palette.accent
                        : isOwned
                          ? palette.textPrimary
                          : palette.coin,
                      fontSize: 11,
                    }}
                  >
                    {isEquipped
                      ? t('common.equipped')
                      : isOwned
                        ? t('common.equip')
                        : `◈ ${item.cost}`}
                  </MonoText>
                </Pressable>
              </TactileCard>
            );
          })}
        </View>

        {/* Geometric Badges */}
        <TactileCard style={styles.badgesCard}>
          <View style={styles.badgesHeader}>
            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('vault.badgesTitle')}
            </MonoText>
            <Pressable onPress={() => setShowAllBadges((v) => !v)} hitSlop={8}>
              <MonoText variant="small" style={{ color: palette.textSecondary, fontSize: 11 }}>
                {showAllBadges ? t('common.close') : t('vault.viewAll')}
              </MonoText>
            </Pressable>
          </View>

          <View style={styles.badgesGrid}>
            {displayedBadges.map((b) => {
              const unlocked = unlockedBadgeSet.has(b.code);
              return (
                <Pressable
                  key={b.code}
                  onPress={() =>
                    Alert.alert(
                      t(b.titleKey),
                      `${t(b.descKey)}${unlocked ? `\n\n✓ ${t('common.active')}` : ''}`
                    )
                  }
                  style={[
                    styles.badgeTile,
                    {
                      backgroundColor: unlocked
                        ? hexToRgba(b.accentHex, 0.1)
                        : palette.recessed,
                    },
                  ]}
                >
                  <GeometricBadgeSvg
                    code={b.code}
                    unlocked={unlocked}
                    accentHex={b.accentHex}
                    size={38}
                  />
                  <Text
                    style={[
                      styles.badgeLabel,
                      { color: unlocked ? palette.textPrimary : palette.textSecondary },
                    ]}
                    numberOfLines={2}
                  >
                    {t(b.titleKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </TactileCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs + 2,
  },
  gearBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.well,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  levelCard: {
    padding: 15,
    gap: 10,
  },
  levelTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  coinPill: {
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  xpTrack: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
  },
  adStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: radii.card,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 10,
  },
  adText: {
    flex: 1,
  },
  adBtn: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  sectionLabel: {
    marginTop: 4,
    paddingHorizontal: 2,
  },
  shopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  shopCard: {
    width: '48.3%',
    flexGrow: 1,
    padding: 12,
    gap: 10,
  },
  previewWell: {
    height: 40,
    borderWidth: 1,
    borderRadius: radii.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shopBtn: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 8,
    alignItems: 'center',
  },
  badgesCard: {
    padding: 14,
    gap: 12,
    marginTop: 2,
  },
  badgesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badgeTile: {
    width: '23%',
    flexGrow: 1,
    borderRadius: radii.well,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 6,
  },
  badgeLabel: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 9.5,
    textAlign: 'center',
    lineHeight: 12,
  },
});
