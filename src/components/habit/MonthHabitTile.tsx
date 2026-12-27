import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getContrastInk } from '@/components/habit/templateHelpers';
import { computeTileVisualState } from '@/components/heatmap/TileHeatmap';
import { HabitIconBadge } from '@/components/ui/HabitIconBadge';
import type { Habit, HabitLog } from '@/data/types';
import { getMonthMatrix } from '@/domain/dateUtils';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii } from '@/theme/tokens';

interface MonthHabitTileProps {
  habit: Habit;
  logs: readonly HabitLog[];
  todayKey: string;
}

export const MonthHabitTile = memo(function MonthHabitTile({
  habit,
  logs,
  todayKey,
}: MonthHabitTileProps) {
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const toggleBinary = useHabitStore((s) => s.toggleBinary);
  const incrementBy = useHabitStore((s) => s.incrementBy);

  const now = useMemo(() => new Date(), []);
  const weeks = useMemo(
    () => getMonthMatrix(now.getFullYear(), now.getMonth(), todayKey, weekStartsOn),
    [now, todayKey, weekStartsOn]
  );

  const logByDate = useMemo(() => {
    const map = new Map<string, HabitLog>();
    for (const l of logs) map.set(l.date, l);
    return map;
  }, [logs]);

  const isCompleted = logByDate.get(todayKey)?.status === 'DONE';

  const handleCheck = () => {
    if (habit.trackingMode === 'BINARY') {
      void toggleBinary(habit.id, todayKey);
      return;
    }
    void incrementBy(habit.id, habit.quickStep || 1, todayKey);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
          style={styles.titleRow}
        >
          <HabitIconBadge
            iconKind={habit.iconKind}
            iconValue={habit.iconValue}
            color={habit.color}
            size={13}
            boxed
          />
          <Text
            style={[styles.title, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {habit.title}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleCheck}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Complete ${habit.title}`}
          style={[
            styles.dotBtn,
            {
              backgroundColor: isCompleted ? habit.color : hexToRgba(habit.color, 0.16),
            },
          ]}
        >
          <Check
            size={12}
            color={isCompleted ? getContrastInk(habit.color) : habit.color}
            strokeWidth={2.6}
          />
        </Pressable>
      </View>

      <Pressable
        onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
        style={styles.matrix}
      >
        {weeks.map((week, wIdx) => (
          <View key={`wk-${wIdx}`} style={styles.weekRow}>
            {week.map((day) => {
              if (!day.inCurrentMonth) {
                return <View key={day.date} style={styles.tileSpacer} />;
              }
              const st = computeTileVisualState(habit, logByDate.get(day.date));
              return (
                <View
                  key={day.date}
                  style={[
                    styles.tile,
                    {
                      backgroundColor: day.isFuture
                        ? hexToRgba(habit.color, 0.06)
                        : st.kind === 'GRACE'
                          ? hexToRgba(palette.amber, st.opacity)
                          : hexToRgba(habit.color, st.opacity),
                      borderColor:
                        st.kind === 'FROZEN'
                          ? palette.amber
                          : day.isToday
                            ? palette.textPrimary
                            : 'transparent',
                      borderWidth: st.kind === 'FROZEN' || day.isToday ? 1 : 0,
                    },
                  ]}
                />
              );
            })}
          </View>
        ))}
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: radii.card,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    flex: 1,
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  dotBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matrix: {
    gap: 3.5,
    alignItems: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    gap: 3.5,
  },
  tile: {
    width: 11,
    height: 11,
    borderRadius: 2.5,
  },
  tileSpacer: {
    width: 11,
    height: 11,
  },
});
