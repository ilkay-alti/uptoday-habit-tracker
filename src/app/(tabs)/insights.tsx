import { router } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MonoText } from '@/components/ui/MonoText';
import { TactileCard } from '@/components/ui/TactileCard';
import {
  computeConsistencyReport,
  computeCrossHabitCorrelations,
  computeFrictionBreakdown,
} from '@/domain/correlationEngine';
import { toDateKey } from '@/domain/dateUtils';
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

  const deltaLabel =
    report.deltaPercent >= 0 ? `+${report.deltaPercent}%` : `${report.deltaPercent}%`;
  const deltaColor = report.deltaPercent >= 0 ? palette.accent : palette.coral;
  const totalHours = Math.round(report.totalMinutesLogged / 60);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
      {/* Header + 30D / 90D / YEAR switcher */}
      <View style={styles.header}>
        <Text style={[typography.display, { color: palette.textPrimary }]}>
          {t('insights.title')}
        </Text>

        <View style={styles.periodRow}>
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
                style={styles.periodTab}
              >
                <MonoText
                  variant="small"
                  style={{ color: active ? palette.textPrimary : palette.textSecondary }}
                >
                  {label}
                </MonoText>
                <View
                  style={[
                    styles.periodUnderline,
                    { backgroundColor: active ? palette.accent : 'transparent' },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Consistency Score + Varied 5-Week Vertical Bar Chart */}
        <TactileCard style={styles.card}>
          <MonoText variant="label" style={{ color: palette.textSecondary }}>
            {periodDays === 365
              ? t('insights.consistencyYearTitle')
              : t('insights.consistencyTitle', { days: periodDays })}
          </MonoText>

          <View style={styles.scoreRow}>
            <MonoText variant="big" style={[styles.scoreBig, { color: palette.textPrimary }]}>
              {report.scorePercent}%
            </MonoText>
            <MonoText variant="medium" style={{ color: deltaColor }}>
              {deltaLabel}
            </MonoText>
          </View>

          <View
            style={[
              styles.chartWell,
              { backgroundColor: palette.recessed, borderColor: palette.borderSubtle },
            ]}
          >
            {report.weeklyBars.map((bar) => {
              const alpha =
                bar.percent >= 85
                  ? 1
                  : bar.percent >= 65
                    ? 0.72
                    : bar.percent >= 40
                      ? 0.48
                      : 0.28;
              return (
                <View key={bar.label} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.max(bar.percent > 0 ? 12 : 4, bar.percent)}%`,
                          backgroundColor:
                            bar.percent > 0
                              ? hexToRgba(palette.accent, alpha)
                              : palette.emptyCell,
                        },
                      ]}
                    />
                  </View>
                  <MonoText variant="small" style={[styles.barLabel, { color: palette.textSecondary }]}>
                    {bar.label} {bar.percent}%
                  </MonoText>
                </View>
              );
            })}
          </View>
        </TactileCard>

        {/* Friction Breakdown + Actionable Suggestion */}
        <TactileCard style={styles.card}>
          <MonoText variant="label" style={{ color: palette.textSecondary }}>
            {t('insights.whyDropTitle')}
          </MonoText>

          {friction.reasons.length === 0 ? (
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('insights.noFriction')}
            </Text>
          ) : (
            <View style={styles.reasonsStack}>
              {friction.reasons.slice(0, 4).map((r, idx) => (
                <View key={r.reason} style={styles.reasonItem}>
                  <View style={styles.reasonTop}>
                    <Text style={[typography.body, { color: palette.textPrimary }]}>
                      {t(`miss.tags.${r.reason}`)}
                    </Text>
                    <MonoText variant="small" style={{ color: palette.textSecondary }}>
                      {r.percent}%
                    </MonoText>
                  </View>
                  <View style={[styles.reasonTrack, { backgroundColor: palette.emptyCell }]}>
                    <View
                      style={[
                        styles.reasonFill,
                        {
                          width: `${Math.max(6, r.percent)}%`,
                          backgroundColor:
                            idx === 0
                              ? palette.textPrimary
                              : hexToRgba(palette.textSecondary, 0.7),
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}

          {friction.topSuggestion ? (
            <View
              style={[
                styles.suggestionBox,
                { backgroundColor: palette.tintAmber, borderColor: palette.amber },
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
                    backgroundColor: suggestionApplied ? palette.surface : palette.amber,
                    borderColor: palette.amber,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.applyText,
                    { color: suggestionApplied ? palette.amber : palette.tintAmber },
                  ]}
                >
                  {suggestionApplied ? t('common.applied') : t('common.apply')}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </TactileCard>

        {/* Cross-Habit Correlations */}
        {visibleCorrelations.length === 0 ? (
          <TactileCard style={styles.card}>
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('insights.noCorrelations')}
            </Text>
          </TactileCard>
        ) : (
          visibleCorrelations.map((c) => (
            <TactileCard key={`${c.sourceHabitId}-${c.targetHabitId}`} style={styles.corrCard}>
              <View style={styles.corrPills}>
                <View
                  style={[
                    styles.corrPill,
                    { backgroundColor: palette.recessed, borderColor: palette.border },
                  ]}
                >
                  <Text
                    style={[styles.corrPillText, { color: palette.textPrimary }]}
                    numberOfLines={1}
                  >
                    {c.sourceTitle}
                  </Text>
                </View>
                <MonoText variant="small" style={{ color: palette.textSecondary }}>
                  →
                </MonoText>
                <View
                  style={[
                    styles.corrPill,
                    { backgroundColor: palette.recessed, borderColor: palette.border },
                  ]}
                >
                  <Text
                    style={[styles.corrPillText, { color: palette.textPrimary }]}
                    numberOfLines={1}
                  >
                    {c.targetTitle}
                  </Text>
                </View>
              </View>
              <MonoText variant="medium" style={{ color: palette.accent }}>
                +{c.deltaPercent}%
              </MonoText>
            </TactileCard>
          ))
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
            <MonoText variant="small" style={{ color: palette.amber }}>
              PRO
            </MonoText>
          </Pressable>
        ) : null}

        {/* Wrapped Story Card Banner */}
        <TactileCard style={styles.wrappedCard}>
          <View style={styles.wrappedLeft}>
            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('insights.wrappedTitle', { year: currentYear })}
            </MonoText>
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('insights.wrappedMeta', { days: report.activeDays, hours: totalHours })}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/modals/share-card')}
            style={[
              styles.exportBtn,
              {
                backgroundColor: hexToRgba(palette.accent, 0.1),
                borderColor: hexToRgba(palette.accent, 0.5),
              },
            ]}
          >
            <MonoText variant="small" style={{ color: palette.accent }}>
              {t('insights.exportStoryCta')}
            </MonoText>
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
  periodRow: {
    flexDirection: 'row',
    gap: 16,
  },
  periodTab: {
    alignItems: 'center',
    gap: 5,
  },
  periodUnderline: {
    height: 2,
    width: '100%',
    borderRadius: 1,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  card: {
    padding: 15,
    gap: 12,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  scoreBig: {
    fontSize: 30,
    lineHeight: 34,
  },
  chartWell: {
    borderWidth: 1,
    borderRadius: radii.well,
    padding: 12,
    height: 128,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 4,
  },
  barLabel: {
    fontSize: 9.5,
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
    borderWidth: 1,
    borderRadius: radii.well,
    padding: 12,
    marginTop: 4,
  },
  suggestionText: {
    flex: 1,
    lineHeight: 17,
  },
  applyBtn: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  applyText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 12,
  },
  corrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 13,
    gap: 8,
  },
  corrPills: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  corrPill: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 9,
    paddingVertical: 5,
    maxWidth: '42%',
  },
  corrPillText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  wrappedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 10,
  },
  wrappedLeft: {
    flex: 1,
    gap: 3,
  },
  exportBtn: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
});
