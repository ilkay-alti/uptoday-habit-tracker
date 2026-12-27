import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { memo, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Habit } from '@/data/types';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba } from '@/theme/tokens';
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
  const autoFinishedRef = useRef(false);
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
  void tick;

  const targetSec =
    habit.timerStyle === 'POMODORO'
      ? 25 * 60
      : Math.max(60, Math.round(habit.targetValue * 60));

  const displaySec =
    habit.timerStyle === 'STOPWATCH' ? elapsed : Math.max(0, targetSec - elapsed);

  useEffect(() => {
    if (displaySec > 0) {
      autoFinishedRef.current = false;
      return;
    }
    if (
      habit.timerStyle !== 'STOPWATCH' &&
      habit.autoLogTimer &&
      running &&
      !autoFinishedRef.current
    ) {
      autoFinishedRef.current = true;
      void completeTimer(habit.id);
    }
  }, [completeTimer, displaySec, habit.autoLogTimer, habit.id, habit.timerStyle, running]);

  return (
    <View style={[styles.strip, { backgroundColor: palette.recessed }]}>
      <Text style={[styles.clock, { color: palette.textPrimary }]}>
        {formatTimerClock(displaySec)}
      </Text>

      <View style={styles.actions}>
        <Pressable
          onPress={() => (running ? pauseTimer(habit.id) : startTimer(habit.id))}
          style={[styles.btn, { backgroundColor: palette.active }]}
        >
          <Text style={[styles.btnText, { color: palette.textPrimary }]}>
            {running ? t('home.timerPause') : t('home.timerResume')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void completeTimer(habit.id);
          }}
          style={[styles.btn, { backgroundColor: hexToRgba(habit.color, 0.16) }]}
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
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  clock: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btn: {
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  btnText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.3,
  },
});
