import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Gift,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DailyChestModal } from '@/components/gamification/DailyChestModal';
import { HabitCard } from '@/components/heatmap/HabitCard';
import { HabitIcon } from '@/components/ui/HabitIcon';
import {
  createHabit,
  getActiveHabitsDashboard,
  logHabitActivity,
  rescueHabitStreak,
  type HabitDashboardItem,
} from '@/db/repositories/habitsRepo';
import { adService } from '@/services/ads';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, typography } from '@/theme/tokens';

const STARTER_TEMPLATES = [
  {
    nameEn: 'Coding',
    nameTr: 'Kodlama',
    icon: 'code',
    colorPaletteId: 'emerald_core',
    targetMinutesPerDay: 45,
    targetDaysPerWeek: 6,
  },
  {
    nameEn: 'Reading',
    nameTr: 'Okuma',
    icon: 'book-open',
    colorPaletteId: 'electric_indigo',
    targetMinutesPerDay: 30,
    targetDaysPerWeek: 7,
  },
  {
    nameEn: 'Workout',
    nameTr: 'Antrenman',
    icon: 'dumbbell',
    colorPaletteId: 'emerald_core',
    targetMinutesPerDay: 40,
    targetDaysPerWeek: 5,
  },
] as const;

export default function HabitsDashboardScreen() {
  const { t } = useTranslation();
  const selectedYear = useAppStore((s) => s.selectedYear);
  const setSelectedYear = useAppStore((s) => s.setSelectedYear);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const globalLevel = useAppStore((s) => s.globalLevel);
  const coins = useAppStore((s) => s.coins);
  const isPro = useAppStore((s) => s.isPro);
  const streakFreezes = useAppStore((s) => s.streakFreezes);
  const locale = useAppStore((s) => s.locale);
  const [chestOpen, setChestOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ['habits-dashboard', selectedYear, dataRevision],
    queryFn: () => getActiveHabitsDashboard(selectedYear),
  });

  const items = data?.items ?? [];
  const allDailyTargetsMet = data?.allDailyTargetsMet ?? false;
  const dailyChestAlreadyClaimed = data?.dailyChestAlreadyClaimed ?? false;

  const handleQuickCheckIn = useCallback((habitId: string, minutes: number) => {
    void logHabitActivity({ habitId, durationMinutes: minutes, source: 'manual' });
  }, []);

  const handlePressCard = useCallback((habitId: string) => {
    router.push({ pathname: '/habit/[id]', params: { id: habitId } });
  }, []);

  const handleLaunchFocus = useCallback((habitId: string) => {
    router.push({ pathname: '/focus/[habitId]', params: { habitId } });
  }, []);

  const handleRescueStreak = useCallback(
    async (habitId: string, method: 'freeze' | 'rescue_coins' | 'rescue_ad') => {
      if (method === 'rescue_ad') {
        const adRes = await adService.showRewardedAd('streak_rescue');
        if (!adRes.rewarded) {
          return;
        }
      }
      const res = await rescueHabitStreak({ habitId, method });
      if (!res.ok && res.reason === 'insufficient_coins') {
        Alert.alert(t('shop.insufficientCoins'));
      }
    },
    [t]
  );

  const handleQuickStarter = async (template: (typeof STARTER_TEMPLATES)[number]) => {
    const created = await createHabit({
      name: locale === 'tr' ? template.nameTr : template.nameEn,
      icon: template.icon,
      colorPaletteId: template.colorPaletteId,
      targetMinutesPerDay: template.targetMinutesPerDay,
      targetDaysPerWeek: template.targetDaysPerWeek,
    });
    if (created.ok) {
      await logHabitActivity({
        habitId: created.habit.id,
        durationMinutes: Math.min(15, created.habit.targetMinutesPerDay),
        source: 'manual',
      });
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: HabitDashboardItem }) => (
      <HabitCard
        item={item}
        streakFreezes={streakFreezes}
        onPressCard={handlePressCard}
        onQuickCheckIn={handleQuickCheckIn}
        onLaunchFocus={handleLaunchFocus}
        onRescueStreak={(habitId, method) => {
          void handleRescueStreak(habitId, method);
        }}
      />
    ),
    [
      streakFreezes,
      handlePressCard,
      handleQuickCheckIn,
      handleLaunchFocus,
      handleRescueStreak,
    ]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>{t('app.name')}</Text>
          <View style={styles.yearRow}>
            <Pressable
              onPress={() => setSelectedYear(selectedYear - 1)}
              hitSlop={8}
              style={styles.yearArrow}
            >
              <ChevronLeft size={14} color={colors.textSecondary} />
            </Pressable>
            <Text style={styles.yearText}>{selectedYear}</Text>
            <Pressable
              onPress={() => setSelectedYear(selectedYear + 1)}
              hitSlop={8}
              style={styles.yearArrow}
            >
              <ChevronRight size={14} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.topRight}>
          <View style={styles.hudPill}>
            <Text style={styles.hudXpText}>{t('common.levelShort', { level: globalLevel })}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/shop')}
            style={styles.hudPill}
          >
            <Coins size={13} color={colors.coin} />
            <Text style={styles.hudCoinText}>{coins}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/paywall')}
            style={[styles.proPill, isPro && styles.proPillActive]}
          >
            <Crown size={13} color={isPro ? colors.textInverse : colors.proGold} />
            <Text
              style={[styles.proPillText, isPro && styles.proPillActiveText]}
            >
              {t('common.pro')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/habit/create')}
            style={styles.addBtn}
            accessibilityLabel={t('habits.createCta')}
          >
            <Plus size={18} color={colors.textInverse} strokeWidth={2.6} />
          </Pressable>
        </View>
      </View>

      {/* Daily Chest Banner */}
      {allDailyTargetsMet && !dailyChestAlreadyClaimed ? (
        <Pressable onPress={() => setChestOpen(true)} style={styles.chestBanner}>
          <View style={styles.chestLeft}>
            <Gift size={18} color={colors.coin} />
            <View style={{ flex: 1 }}>
              <Text style={styles.chestTitle}>{t('gamification.dailyChest')}</Text>
              <Text style={styles.chestSub}>{t('gamification.dailyChestReady')}</Text>
            </View>
          </View>
          <View style={styles.chestCta}>
            <Text style={styles.chestCtaText}>{t('gamification.claimChest')}</Text>
          </View>
        </Pressable>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.habit.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        removeClippedSubviews
        windowSize={5}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Sparkles size={26} color={colors.accent} />
            </View>
            <Text style={styles.emptyTitle}>{t('habits.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('habits.emptySubtitle')}</Text>

            <Pressable
              onPress={() => router.push('/habit/create')}
              style={styles.primaryCta}
            >
              <Plus size={16} color={colors.textInverse} strokeWidth={2.5} />
              <Text style={styles.primaryCtaText}>{t('habits.createCta')}</Text>
            </Pressable>

            <Text style={styles.quickLabel}>{t('habits.quickStartLabel')}</Text>
            <View style={styles.starterRow}>
              {STARTER_TEMPLATES.map((tpl) => (
                <Pressable
                  key={tpl.icon}
                  onPress={() => {
                    void handleQuickStarter(tpl);
                  }}
                  style={styles.starterChip}
                >
                  <HabitIcon name={tpl.icon} size={15} color={colors.accent} />
                  <Text style={styles.starterText}>
                    {locale === 'tr' ? tpl.nameTr : tpl.nameEn}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
      />

      <DailyChestModal
        visible={chestOpen}
        allDailyTargetsMet={allDailyTargetsMet}
        onClose={() => setChestOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brand: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  yearArrow: {
    padding: 2,
  },
  yearText: {
    ...typography.monoStat,
    color: colors.textSecondary,
    fontSize: 12,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 30,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hudXpText: {
    ...typography.monoStat,
    color: colors.xp,
    fontSize: 12,
  },
  hudCoinText: {
    ...typography.monoStat,
    color: colors.coin,
    fontSize: 12,
  },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 30,
    borderRadius: radii.pill,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.proGold,
  },
  proPillActive: {
    backgroundColor: colors.proGold,
  },
  proPillText: {
    ...typography.micro,
    color: colors.proGold,
    fontWeight: '700',
  },
  proPillActiveText: {
    color: colors.textInverse,
  },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.coin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  chestLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  chestTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  chestSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chestCta: {
    backgroundColor: colors.coin,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  chestCtaText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: '700',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl * 2,
  },
  emptyCard: {
    marginTop: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyIconWrap: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxs,
  },
  emptyTitle: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptySub: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  primaryCta: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  primaryCtaText: {
    ...typography.bodyMedium,
    color: colors.textInverse,
    fontWeight: '700',
  },
  quickLabel: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: spacing.md,
    textTransform: 'uppercase',
  },
  starterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  starterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  starterText: {
    ...typography.caption,
    color: colors.textPrimary,
  },
});
