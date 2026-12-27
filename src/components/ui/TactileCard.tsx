import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { radii, spacing } from '@/theme/tokens';

interface TactileCardProps {
  children: ReactNode;
  variant?: 'card' | 'recessed';
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  borderColor?: string;
}

export const TactileCard = memo(function TactileCard({
  children,
  variant = 'card',
  padded = true,
  style,
  borderColor,
}: TactileCardProps) {
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const isRecessed = variant === 'recessed';

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: isRecessed ? palette.recessed : palette.surface,
          borderColor: borderColor ?? (isRecessed ? 'transparent' : palette.border),
          borderWidth: borderColor || !isRecessed ? 1 : 0,
          borderRadius: isRecessed ? radii.well : radii.card,
        },
        padded && (isRecessed ? styles.recessedPad : styles.cardPad),
        style,
      ]}
    >
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  cardPad: {
    padding: spacing.md,
  },
  recessedPad: {
    padding: spacing.xs + 2,
  },
});
