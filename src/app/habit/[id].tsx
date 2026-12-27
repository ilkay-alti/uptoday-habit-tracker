import { router, useLocalSearchParams } from 'expo-router';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Share2,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MonthlyBarChart } from '@/components/charts/MonthlyBarChart';
import { formatNumber } from '@/components/habit/formatters';
import { computeTileVisualState, TileHeatmap } from '@/components/heatmap/TileHeatmap';
import { MonoText } from '@/components/ui/MonoText';
import { TactileCard } from '@/components/ui/TactileCard';
import type { HabitLog } from '@/data/types';
import { computeMonthlyCompletions } from '@/domain/chartAnalytics';
import { getMonthMatrix, parseDateKey, toDateKey } from '@/domain/dateUtils';
import { calculateHabitTelemetry } from '@/domain/streakEngine';
import { useI18n } from '@/i18n';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';

export default function HabitDetailScreen() {
  const { t, dict } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const partialCounts = useSettingsStore((s) => s.partialCountsForStreak);
  const { id } = useLocalSearchParams<{ id: string }>();

  const habits = useHabitStore((s) => s.habits);
  const archivedHabits = useHabitStore((s) => s.archivedHabits);
  const allLogs = useHabitStore((s) => s.logs);
  const logValue = useHabitStore((s) => s.logValue);
  const applyFreeze = useHabitStore((s) => s.applyFreeze);
  const archiveHabit = useHabitStore((s) => s.archiveHabit);
  const deleteHabit = useHabitStore((s) => s.deleteHabit);
  const freezeTokens = useGamificationStore((s) => s.freezeTokens);

  const habit = useMemo(
    () => [...habits, ...archivedHabits].find((h) => h.id === id) ?? null,
    [archivedHabits, habits, id]
  );

  const habitLogs = useMemo(
    () =>
      allLogs
        .filter((l) => l.habitId === id)
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [allLogs, id]
  );

  const logByDate = useMemo(() => {
    const map = new Map<string, HabitLog>();
    for (const l of habitLogs) {
      map.set(l.date, l);
    }
    return map;
  }, [habitLogs]);

  const now = useMemo(() => new Date(), []);
  const todayKey = toDateKey(now);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [menuOpen, setMenuOpen] = useState(false);

  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editNote, setEditNote] = useState('');

  const telemetry = useMemo(
    () =>
      habit
        ? calculateHabitTelemetry(habit, habitLogs, todayKey, {
            partialCountsForStreak: partialCounts,
          })
        : null,
    [habit, habitLogs, partialCounts, todayKey]
  );

  const calendarWeeks = useMemo(
    () => getMonthMatrix(viewYear, viewMonth, todayKey, weekStartsOn),
    [todayKey, viewMonth, viewYear, weekStartsOn]
  );

  const monthlyData = useMemo(
    () => computeMonthlyCompletions(habitLogs, viewYear, habit?.id),
    [habit?.id, habitLogs, viewYear]
  );

  if (!habit || !telemetry) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <ChevronLeft size={18} color={palette.textPrimary} />
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const totalFormatted = (() => {
    if (habit.type === 'QUIT' && habit.moneySavedPerDay && habit.moneySavedPerDay > 0) {
      return `₺${Math.round(telemetry.completedDays * habit.moneySavedPerDay)}`;
    }
    if (habit.trackingMode === 'DURATION' && habit.type === 'BUILD') {
      const hrs = Math.round(telemetry.totalValue / 60);
      return t('common.hoursShort', { count: hrs });
    }
    if (habit.trackingMode === 'BINARY') {
      return String(telemetry.completedDays);
    }
    return `${formatNumber(telemetry.totalValue, habit.decimalPrecision)}${habit.unit ? habit.unit : ''}`;
  })();

  const weekdayHeaders =
    weekStartsOn === 1
      ? dict.weekdaysNarrow
      : [dict.weekdaysNarrow[6], ...dict.weekdaysNarrow.slice(0, 6)];

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const openDayEditor = (dateKey: string) => {
    const existing = logByDate.get(dateKey);
    setEditingDate(dateKey);
    setEditValue(
      existing && existing.status !== 'FROZEN'
        ? String(existing.value)
        : String(habit.type === 'QUIT' && habit.quitSubmode === 'ABSTAIN' ? 0 : habit.targetValue)
    );
    setEditNote(existing?.note ?? '');
  };

  const handleSaveDay = async () => {
    if (!editingDate) return;
    const numeric = Number(editValue.replace(',', '.'));
    const safe = Number.isNaN(numeric) ? 0 : Math.max(0, numeric);
    await logValue(habit.id, editingDate, safe, editNote);
    setEditingDate(null);
  };

  const handleQuickFreeze = async (dateKey: string) => {
    if (freezeTokens <= 0) {
      Alert.alert(t('miss.noTokens'), '', [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('tabs.vault'), onPress: () => router.push('/(tabs)/vault') },
      ]);
      return;
    }
    await applyFreeze(habit.id, dateKey);
  };

  const handleDelete = () => {
    setMenuOpen(false);
    Alert.alert(t('detail.confirmDeleteTitle'), t('detail.confirmDeleteBody'), [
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

  const formatLogValue = (log: HabitLog) => {
    if (habit.trackingMode === 'BINARY') {
      return log.status === 'DONE' ? '1/1' : '0/1';
    }
    const u = habit.unit === 'min' ? 'm' : (habit.unit ?? '');
    return `${formatNumber(log.value, habit.decimalPrecision)}/${formatNumber(habit.targetValue, habit.decimalPrecision)}${u}`;
  };

  const formatShortDate = (dateKey: string) => {
    const dt = parseDateKey(dateKey);
    return `${dict.monthsShort[dt.getMonth()] ?? ''} ${dt.getDate()}`;
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.leftHeader}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <ChevronLeft size={18} color={palette.textPrimary} />
          </Pressable>
          <Text
            style={[typography.title, styles.headerTitle, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {habit.title}
          </Text>
        </View>

        <View style={styles.rightBtns}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/modals/share-card', params: { habitId: habit.id } })
            }
            style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Share2 size={15} color={palette.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/modals/create-habit', params: { editId: habit.id } })
            }
            style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Pencil size={15} color={palette.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => setMenuOpen(true)}
            style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <MoreHorizontal size={16} color={palette.textPrimary} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Clean 4-Tile KPI Strip */}
        <View style={styles.telemetryRow}>
          <TactileCard style={styles.telTile}>
            <MonoText variant="big" style={{ color: habit.color, fontSize: 20 }}>
              {t('common.daysShort', { count: telemetry.currentStreak })}
            </MonoText>
            <Text style={[styles.telLabel, { color: palette.textSecondary }]}>
              {t('detail.streak')}
            </Text>
          </TactileCard>
          <TactileCard style={styles.telTile}>
            <MonoText variant="big" style={{ color: palette.textPrimary, fontSize: 20 }}>
              {t('common.daysShort', { count: telemetry.bestStreak })}
            </MonoText>
            <Text style={[styles.telLabel, { color: palette.textSecondary }]}>
              {t('detail.best')}
            </Text>
          </TactileCard>
          <TactileCard style={styles.telTile}>
            <MonoText variant="big" style={{ color: palette.textPrimary, fontSize: 20 }}>
              {telemetry.rate30d}%
            </MonoText>
            <Text style={[styles.telLabel, { color: palette.textSecondary }]}>
              {t('detail.rate30d')}
            </Text>
          </TactileCard>
          <TactileCard style={styles.telTile}>
            <MonoText variant="big" style={{ color: palette.textPrimary, fontSize: 20 }} numberOfLines={1}>
              {totalFormatted}
            </MonoText>
            <Text style={[styles.telLabel, { color: palette.textSecondary }]}>
              {t('detail.total')}
            </Text>
          </TactileCard>
        </View>

        {/* Full-Year 52-Week Delicate Tile Heatmap */}
        <TactileCard style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              {t('detail.yearMatrix', { year: viewYear })}
            </Text>
            <Text style={[styles.metaText, { color: palette.textSecondary }]}>
              {t('detail.matrixMeta', { count: telemetry.frozenCount })}
            </Text>
          </View>
          <TileHeatmap
            habit={habit}
            logs={habitLogs}
            todayKey={todayKey}
            variant="year"
            weekCount={52}
            showMonthLabels
            scrollable
            onPressCell={(dk, isFuture) => {
              if (!isFuture) openDayEditor(dk);
            }}
          />
        </TactileCard>

        {/* Single-Habit Monthly Bar Chart */}
        <TactileCard style={styles.card}>
          <MonthlyBarChart
            data={monthlyData}
            accentColor={habit.color}
            title={t('insights.monthlyTitle')}
          />
        </TactileCard>

        {/* Calm Interactive Monthly Calendar */}
        <TactileCard style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.calHeaderLeft}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                {dict.monthsShort[viewMonth]} {viewYear}
              </Text>
              <Pressable
                onPress={() => shiftMonth(-1)}
                style={[styles.arrowBtn, { backgroundColor: palette.recessed }]}
              >
                <ChevronLeft size={14} color={palette.textSecondary} />
              </Pressable>
              <Pressable
                onPress={() => shiftMonth(1)}
                style={[styles.arrowBtn, { backgroundColor: palette.recessed }]}
              >
                <ChevronRight size={14} color={palette.textSecondary} />
              </Pressable>
            </View>
            <Text style={[styles.metaText, { color: palette.textMuted }]}>
              {t('detail.tapDay')}
            </Text>
          </View>

          <View style={styles.weekRow}>
            {weekdayHeaders.map((wd, idx) => (
              <Text
                key={`wd-${idx}`}
                style={[styles.weekCell, { color: palette.textSecondary }]}
              >
                {wd}
              </Text>
            ))}
          </View>

          <View style={styles.calBody}>
            {calendarWeeks.map((week, wIdx) => (
              <View key={`wk-${wIdx}`} style={styles.calRow}>
                {week.map((day) => {
                  if (!day.inCurrentMonth) {
                    return <View key={day.date} style={styles.daySpacer} />;
                  }
                  const log = logByDate.get(day.date);
                  const tile = computeTileVisualState(habit, log);
                  const isFrozen = tile.kind === 'FROZEN';
                  const isGrace = tile.kind === 'GRACE';
                  const isMissedReason = tile.kind === 'MISSED_REASON';

                  const bg = day.isFuture
                    ? 'transparent'
                    : isGrace
                      ? hexToRgba(palette.amber, 0.28)
                      : tile.kind === 'LIT'
                        ? hexToRgba(habit.color, Math.min(0.82, tile.opacity * 0.72))
                        : hexToRgba(habit.color, 0.08);

                  const borderColor = day.isToday
                    ? palette.textPrimary
                    : isFrozen
                      ? palette.amber
                      : 'transparent';

                  return (
                    <Pressable
                      key={day.date}
                      disabled={day.isFuture}
                      onPress={() => openDayEditor(day.date)}
                      style={[
                        styles.dayCell,
                        {
                          backgroundColor: bg,
                          borderColor,
                          borderWidth: day.isToday ? 1.5 : isFrozen ? 1 : 0,
                          opacity: day.isFuture ? 0.35 : 1,
                        },
                      ]}
                    >
                      <MonoText
                        variant="small"
                        style={{
                          color:
                            tile.shade === 4
                              ? '#FFFFFF'
                              : isFrozen
                                ? palette.amber
                                : palette.textPrimary,
                        }}
                      >
                        {day.dayNumber}
                      </MonoText>
                      {isMissedReason ? (
                        <View style={[styles.missDot, { backgroundColor: palette.coral }]} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </TactileCard>

        {/* Daily Logs & Friction Notes */}
        <TactileCard style={styles.card}>
          <MonoText variant="label" style={{ color: palette.textSecondary }}>
            {t('detail.dailyLogsTitle')}
          </MonoText>

          {habitLogs.length === 0 ? (
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('detail.noLogs')}
            </Text>
          ) : (
            habitLogs.slice(0, 25).map((log) => {
              const statusColor =
                log.status === 'DONE'
                  ? habit.color
                  : log.status === 'PARTIAL'
                    ? palette.accent
                    : log.status === 'FROZEN' || log.status === 'GRACE'
                      ? palette.amber
                      : palette.coral;

              const statusText =
                log.status === 'DONE'
                  ? t('detail.statusDone')
                  : log.status === 'PARTIAL'
                    ? t('detail.statusPartial')
                    : log.status === 'FROZEN'
                      ? t('detail.statusFrozen')
                      : log.status === 'GRACE'
                        ? t('detail.statusGrace')
                        : t('detail.statusMissed');

              return (
                <Pressable
                  key={log.id}
                  onPress={() => openDayEditor(log.date)}
                  style={[
                    styles.logWell,
                    { backgroundColor: palette.recessed, borderColor: palette.borderSubtle },
                  ]}
                >
                  <View style={styles.logTop}>
                    <MonoText variant="small" style={{ color: palette.textPrimary }}>
                      {formatShortDate(log.date)} · {formatLogValue(log)}
                    </MonoText>
                    <MonoText
                      variant="label"
                      style={{ color: statusColor, fontSize: 10, letterSpacing: 0.4 }}
                      numberOfLines={1}
                    >
                      {statusText}
                    </MonoText>
                  </View>

                  {log.note ? (
                    <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                      {log.note}
                    </Text>
                  ) : null}

                  {log.status === 'MISSED' ? (
                    <View style={styles.logBadges}>
                      {log.missReason ? (
                        <View
                          style={[
                            styles.reasonChip,
                            {
                              backgroundColor: hexToRgba(palette.coral, 0.1),
                              borderColor: hexToRgba(palette.coral, 0.5),
                            },
                          ]}
                        >
                          <MonoText variant="small" style={{ color: palette.coral, fontSize: 10.5 }}>
                            {t(`miss.tags.${log.missReason}`)}
                          </MonoText>
                        </View>
                      ) : null}
                      <Pressable
                        onPress={() => {
                          void handleQuickFreeze(log.date);
                        }}
                        style={[
                          styles.freezeBtn,
                          {
                            backgroundColor: hexToRgba(palette.amber, 0.1),
                            borderColor: palette.amber,
                          },
                        ]}
                      >
                        <MonoText variant="small" style={{ color: palette.amber, fontSize: 10.5 }}>
                          {t('detail.applyFreeze')}
                        </MonoText>
                      </Pressable>
                    </View>
                  ) : null}
                </Pressable>
              );
            })
          )}
        </TactileCard>
      </ScrollView>

      {/* Overflow Menu */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <View
            style={[
              styles.menuSheet,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                void archiveHabit(habit.id, !habit.archived).then(() => router.back());
              }}
              style={styles.menuItem}
            >
              {habit.archived ? (
                <RotateCcw size={16} color={palette.textPrimary} />
              ) : (
                <Archive size={16} color={palette.textPrimary} />
              )}
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {habit.archived ? t('common.unarchive') : t('common.archive')}
              </Text>
            </Pressable>

            <View style={{ height: 1, backgroundColor: palette.borderSubtle }} />

            <Pressable onPress={handleDelete} style={styles.menuItem}>
              <Trash2 size={16} color={palette.coral} />
              <Text style={[typography.body, { color: palette.coral }]}>
                {t('common.delete')}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Retroactive Day Log Editor Modal */}
      <Modal
        visible={editingDate !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingDate(null)}
      >
        <Pressable style={styles.centerBackdrop} onPress={() => setEditingDate(null)}>
          <Pressable
            style={[
              styles.editorCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.cardHeader}>
              <Text style={[typography.heading, { color: palette.textPrimary }]}>
                {t('detail.editValueTitle')}
              </Text>
              <MonoText variant="small" style={{ color: palette.textSecondary }}>
                {editingDate ? formatShortDate(editingDate) : ''}
              </MonoText>
            </View>

            <TextInput
              value={editValue}
              onChangeText={setEditValue}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={palette.textSecondary}
              style={[
                styles.monoInput,
                {
                  backgroundColor: palette.recessed,
                  borderColor: palette.border,
                  color: palette.textPrimary,
                },
              ]}
            />

            <TextInput
              value={editNote}
              onChangeText={setEditNote}
              placeholder={t('miss.notePlaceholder')}
              placeholderTextColor={palette.textSecondary}
              style={[
                styles.noteInput,
                {
                  backgroundColor: palette.recessed,
                  borderColor: palette.border,
                  color: palette.textPrimary,
                },
              ]}
            />

            {editingDate ? (
              <Pressable
                onPress={() => {
                  const targetDate = editingDate;
                  setEditingDate(null);
                  router.push({
                    pathname: '/modals/miss-reason',
                    params: { habitId: habit.id, date: targetDate },
                  });
                }}
                style={[
                  styles.missLink,
                  { backgroundColor: hexToRgba(palette.amber, 0.08), borderColor: palette.amber },
                ]}
              >
                <MonoText variant="small" style={{ color: palette.amber }}>
                  {t('miss.tags.TIRED')} / {t('detail.applyFreeze')}
                </MonoText>
              </Pressable>
            ) : null}

            <View style={styles.editorActions}>
              <Pressable
                onPress={() => setEditingDate(null)}
                style={[styles.editorBtn, { backgroundColor: palette.recessed, borderColor: palette.border }]}
              >
                <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void handleSaveDay();
                }}
                style={[styles.editorBtn, { backgroundColor: habit.color, borderColor: habit.color }]}
              >
                <Text style={[typography.bodySmall, { color: palette.onAccent }]}>
                  {t('common.save')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    gap: 10,
  },
  leftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerTitle: {
    flexShrink: 1,
  },
  rightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconBtn: {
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
  telemetryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  telTile: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 3,
  },
  telLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 10.5,
  },
  card: {
    padding: 15,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
  },
  metaText: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11.5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  calHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrowBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
  },
  weekCell: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11,
  },
  calBody: {
    gap: 6,
  },
  calRow: {
    flexDirection: 'row',
    gap: 6,
  },
  daySpacer: {
    flex: 1,
    height: 36,
  },
  dayCell: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  logWell: {
    borderWidth: 1,
    borderRadius: radii.well,
    padding: 11,
    gap: 6,
  },
  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  logBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  reasonChip: {
    borderWidth: 1,
    borderRadius: radii.well - 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  freezeBtn: {
    borderWidth: 1,
    borderRadius: radii.well - 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
    padding: spacing.md,
  },
  menuSheet: {
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 15,
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  editorCard: {
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: 10,
  },
  monoInput: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13.5,
  },
  missLink: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 9,
    alignItems: 'center',
  },
  editorActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editorBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
