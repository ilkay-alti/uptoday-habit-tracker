import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Habit } from '@/data/types';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii } from '@/theme/tokens';
import { formatPresetLabel } from './formatters';

interface QuitQuickLogRowProps {
  habit: Habit;
}

export const QuitQuickLogRow = memo(function QuitQuickLogRow({ habit }: QuitQuickLogRowProps) {
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const incrementBy = useHabitStore((s) => s.incrementBy);
  const steps =
    habit.presets.length > 0
      ? habit.presets.slice(0, 3)
      : habit.trackingMode === 'DURATION'
        ? [5, 15]
        : [habit.quickStep || 1];

  return (
    <View style={styles.row}>
      {steps.map((val, idx) => (
        <Pressable
          key={`${habit.id}-quit-${idx}`}
          onPress={() => {
            void incrementBy(habit.id, val);
          }}
          style={({ pressed }) => [
            styles.chip,
            {
              backgroundColor: pressed
                ? hexToRgba(palette.coral, 0.2)
                : hexToRgba(palette.coral, 0.08),
              borderColor: hexToRgba(palette.coral, 0.34),
            },
          ]}
        >
          <Text style={[styles.label, { color: palette.coral }]}>
            {formatPresetLabel(val, habit.unit, habit.decimalPrecision)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 11,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
