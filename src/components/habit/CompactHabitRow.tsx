import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { computeTileVisualState } from '@/components/heatmap/TileHeatmap';
import { HabitIconBadge } from '@/components/ui/HabitIconBadge';
import { RadialRingButton } from '@/components/ui/RadialRingButton';
import type { Habit, HabitLog } from '@/data/types';
import { addDaysKey } from '@/domain/dateUtils';
import { calculateHabitTelemetry } from '@/domain/streakEngine';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba } from '@/theme/tokens';

interface CompactHabitRowProps {
  habit: Habit;
  logs: readonly HabitLog[];
  todayKey: string;
}

export const CompactHabitRow = memo(function CompactHabitRow({
  habit,
  logs,
  todayKey,
}: CompactHabitRowProps) {
  const { t } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const partialCounts = useSettingsStore((s) => s.partialCountsForStreak);
  const toggleBinary = useHabitStore((s) => s.toggleBinary);
  const incrementBy = useHabitStore((s) => s.incrementBy);
  const startTimer = useHabitStore((s) => s.startTimer);

  const logByDate = useMemo(() => {
    const map = new Map<string, HabitLog>();
    for (const l of logs) map.set(l.date, l);
    return map;
  }, [logs]);

  const last5Days = useMemo(
    () => [4, 3, 2, 1, 0].map((offset) => addDaysKey(todayKey, -offset)),
    [todayKey]
  );

  const todayLog = logByDate.get(todayKey);
  const todayVal = todayLog && todayLog.status !== 'FROZEN' ? todayLog.value : 0;
  const isCompleted = todayLog?.status === 'DONE';
  const progress =
    habit.targetValue > 0 ? Math.min(1, todayVal / habit.targetValue) : isCompleted ? 1 : 0;

  const telemetry = useMemo(
    () =>
      calculateHabitTelemetry(habit, logs, todayKey, {
        partialCountsForStreak: partialCounts,
      }),
    [habit, logs, partialCounts, todayKey]
  );

  const handleQuickAction = () => {
    if (habit.type === 'BUILD' && habit.trackingMode === 'DURATION') {
      startTimer(habit.id);
      router.push({ pathname: '/habit/[id]', params: { id: habit.id } });
      return;
    }
    if (habit.trackingMode === 'BINARY') {
      void toggleBinary(habit.id, todayKey);
      return;
    }
    void incrementBy(habit.id, habit.quickStep || 1, todayKey);
  };

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
        },
      ]}
    >
      <Pressable
        onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
        style={styles.left}
      >
        <HabitIconBadge
          iconKind={habit.iconKind}
          iconValue={habit.iconValue}
          color={habit.color}
          size={16}
          boxed
        />
        <View style={styles.textWrap}>
          <Text
            style={[styles.title, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {habit.title}
          </Text>
          <Text
            style={[styles.sub, { color: palette.textSecondary }]}
            numberOfLines={1}
          >
            {t('home.streakDays', { count: telemetry.currentStreak })}
          </Text>
        </View>
      </Pressable>

      <View style={styles.miniStrip}>
        {last5Days.map((dk, idx) => {
          const st = computeTileVisualState(habit, logByDate.get(dk));
          const isToday = idx === 4;
          return (
            <View
              key={dk}
              style={[
                styles.miniTile,
                {
                  backgroundColor:
                    st.kind === 'GRACE'
                      ? hexToRgba(palette.amber, st.opacity)
                      : hexToRgba(habit.color, st.opacity),
                  borderColor:
                    st.kind === 'FROZEN'
                      ? palette.amber
                      : isToday
                        ? palette.textPrimary
                        : 'transparent',
                  borderWidth: st.kind === 'FROZEN' || isToday ? 1 : 0,
                },
              ]}
            />
          );
        })}
      </View>

      <RadialRingButton
        progress={progress}
        color={habit.color}
        size={32}
        isCompleted={isCompleted}
        centerMode={
          isCompleted
            ? 'check'
            : habit.trackingMode === 'BINARY'
              ? 'check'
              : 'plus'
        }
        onPress={handleQuickAction}
        accessibilityLabel={habit.title}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 10,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textWrap: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    lineHeight: 18,
  },
  sub: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11.5,
    lineHeight: 14,
    fontVariant: ['tabular-nums'],
  },
  miniStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniTile: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
});
