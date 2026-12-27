import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useGamificationStore, type FloatingToastEvent } from '@/stores/useGamificationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, radii } from '@/theme/tokens';

function ToastItem({ item }: { item: FloatingToastEvent }) {
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const dismissToast = useGamificationStore((s) => s.dismissToast);

  useEffect(() => {
    const timer = setTimeout(() => {
      dismissToast(item.id);
    }, 1800);
    return () => clearTimeout(timer);
  }, [dismissToast, item.id]);

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutUp.duration(180)}
      style={[
        styles.pill,
        {
          backgroundColor: palette.surface,
          borderColor: item.accent,
        },
      ]}
    >
      <Text style={[styles.text, { color: item.accent }]}>{item.label}</Text>
    </Animated.View>
  );
}

export function FloatingXpToast() {
  const toasts = useGamificationStore((s) => s.toasts);
  if (toasts.length === 0) return null;

  return (
    <View pointerEvents="none" style={styles.wrap}>
      {toasts.map((item) => (
        <ToastItem key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 58,
    right: 16,
    zIndex: 40,
    gap: 6,
    alignItems: 'flex-end',
  },
  pill: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  text: {
    fontFamily: fontFamilies.monoBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
