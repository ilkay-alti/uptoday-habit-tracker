import { router } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MonthlyBarChart } from '@/components/charts/MonthlyBarChart';
import { TimeOfDayChart } from '@/components/charts/TimeOfDayChart';
import { WeekdayBarChart } from '@/components/charts/WeekdayBarChart';
import { TactileCard } from '@/components/ui/TactileCard';
import {
  computeMonthlyCompletions,
  computeTimeOfDayDistribution,
  computeWeekdayConsistency,
} from '@/domain/chartAnalytics';
import {
  computeConsistencyReport,
  computeCrossHabitCorrelations,
  computeFrictionBreakdown,
} from '@/domain/correlationEngine';
import { toDateKey } from '@/domain/dateUtils';
import { calculateHabitTelemetry } from '@/domain/streakEngine';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';

type PeriodKey = 30 | 90 | 365;

export default function InsightsScreen() {
  const { t, dict } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const partialCounts = useSettingsStore((s) => s.partialCountsForStreak);
  const habits = useHabitStore((s) => s.habits);
  const logs = useHabitStore((s) => s.logs);
  const shiftReminder = useHabitStore((s) => s.shiftReminder);
  const isPro = useMonetizationStore((s) => s.isPro);

  const [periodDays, setPeriodDays] = useState<PeriodKey>(30);
  const [appliedKey, setAppliedKey] = useState<string | null>(null);

  const todayKey = toDateKey();
  const currentYear = new Date().getFullYear();

  const report = useMemo(
    () => computeConsistencyReport(habits, logs, periodDays, todayKey),
    [habits, logs, periodDays, todayKey]
  );

  const monthlyData = useMemo(
    () => computeMonthlyCompletions(logs, currentYear),
    [logs, currentYear]
  );

  const weekdayData = useMemo(
    () => computeWeekdayConsistency(habits, logs, periodDays, todayKey),
    [habits, logs, periodDays, todayKey]
  );

  const timeOfDayData = useMemo(
    () => computeTimeOfDayDistribution(logs, periodDays, todayKey),
    [logs, periodDays, todayKey]
  );

  const kpiStats = useMemo(() => {
    const totalCompletions = logs.filter((l) => l.status === 'DONE').length;
    let bestStreak = 0;
    for (const h of habits) {
      const hLogs = logs.filter((l) => l.habitId === h.id);
      const tel = calculateHabitTelemetry(h, hLogs, todayKey, {
        partialCountsForStreak: partialCounts,
      });
      if (tel.bestStreak > bestStreak) bestStreak = tel.bestStreak;
    }
    return { totalCompletions, bestStreak };
  }, [habits, logs, partialCounts, todayKey]);

  const friction = useMemo(
    () => computeFrictionBreakdown(habits, logs, periodDays, todayKey),
    [habits, logs, periodDays, todayKey]
  );

  const correlations = useMemo(
    () => computeCrossHabitCorrelations(habits, logs, periodDays, todayKey),
    [habits, logs, periodDays, todayKey]
  );

  const visibleCorrelations = isPro ? correlations : correlations.slice(0, 1);
  const lockedCount = isPro ? 0 : Math.max(0, correlations.length - 1);

  const suggestionKey = friction.topSuggestion
    ? `${friction.topSuggestion.habitId}-${friction.topSuggestion.suggestedTimeHhmm}`
    : null;
  const suggestionApplied = suggestionKey !== null && appliedKey === suggestionKey;

  const handleApplySuggestion = async () => {
    const s = friction.topSuggestion;
    if (!s || !suggestionKey) return;
    await shiftReminder(s.habitId, s.suggestedTimeHhmm);
    setAppliedKey(suggestionKey);
  };

  const totalHours = Math.round(report.totalMinutesLogged / 60);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
      {/* Calm Header + Segmented Period Switcher */}
      <View style={styles.header}>
        <Text style={[typography.display, { color: palette.textPrimary }]}>
          {t('insights.title')}
        </Text>

        <View style={[styles.periodSeg, { backgroundColor: palette.surface }]}>
          {(
            [
              [30, t('insights.period30')],
              [90, t('insights.period90')],
              [365, t('insights.periodYear')],
            ] as const
          ).map(([days, label]) => {
            const active = periodDays === days;
            return (
              <Pressable
                key={days}
                onPress={() => setPeriodDays(days)}
                style={[
                  styles.periodTab,
                  active ? { backgroundColor: palette.active } : null,
                ]}
              >
                <Text
                  style={[
                    styles.periodLabel,
                    { color: active ? palette.textPrimary : palette.textSecondary },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Clean 4-Tile KPI Stat Strip */}
        <View style={styles.kpiRow}>
          <TactileCard style={styles.kpiTile}>
            <Text style={[styles.kpiValue, { color: palette.textPrimary }]}>
              {kpiStats.totalCompletions}
            </Text>
            <Text style={[styles.kpiLabel, { color: palette.textSecondary }]} numberOfLines={1}>
              {t('insights.totalCompletions')}
            </Text>
          </TactileCard>
          <TactileCard style={styles.kpiTile}>
            <Text style={[styles.kpiValue, { color: palette.textPrimary }]}>
              {t('common.daysShort', { count: kpiStats.bestStreak })}
            </Text>
            <Text style={[styles.kpiLabel, { color: palette.textSecondary }]} numberOfLines={1}>
              {t('insights.bestStreak')}
            </Text>
          </TactileCard>
          <TactileCard style={styles.kpiTile}>
            <Text style={[styles.kpiValue, { color: palette.textPrimary }]}>
              {report.activeDays}
            </Text>
            <Text style={[styles.kpiLabel, { color: palette.textSecondary }]} numberOfLines={1}>
              {t('insights.activeDays')}
            </Text>
          </TactileCard>
          <TactileCard style={styles.kpiTile}>
            <Text style={[styles.kpiValue, { color: palette.accent }]}>
              {report.scorePercent}%
            </Text>
            <Text style={[styles.kpiLabel, { color: palette.textSecondary }]} numberOfLines={1}>
              {t('insights.consistencyLabel')}
            </Text>
          </TactileCard>
        </View>

        {/* Completions Per Month SVG Bar Chart */}
        <TactileCard style={styles.card}>
          <MonthlyBarChart
            data={monthlyData}
            accentColor={palette.accent}
            title={t('insights.monthlyTitle')}
          />
        </TactileCard>

        {/* Weekday Consistency SVG Bar Chart */}
        <TactileCard style={styles.card}>
          <WeekdayBarChart
            data={weekdayData}
            accentColor={palette.cyan}
            title={t('insights.weekdayTitle')}
          />
        </TactileCard>

        {/* Time-of-Day Distribution */}
        <TactileCard style={styles.card}>
          <TimeOfDayChart
            data={timeOfDayData}
            accentColor={palette.accent}
            title={t('insights.timeOfDayTitle')}
          />
        </TactileCard>

        {/* Calm Friction Breakdown */}
        <TactileCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            {t('insights.whyDropTitle')}
          </Text>

          {friction.reasons.length === 0 ? (
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('insights.noFriction')}
            </Text>
          ) : (
            <View style={styles.reasonsStack}>
              {friction.reasons.slice(0, 4).map((r, idx) => {
                const barColor = idx === 0 ? palette.coral : palette.amber;
                return (
                  <View key={r.reason} style={styles.reasonItem}>
                    <View style={styles.reasonTop}>
                      <Text style={[typography.body, { color: palette.textPrimary }]}>
                        {t(`miss.tags.${r.reason}`)}
                      </Text>
                      <Text style={[styles.reasonPct, { color: palette.textSecondary }]}>
                        {r.percent}%
                      </Text>
                    </View>
                    <View style={[styles.reasonTrack, { backgroundColor: palette.recessed }]}>
                      <View
                        style={[
                          styles.reasonFill,
                          {
                            width: `${Math.max(6, r.percent)}%`,
                            backgroundColor: idx < 2 ? barColor : hexToRgba(palette.textSecondary, 0.5),
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {friction.topSuggestion ? (
            <View
              style={[
                styles.suggestionBox,
                {
                  backgroundColor: palette.recessed,
                  borderLeftColor: palette.amber,
                },
              ]}
            >
              <Text style={[typography.bodySmall, styles.suggestionText, { color: palette.textPrimary }]}>
                {t('insights.suggestionText', {
                  title: friction.topSuggestion.habitTitle,
                  drop: friction.topSuggestion.dropPercent,
                  day: dict.weekdaysFull[friction.topSuggestion.isoWeekday - 1] ?? '',
                  reason: t(`miss.tags.${friction.topSuggestion.reason}`),
                  time: friction.topSuggestion.suggestedTimeHhmm,
                })}
              </Text>

              <Pressable
                disabled={suggestionApplied}
                onPress={() => {
                  void handleApplySuggestion();
                }}
                style={[
                  styles.applyBtn,
                  {
                    backgroundColor: suggestionApplied
                      ? palette.active
                      : hexToRgba(palette.amber, 0.16),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.applyText,
                    { color: suggestionApplied ? palette.textSecondary : palette.amber },
                  ]}
                >
                  {suggestionApplied ? t('common.applied') : t('common.apply')}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </TactileCard>

        {/* Quiet Cross-Habit Correlation Rows */}
        {visibleCorrelations.length === 0 ? (
          <TactileCard style={styles.card}>
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('insights.noCorrelations')}
            </Text>
          </TactileCard>
        ) : (
          <TactileCard style={styles.corrListCard}>
            {visibleCorrelations.map((c, idx) => (
              <View
                key={`${c.sourceHabitId}-${c.targetHabitId}`}
                style={[
                  styles.corrRow,
                  idx > 0
                    ? { borderTopWidth: 1, borderTopColor: palette.border }
                    : null,
                ]}
              >
                <Text
                  style={[typography.body, styles.corrLabel, { color: palette.textPrimary }]}
                  numberOfLines={1}
                >
                  {c.sourceTitle} → {c.targetTitle}
                </Text>
                <View style={[styles.corrBadge, { backgroundColor: hexToRgba(palette.accent, 0.14) }]}>
                  <Text style={[styles.corrBadgeText, { color: palette.accent }]}>
                    +{c.deltaPercent}%
                  </Text>
                </View>
              </View>
            ))}
          </TactileCard>
        )}

        {lockedCount > 0 ? (
          <Pressable
            onPress={() => router.push('/modals/paywall')}
            style={[
              styles.lockRow,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Lock size={14} color={palette.amber} />
            <Text style={[typography.bodySmall, { color: palette.textSecondary, flex: 1 }]}>
              {t('insights.proCorrelationsLock')} (+{lockedCount})
            </Text>
            <Text style={[styles.proLabel, { color: palette.amber }]}>Pro</Text>
          </Pressable>
        ) : null}

        {/* Calm Wrapped Story Card Banner */}
        <TactileCard style={styles.wrappedCard}>
          <View style={styles.wrappedLeft}>
            <Text style={[styles.wrappedTitle, { color: palette.textPrimary }]}>
              {t('insights.wrappedTitle', { year: currentYear })}
            </Text>
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('insights.wrappedMeta', { days: report.activeDays, hours: totalHours })}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/modals/share-card')}
            style={[styles.exportBtn, { backgroundColor: hexToRgba(palette.accent, 0.14) }]}
          >
            <Text style={[styles.exportBtnText, { color: palette.accent }]}>
              {t('insights.exportStoryCta')}
            </Text>
          </Pressable>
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
  periodSeg: {
    flexDirection: 'row',
    borderRadius: radii.well,
    padding: 3,
    gap: 2,
  },
  periodTab: {
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  periodLabel: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: 6,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiTile: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 3,
  },
  kpiValue: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 10.5,
    lineHeight: 13,
  },
  card: {
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
  },
  reasonsStack: {
    gap: 10,
  },
  reasonItem: {
    gap: 5,
  },
  reasonTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reasonPct: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  reasonTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  reasonFill: {
    height: '100%',
    borderRadius: 2,
  },
  suggestionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderLeftWidth: 3,
    borderRadius: radii.well,
    padding: 12,
    marginTop: 4,
  },
  suggestionText: {
    flex: 1,
    lineHeight: 17,
  },
  applyBtn: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  applyText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
  },
  corrListCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  corrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 10,
  },
  corrLabel: {
    flex: 1,
  },
  corrBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  corrBadgeText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  proLabel: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
  },
  wrappedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    gap: 10,
  },
  wrappedLeft: {
    flex: 1,
    gap: 2,
  },
  wrappedTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13.5,
  },
  exportBtn: {
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  exportBtnText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
  },
});
