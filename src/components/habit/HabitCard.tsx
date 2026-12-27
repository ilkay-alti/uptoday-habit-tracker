import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { TileHeatmap } from '@/components/heatmap/TileHeatmap';
import { HabitIconBadge } from '@/components/ui/HabitIconBadge';
import {
  RadialRingButton,
  type RadialCenterMode,
} from '@/components/ui/RadialRingButton';
import { TactileCard } from '@/components/ui/TactileCard';
import type { Habit, HabitLog } from '@/data/types';
import { calculateHabitTelemetry } from '@/domain/streakEngine';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { formatNumber } from './formatters';
import { InlineFocusTimer } from './InlineFocusTimer';
import { QuickPresetRow } from './QuickPresetRow';
import { QuitQuickLogRow } from './QuitQuickLogRow';

interface HabitCardProps {
  habit: Habit;
  logs: readonly HabitLog[];
  todayKey: string;
}

export const HabitCard = memo(function HabitCard({
  habit,
  logs,
  todayKey,
}: HabitCardProps) {
  const { t } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const partialCounts = useSettingsStore((s) => s.partialCountsForStreak);

  const timer = useHabitStore((s) => s.activeTimers[habit.id]);
  const toggleBinary = useHabitStore((s) => s.toggleBinary);
  const incrementBy = useHabitStore((s) => s.incrementBy);
  const logValue = useHabitStore((s) => s.logValue);
  const startTimer = useHabitStore((s) => s.startTimer);
  const pauseTimer = useHabitStore((s) => s.pauseTimer);

  const [exactModalOpen, setExactModalOpen] = useState(false);
  const [exactDraft, setExactDraft] = useState('');

  const todayLog = useMemo(
    () => logs.find((l) => l.date === todayKey),
    [logs, todayKey]
  );

  const telemetry = useMemo(
    () =>
      calculateHabitTelemetry(habit, logs, todayKey, {
        partialCountsForStreak: partialCounts,
      }),
    [habit, logs, partialCounts, todayKey]
  );

  const todayVal = todayLog && todayLog.status !== 'FROZEN' ? todayLog.value : 0;
  const isCompleted = todayLog?.status === 'DONE';
  const isTimerHabit = habit.type === 'BUILD' && habit.trackingMode === 'DURATION';
  const isMeasureHabit = habit.type === 'BUILD' && habit.trackingMode === 'MEASURE';
  const isQuitLimit = habit.type === 'QUIT' && habit.quitSubmode === 'MAX_LIMIT';

  const progress =
    habit.type === 'QUIT'
      ? isQuitLimit && habit.targetValue > 0
        ? Math.min(1, todayVal / habit.targetValue)
        : isCompleted
          ? 1
          : 0
      : habit.targetValue > 0
        ? Math.min(1, todayVal / habit.targetValue)
        : isCompleted
          ? 1
          : 0;

  let centerMode: RadialCenterMode = 'check';
  let centerText: string | undefined;

  if (isTimerHabit) {
    centerMode = timer?.running ? 'pause' : isCompleted ? 'check' : 'play';
  } else if (isMeasureHabit || (habit.type === 'BUILD' && habit.trackingMode === 'COUNT')) {
    centerMode = isCompleted ? 'check' : 'plus';
  } else if (isQuitLimit) {
    const remaining = Math.max(0, habit.targetValue - todayVal);
    centerMode = 'text';
    const unit = habit.unit === 'min' ? 'm' : (habit.unit ?? '');
    centerText = `${formatNumber(remaining, habit.decimalPrecision)}${unit}`;
  }

  const handleRingPress = () => {
    if (isTimerHabit) {
      if (timer?.running) {
        pauseTimer(habit.id);
      } else {
        startTimer(habit.id);
      }
      return;
    }
    if (habit.trackingMode === 'BINARY') {
      void toggleBinary(habit.id, todayKey);
      return;
    }
    void incrementBy(habit.id, habit.quickStep || 1, todayKey);
  };

  const handleRingLongPress = () => {
    if (habit.trackingMode === 'COUNT' || habit.trackingMode === 'MEASURE') {
      setExactDraft(todayVal > 0 ? String(todayVal) : '');
      setExactModalOpen(true);
    }
  };

  const handleSaveExact = async () => {
    const parsed = Number(exactDraft.replace(',', '.'));
    if (!Number.isNaN(parsed) && parsed >= 0) {
      await logValue(habit.id, todayKey, parsed);
    }
    setExactModalOpen(false);
  };

  const subtitle = useMemo(() => {
    const streakText = t('home.streakDays', { count: telemetry.currentStreak });
    if (habit.type === 'QUIT') {
      if (habit.quitSubmode === 'ABSTAIN') {
        return `${streakText} · ${t('common.clean')}`;
      }
      const rem = Math.max(0, habit.targetValue - todayVal);
      const u = habit.unit === 'min' ? 'm' : (habit.unit ?? '');
      return `${streakText} · ${formatNumber(rem, habit.decimalPrecision)}/${formatNumber(habit.targetValue, habit.decimalPrecision)}${u} ${t('common.left')}`;
    }
    if (habit.trackingMode === 'BINARY') {
      return streakText;
    }
    if (habit.trackingMode === 'DURATION') {
      const u = habit.unit === 'min' ? 'm' : (habit.unit ?? 'm');
      const targetStr = formatNumber(habit.targetValue, 1);
      if (todayVal > 0) {
        const loggedStr = formatNumber(todayVal, Number.isInteger(todayVal) ? 1 : 0.1);
        const pct = Math.min(
          100,
          Math.round((todayVal / Math.max(0.0001, habit.targetValue)) * 100)
        );
        return `${streakText} · ${loggedStr}/${targetStr}${u} (${pct}%)`;
      }
      return `${streakText} · ${targetStr}${u}`;
    }
    const u = habit.unit ? ` ${habit.unit}` : '';
    return `${streakText} · ${formatNumber(todayVal, habit.decimalPrecision)} / ${formatNumber(habit.targetValue, habit.decimalPrecision)}${u}`;
  }, [habit, t, telemetry.currentStreak, todayVal]);

  const showTimerStrip = isTimerHabit && Boolean(timer);
  const actionColor =
    isQuitLimit && todayLog?.status === 'GRACE' ? palette.amber : habit.color;

  return (
    <>
      <TactileCard style={styles.card}>
        <View style={styles.topRow}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/habit/[id]', params: { id: habit.id } })
            }
            style={styles.titlePress}
          >
            <HabitIconBadge
              iconKind={habit.iconKind}
              iconValue={habit.iconValue}
              color={habit.color}
              size={18}
              boxed
            />
            <View style={styles.titleTextWrap}>
              <Text
                style={[styles.title, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {habit.title}
              </Text>
              <Text
                style={[styles.subtitle, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            </View>
          </Pressable>

          <RadialRingButton
            progress={progress}
            color={actionColor}
            size={36}
            isCompleted={isCompleted}
            centerMode={centerMode}
            centerText={centerText}
            onPress={handleRingPress}
            onLongPress={handleRingLongPress}
            accessibilityLabel={habit.title}
          />
        </View>

        {showTimerStrip ? <InlineFocusTimer habit={habit} /> : null}
        {isMeasureHabit ? <QuickPresetRow habit={habit} /> : null}
        {isQuitLimit ? <QuitQuickLogRow habit={habit} /> : null}

        <TileHeatmap
          habit={habit}
          logs={logs}
          todayKey={todayKey}
          variant="card"
          onPressCell={(dateKey, isFuture) => {
            if (isFuture) return;
            router.push({
              pathname: '/modals/miss-reason',
              params: { habitId: habit.id, date: dateKey },
            });
          }}
        />
      </TactileCard>

      <Modal
        visible={exactModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExactModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setExactModalOpen(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[typography.heading, { color: palette.textPrimary }]}>
              {habit.title}
            </Text>
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('detail.editValueTitle')} ({habit.unit ?? ''})
            </Text>
            <TextInput
              value={exactDraft}
              onChangeText={setExactDraft}
              keyboardType="decimal-pad"
              autoFocus
              placeholder="0"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: palette.recessed,
                  color: palette.textPrimary,
                },
              ]}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setExactModalOpen(false)}
                style={[styles.modalBtn, { backgroundColor: palette.recessed }]}
              >
                <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void handleSaveExact();
                }}
                style={[styles.modalBtn, { backgroundColor: habit.color }]}
              >
                <Text style={[typography.bodySmall, { color: '#FFFFFF' }]}>
                  {t('common.save')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  card: {
    gap: 10,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titlePress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  titleTextWrap: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  subtitle: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 320,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  input: {
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  modalBtn: {
    flex: 1,
    borderRadius: radii.well,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
