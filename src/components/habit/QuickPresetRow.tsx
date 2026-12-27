import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Habit } from '@/data/types';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, radii } from '@/theme/tokens';
import { formatPresetLabel } from './formatters';

interface QuickPresetRowProps {
  habit: Habit;
}

export const QuickPresetRow = memo(function QuickPresetRow({ habit }: QuickPresetRowProps) {
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const incrementBy = useHabitStore((s) => s.incrementBy);
  const presets = habit.presets.length > 0 ? habit.presets.slice(0, 3) : [0.25, 0.5, 1];

  return (
    <View style={styles.row}>
      {presets.map((val, idx) => (
        <Pressable
          key={`${habit.id}-preset-${idx}`}
          onPress={() => {
            void incrementBy(habit.id, val);
          }}
          style={({ pressed }) => [
            styles.chip,
            {
              backgroundColor: palette.recessed,
              borderColor: palette.border,
            },
            pressed && { backgroundColor: palette.active },
          ]}
        >
          <Text style={[styles.label, { color: habit.color }]}>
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
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
