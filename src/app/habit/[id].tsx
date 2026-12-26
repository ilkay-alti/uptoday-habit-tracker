import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Flame, Pencil, Play, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SkiaHeatmapGrid } from '@/components/heatmap/SkiaHeatmapGrid';
import { HabitIcon } from '@/components/ui/HabitIcon';
import {
  deleteHabit,
  getHabitDetail,
  logHabitActivity,
} from '@/db/repositories/habitsRepo';
import { calculateLevelProgress } from '@/engine/gamification';
import { formatTotalDuration } from '@/engine/heatmap';
import { useAppStore } from '@/store/useAppStore';
import {
  colors,
  heatmapPalettes,
  radii,
  rankAccentColors,
  spacing,
  typography,
  type HeatmapPaletteId,
} from '@/theme/tokens';

const QUICK_LOG_MINUTES = [15, 30, 45, 60] as const;

export default function HabitDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const selectedYear = useAppStore((s) => s.selectedYear);
  const dataRevision = useAppStore((s) => s.dataRevision);

  const { data } = useQuery({
    queryKey: ['habit-detail', id, selectedYear, dataRevision],
    queryFn: () => (id ? getHabitDetail(id, selectedYear) : Promise.resolve(null)),
    enabled: Boolean(id),
  });

  if (!data) {
    return <SafeAreaView style={styles.container} />;
  }

  const { habit, logs, heatmap, totalMinutesAllTime } = data;
  const palette =
    heatmapPalettes[habit.colorPaletteId as HeatmapPaletteId] ?? heatmapPalettes.emerald_core;
  const progress = calculateLevelProgress(habit.habitXp);
  const rankColor = rankAccentColors[progress.rank];

  const handleDelete = () => {
    Alert.alert(t('habits.deleteConfirmTitle'), t('habits.deleteConfirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          void deleteHabit(habit.id).then(() => router.back());
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {habit.name}
        </Text>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/habit/create', params: { editId: habit.id } })
            }
            hitSlop={8}
          >
            <Pencil size={18} color={colors.textSecondary} />
          </Pressable>
          <Pressable onPress={handleDelete} hitSlop={8}>
            <Trash2 size={18} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Rank & Mastery Card */}
        <View style={styles.card}>
          <View style={styles.identityRow}>
            <View style={[styles.iconBox, { borderColor: palette.accent }]}>
              <HabitIcon name={habit.icon} size={22} color={palette.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.habitName}>{habit.name}</Text>
              <Text style={[styles.rankText, { color: rankColor }]}>
                {t('common.levelShort', { level: progress.level })} ·{' '}
                {t(`gamification.ranks.${progress.rank}`)}
              </Text>
            </View>
            <View style={styles.streakBadge}>
              <Flame size={16} color={colors.streak} fill={colors.streak} />
              <Text style={styles.streakCount}>{habit.currentStreak}</Text>
            </View>
          </View>

          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                {
                  width: `${Math.round(progress.progressRatio * 100)}%`,
                  backgroundColor: palette.accent,
                },
              ]}
            />
          </View>
          <View style={styles.xpLabels}>
            <Text style={styles.metaText}>
              {progress.currentLevelXp} / {progress.nextLevelXp} {t('common.xp')}
            </Text>
            <Text style={styles.metaText}>{formatTotalDuration(totalMinutesAllTime)}</Text>
          </View>

          <SkiaHeatmapGrid heatmap={heatmap} paletteId={habit.colorPaletteId} />
        </View>

        {/* Focus Timer Launch */}
        <Pressable
          onPress={() =>
            router.push({ pathname: '/focus/[habitId]', params: { habitId: habit.id } })
          }
          style={[styles.focusLaunchBtn, { backgroundColor: palette.accent }]}
        >
          <Play size={16} color={colors.textInverse} fill={colors.textInverse} />
          <Text style={styles.focusLaunchText}>{t('habits.startFocus')}</Text>
        </Pressable>

        {/* Quick Manual Log */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('habits.quickLogTitle')}</Text>
          <View style={styles.quickRow}>
            {QUICK_LOG_MINUTES.map((mins) => (
              <Pressable
                key={mins}
                onPress={() => {
                  void logHabitActivity({
                    habitId: habit.id,
                    durationMinutes: mins,
                    source: 'manual',
                  });
                }}
                style={styles.quickChip}
              >
                <Text style={styles.quickChipText}>
                  +{t('common.minutesShort', { count: mins })}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Recent Logs */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('habits.logHistoryTitle')}</Text>
          {logs.length === 0 ? (
            <Text style={styles.emptyLogs}>{t('habits.noLogsYet')}</Text>
          ) : (
            logs.slice(0, 20).map((log) => (
              <View key={log.id} style={styles.logRow}>
                <View>
                  <Text style={styles.logDate}>{log.dateKey}</Text>
                  <Text style={styles.logSource}>
                    {log.source.toUpperCase()}
                    {log.wasCritical ? ' · CRIT 2x' : ''}
                  </Text>
                </View>
                <View style={styles.logRight}>
                  <Text style={styles.logMins}>
                    {t('common.minutesShort', { count: log.durationMinutes })}
                  </Text>
                  <Text style={styles.logRewards}>
                    +{log.xpEarned} XP · +{log.coinsEarned}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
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
  headerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: spacing.sm,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  content: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  rankText: {
    ...typography.caption,
    fontWeight: '700',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.streakMuted,
  },
  streakCount: {
    ...typography.monoStat,
    color: colors.streak,
  },
  xpTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  xpLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    ...typography.monoStat,
    color: colors.textSecondary,
    fontSize: 12,
  },
  focusLaunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.md,
    paddingVertical: 14,
  },
  focusLaunchText: {
    ...typography.h2,
    color: colors.textInverse,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  quickChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  quickChipText: {
    ...typography.monoStat,
    color: colors.textPrimary,
  },
  emptyLogs: {
    ...typography.body,
    color: colors.textMuted,
  },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logDate: {
    ...typography.monoStat,
    color: colors.textPrimary,
  },
  logSource: {
    ...typography.micro,
    color: colors.textMuted,
  },
  logRight: {
    alignItems: 'flex-end',
  },
  logMins: {
    ...typography.monoStat,
    color: colors.accent,
  },
  logRewards: {
    ...typography.micro,
    color: colors.xp,
  },
});
