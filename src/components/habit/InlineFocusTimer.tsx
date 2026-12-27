import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { memo, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Habit } from '@/data/types';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii } from '@/theme/tokens';
import { formatTimerClock } from './formatters';

interface InlineFocusTimerProps {
  habit: Habit;
}

export const InlineFocusTimer = memo(function InlineFocusTimer({
  habit,
}: InlineFocusTimerProps) {
  const { t } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const timer = useHabitStore((s) => s.activeTimers[habit.id]);
  const startTimer = useHabitStore((s) => s.startTimer);
  const pauseTimer = useHabitStore((s) => s.pauseTimer);
  const completeTimer = useHabitStore((s) => s.completeTimer);

  const [tick, setTick] = useState(0);

  const running = Boolean(timer?.running);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setTick((n) => n + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (Platform.OS === 'web' || !habit.keepScreenAwake) return;
    const tag = `pulsegrid-timer-${habit.id}`;
    if (running) {
      void activateKeepAwakeAsync(tag).catch(() => {});
    } else {
      void deactivateKeepAwake(tag);
    }
    return () => {
      void deactivateKeepAwake(tag);
    };
  }, [habit.id, habit.keepScreenAwake, running]);

  const elapsed =
    (timer?.elapsedSeconds ?? 0) +
    (timer?.running ? Math.max(0, Math.floor((Date.now() - timer.startedAtMs) / 1000)) : 0);

  // Reference tick so memoized clock stays live every second
  void tick;

  const targetSec =
    habit.timerStyle === 'POMODORO'
      ? 25 * 60
      : Math.max(60, Math.round(habit.targetValue * 60));

  const displaySec =
    habit.timerStyle === 'STOPWATCH' ? elapsed : Math.max(0, targetSec - elapsed);

  return (
    <View
      style={[
        styles.strip,
        {
          backgroundColor: palette.recessed,
          borderColor: running ? hexToRgba(habit.color, 0.35) : palette.borderSubtle,
        },
      ]}
    >
      <View style={styles.left}>
        <View
          style={[
            styles.dot,
            { backgroundColor: running ? habit.color : palette.textSecondary },
          ]}
        />
        <Text style={[styles.clock, { color: palette.textPrimary }]}>
          {formatTimerClock(displaySec)}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => (running ? pauseTimer(habit.id) : startTimer(habit.id))}
          style={[
            styles.btn,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <Text style={[styles.btnText, { color: palette.textSecondary }]}>
            {running ? t('home.timerPause') : t('home.timerResume')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void completeTimer(habit.id);
          }}
          style={[
            styles.btn,
            {
              backgroundColor: hexToRgba(habit.color, 0.14),
              borderColor: hexToRgba(habit.color, 0.55),
            },
          ]}
        >
          <Text style={[styles.btnText, { color: habit.color }]}>
            {t('home.timerDone')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.well,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  clock: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.6,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btn: {
    borderWidth: 1,
    borderRadius: radii.well - 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  btnText: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
});
