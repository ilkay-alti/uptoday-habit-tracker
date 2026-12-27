import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Habit } from '@/data/types';
import { useHabitStore } from '@/stores/useHabitStore';
import { fontFamilies, hexToRgba } from '@/theme/tokens';
import { formatPresetLabel } from './formatters';

interface QuickPresetRowProps {
  habit: Habit;
}

export const QuickPresetRow = memo(function QuickPresetRow({ habit }: QuickPresetRowProps) {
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
              backgroundColor: hexToRgba(habit.color, pressed ? 0.2 : 0.12),
            },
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
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});
