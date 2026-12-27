import { Check, Pause, Play, Plus } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba } from '@/theme/tokens';

export type RadialCenterMode = 'check' | 'plus' | 'play' | 'pause' | 'text';

interface RadialRingButtonProps {
  progress: number;
  color: string;
  size?: number;
  isCompleted?: boolean;
  centerMode: RadialCenterMode;
  centerText?: string;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
}

export const RadialRingButton = memo(function RadialRingButton({
  progress,
  color,
  size = 40,
  isCompleted = false,
  centerMode,
  centerText,
  onPress,
  onLongPress,
  accessibilityLabel,
}: RadialRingButtonProps) {
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const scale = useSharedValue(1);

  const clamped = Math.max(0, Math.min(1, progress));
  const strokeWidth = 1.75;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const center = size / 2;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.88, { damping: 14, stiffness: 380 }),
      withSpring(1.05, { damping: 11, stiffness: 320 }),
      withSpring(1)
    );
    onPress();
  };

  const renderCenter = () => {
    if (centerMode === 'text' && centerText) {
      return (
        <Text
          style={[
            styles.centerText,
            { color: isCompleted ? palette.textPrimary : color },
          ]}
          numberOfLines={1}
        >
          {centerText}
        </Text>
      );
    }
    if (centerMode === 'pause') {
      return <Pause size={14} color={palette.textPrimary} fill={palette.textPrimary} />;
    }
    if (centerMode === 'play') {
      return <Play size={14} color={color} fill={color} style={{ marginLeft: 1 }} />;
    }
    if (centerMode === 'plus') {
      return <Plus size={16} color={palette.textPrimary} strokeWidth={2.2} />;
    }
    return (
      <Check
        size={16}
        color={isCompleted ? palette.textPrimary : palette.textSecondary}
        strokeWidth={2.3}
      />
    );
  };

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={handlePress}
        onLongPress={onLongPress}
        delayLongPress={320}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: isCompleted ? hexToRgba(color, 0.12) : palette.recessed,
          },
        ]}
      >
        <Svg
          width={size}
          height={size}
          style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-90deg' }] }]}
        >
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={palette.border}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {clamped > 0 ? (
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          ) : null}
        </Svg>
        <View style={styles.center}>{renderCenter()}</View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
});
