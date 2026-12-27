import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { radii } from '@/theme/tokens';

interface HairlineSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  activeColor?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export const HairlineSwitch = memo(function HairlineSwitch({
  value,
  onValueChange,
  activeColor,
  disabled = false,
  accessibilityLabel,
}: HairlineSwitchProps) {
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const fill = activeColor ?? palette.accent;

  return (
    <Pressable
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={[
        styles.track,
        {
          backgroundColor: value ? fill : palette.recessed,
          borderColor: value ? fill : palette.border,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.thumb,
          {
            backgroundColor: value ? palette.onAccent : palette.textSecondary,
            transform: [{ translateX: value ? 18 : 0 }],
          },
        ]}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  track: {
    width: 40,
    height: 22,
    borderRadius: radii.well,
    borderWidth: 1,
    padding: 2,
    justifyContent: 'center',
  },
  thumb: {
    width: 16,
    height: 16,
    borderRadius: 4,
  },
});
