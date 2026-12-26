import { Check, Flame, Play, ShieldAlert } from 'lucide-react-native';
import { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { HabitIcon } from '@/components/ui/HabitIcon';
import type { HabitDashboardItem } from '@/db/repositories/habitsRepo';
import { calculateLevelProgress } from '@/engine/gamification';
import { formatTotalDuration } from '@/engine/heatmap';
import {
  cardFrames,
  colors,
  heatmapPalettes,
  radii,
  rankAccentColors,
  spacing,
  typography,
  type CardFrameId,
  type HeatmapPaletteId,
} from '@/theme/tokens';
import { SkiaHeatmapGrid } from './SkiaHeatmapGrid';

interface HabitCardProps {
  item: HabitDashboardItem;
  streakFreezes: number;
  onPressCard: (habitId: string) => void;
  onQuickCheckIn: (habitId: string, minutes: number) => void;
  onLaunchFocus: (habitId: string) => void;
  onRescueStreak: (habitId: string, method: 'freeze' | 'rescue_coins' | 'rescue_ad') => void;
}

export const HabitCard = memo(function HabitCard({
  item,
  streakFreezes,
  onPressCard,
  onQuickCheckIn,
  onLaunchFocus,
  onRescueStreak,
}: HabitCardProps) {
  const { t } = useTranslation();
  const {
    habit,
    heatmap,
    totalMinutesAllTime,
    completedToday,
    completedDaysThisWeek,
    rescueEligibility,
  } = item;

  const palette =
    heatmapPalettes[habit.colorPaletteId as HeatmapPaletteId] ?? heatmapPalettes.emerald_core;
  const frame = cardFrames[habit.cardFrameId as CardFrameId] ?? cardFrames.default;
  const progress = calculateLevelProgress(habit.habitXp);
  const rankColor = rankAccentColors[progress.rank];

  const pillScale = useSharedValue(1);
  const xpProgress = useSharedValue(progress.progressRatio);

  useEffect(() => {
    xpProgress.value = withTiming(progress.progressRatio, { duration: 420 });
  }, [progress.progressRatio, xpProgress]);

  const pillAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pillScale.value }],
  }));

  const xpBarStyle = useAnimatedStyle(() => ({
    width: `${Math.round(xpProgress.value * 100)}%`,
  }));

  const handleQuickToday = () => {
    pillScale.value = withSequence(
      withSpring(0.92, { damping: 14, stiffness: 320 }),
      withSpring(1.06, { damping: 10, stiffness: 280 }),
      withSpring(1)
    );
    const increment = Math.min(habit.targetMinutesPerDay, 15);
    onQuickCheckIn(habit.id, Math.max(5, increment));
  };

  return (
    <Pressable
      onPress={() => onPressCard(habit.id)}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: frame.borderColor,
          shadowColor: frame.glowColor === 'transparent' ? colors.bg : frame.borderColor,
        },
        frame.id !== 'default' && styles.framedCardShadow,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.leftIdentity}>
          <View style={[styles.iconBadge, { borderColor: palette.accent }]}>
            <HabitIcon name={habit.icon} size={18} color={palette.accent} />
          </View>
          <View style={styles.titleBlock}>
            <View style={styles.nameLine}>
              <Text style={styles.habitName} numberOfLines={1}>
                {habit.name}
              </Text>
              <View style={[styles.levelBadge, { borderColor: rankColor }]}>
                <Text style={[styles.levelText, { color: rankColor }]}>
                  {t('common.levelShort', { level: progress.level })}
                </Text>
              </View>
            </View>

            <View style={styles.statsLine}>
              <Text style={styles.durationText}>{formatTotalDuration(totalMinutesAllTime)}</Text>
              <Text style={styles.dot}>·</Text>
              <View style={styles.streakWrap}>
                <Flame size={12} color={colors.streak} fill={colors.streak} />
                <Text style={styles.streakText}>{habit.currentStreak}</Text>
              </View>
              <Text style={styles.dot}>·</Text>
              <Text style={[styles.rankLabel, { color: rankColor }]}>
                {t(`gamification.ranks.${progress.rank}`)}
              </Text>
              {habit.targetDaysPerWeek < 7 ? (
                <>
                  <Text style={styles.dot}>·</Text>
                  <Text style={styles.weeklyMeta}>
                    {t('habits.weeklyProgress', {
                      done: completedDaysThisWeek,
                      target: habit.targetDaysPerWeek,
                    })}
                  </Text>
                </>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => onLaunchFocus(habit.id)}
            hitSlop={6}
            style={styles.focusBtn}
            accessibilityLabel={t('habits.startFocus')}
          >
            <Play size={14} color={colors.textSecondary} fill={colors.textSecondary} />
          </Pressable>

          <Animated.View style={pillAnimStyle}>
            <Pressable
              onPress={handleQuickToday}
              style={[
                styles.todayPill,
                completedToday
                  ? { backgroundColor: palette.accent, borderColor: palette.accent }
                  : { backgroundColor: colors.surfaceElevated, borderColor: colors.borderStrong },
              ]}
            >
              {completedToday ? <Check size={13} color={colors.textInverse} strokeWidth={3} /> : null}
              <Text
                style={[
                  styles.todayPillText,
                  { color: completedToday ? colors.textInverse : colors.textPrimary },
                ]}
              >
                {completedToday ? t('habits.checkedIn') : t('habits.quickCheckIn')}
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      </View>

      {/* Thin XP Progress Bar */}
      <View style={styles.xpTrack}>
        <Animated.View
          style={[styles.xpFill, { backgroundColor: palette.accent }, xpBarStyle]}
        />
      </View>

      {/* 24h Anti-Churn Streak Rescue Banner */}
      {rescueEligibility.eligible ? (
        <View style={styles.rescueBanner}>
          <View style={styles.rescueHeader}>
            <ShieldAlert size={14} color={colors.streak} />
            <Text style={styles.rescueTitle}>
              {t('gamification.streakRescueTitle', {
                days: rescueEligibility.rescuableStreak,
              })}
            </Text>
          </View>
          <View style={styles.rescueButtons}>
            {streakFreezes > 0 ? (
              <Pressable
                onPress={() => onRescueStreak(habit.id, 'freeze')}
                style={styles.rescueBtn}
              >
                <Text style={styles.rescueBtnText}>
                  {t('gamification.rescueFreeze', { count: streakFreezes })}
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => onRescueStreak(habit.id, 'rescue_coins')}
              style={styles.rescueBtn}
            >
              <Text style={styles.rescueBtnText}>{t('gamification.rescueCoins')}</Text>
            </Pressable>
            <Pressable
              onPress={() => onRescueStreak(habit.id, 'rescue_ad')}
              style={[styles.rescueBtn, styles.rescueBtnPrimary]}
            >
              <Text style={styles.rescueBtnPrimaryText}>{t('gamification.rescueAd')}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <SkiaHeatmapGrid heatmap={heatmap} paletteId={habit.colorPaletteId} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  framedCardShadow: {
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  cardPressed: {
    backgroundColor: colors.surfacePressed,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  leftIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 3,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  habitName: {
    ...typography.h2,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  levelBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radii.pill,
    borderWidth: 1,
    backgroundColor: colors.bg,
  },
  levelText: {
    ...typography.micro,
  },
  statsLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  durationText: {
    ...typography.monoStat,
    color: colors.textSecondary,
    fontSize: 12,
  },
  dot: {
    color: colors.textMuted,
    fontSize: 12,
  },
  streakWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  streakText: {
    ...typography.monoStat,
    color: colors.streak,
    fontSize: 12,
  },
  rankLabel: {
    ...typography.micro,
  },
  weeklyMeta: {
    ...typography.micro,
    color: colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  focusBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    height: 32,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  todayPillText: {
    ...typography.caption,
    fontWeight: '700',
  },
  xpTrack: {
    height: 3,
    backgroundColor: colors.bg,
    borderRadius: radii.pill,
    overflow: 'hidden',
    marginTop: spacing.sm,
    marginBottom: spacing.xxs,
  },
  xpFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  rescueBanner: {
    marginTop: spacing.xs,
    padding: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.streakMuted,
    borderWidth: 1,
    borderColor: colors.streak,
    gap: spacing.xs,
  },
  rescueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rescueTitle: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  rescueButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  rescueBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  rescueBtnText: {
    ...typography.micro,
    color: colors.textPrimary,
  },
  rescueBtnPrimary: {
    backgroundColor: colors.streak,
    borderColor: colors.streak,
  },
  rescueBtnPrimaryText: {
    ...typography.micro,
    color: colors.textInverse,
    fontWeight: '700',
  },
});
