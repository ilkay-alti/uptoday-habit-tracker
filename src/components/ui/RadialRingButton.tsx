import { Check, Pause, Play, Plus } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';
import { getContrastInk } from '@/components/habit/templateHelpers';
import { fontFamilies, hexToRgba, radii } from '@/theme/tokens';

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
  size = 36,
  isCompleted = false,
  centerMode,
  centerText,
  onPress,
  onLongPress,
  accessibilityLabel,
}: RadialRingButtonProps) {
  const scale = useSharedValue(1);
  const clamped = Math.max(0, Math.min(1, progress));
  const showPartialRing = !isCompleted && clamped > 0 && clamped < 1;

  const strokeWidth = 2;
  const inset = strokeWidth / 2;
  const rectSide = size - strokeWidth;
  const rx = Math.max(4, radii.well - inset);
  const perimeter = 4 * (rectSide - 2 * rx) + 2 * Math.PI * rx;
  const dashOffset = perimeter * (1 - clamped);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.9, { damping: 15, stiffness: 400 }),
      withSpring(1.04, { damping: 12, stiffness: 320 }),
      withSpring(1)
    );
    onPress();
  };

  const iconColor = isCompleted ? getContrastInk(color) : color;

  const renderCenter = () => {
    if (centerMode === 'text' && centerText) {
      return (
        <Text
          style={[styles.centerText, { color: iconColor }]}
          numberOfLines={1}
        >
          {centerText}
        </Text>
      );
    }
    if (centerMode === 'pause') {
      return <Pause size={14} color={iconColor} fill={iconColor} />;
    }
    if (centerMode === 'play') {
      return <Play size={14} color={iconColor} fill={iconColor} style={{ marginLeft: 1 }} />;
    }
    if (centerMode === 'plus') {
      return <Plus size={17} color={iconColor} strokeWidth={2.3} />;
    }
    return <Check size={16} color={iconColor} strokeWidth={2.5} />;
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
            borderRadius: radii.well,
            backgroundColor: isCompleted ? color : hexToRgba(color, 0.16),
          },
        ]}
      >
        {showPartialRing ? (
          <Svg
            width={size}
            height={size}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <Rect
              x={inset}
              y={inset}
              width={rectSide}
              height={rectSide}
              rx={rx}
              ry={rx}
              stroke={hexToRgba(color, 0.85)}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={perimeter}
              strokeDashoffset={dashOffset}
            />
          </Svg>
        ) : null}
        <View style={styles.center}>{renderCenter()}</View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
});
