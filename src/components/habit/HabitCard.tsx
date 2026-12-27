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
import { LEDMatrixGrid } from '@/components/heatmap/LEDMatrixGrid';
import { HabitIconBadge } from '@/components/ui/HabitIconBadge';
import { MonoText } from '@/components/ui/MonoText';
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
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';
import { formatHabitSubtitle, formatNumber } from './formatters';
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
  const { t, locale } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const partialCounts = useSettingsStore((s) => s.partialCountsForStreak);

  const timer = useHabitStore((s) => s.activeTimers[habit.id]);
  const toggleBinary = useHabitStore((s) => s.toggleBinary);
  const incrementBy = useHabitStore((s) => s.incrementBy);
  const logValue = useHabitStore((s) => s.logValue);
  const startTimer = useHabitStore((s) => s.startTimer);
  const pauseTimer = useHabitStore((s) => s.pauseTimer);

  const [timerExpanded, setTimerExpanded] = useState(false);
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
      setTimerExpanded(true);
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
    if (isQuitLimit) {
      void incrementBy(habit.id, habit.quickStep || 1, todayKey);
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

  const subtitle = formatHabitSubtitle(habit, todayLog, telemetry.currentStreak, {
    left: t('common.left'),
    clean: t('common.clean'),
    daySuffix: locale === 'tr' ? 'G' : 'D',
  });

  const maxBadgeLabel = isQuitLimit
    ? t('home.maxBadge', {
        value: `${formatNumber(habit.targetValue, habit.decimalPrecision)}${
          habit.unit === 'min' ? 'M' : (habit.unit ?? '').toUpperCase()
        }`,
      })
    : null;

  const showTimerStrip = isTimerHabit && (timerExpanded || Boolean(timer));

  const ringColor =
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
            <View style={styles.titleLine}>
              <HabitIconBadge
                iconKind={habit.iconKind}
                iconValue={habit.iconValue}
                color={habit.color}
                size={16}
              />
              <Text
                style={[typography.heading, styles.title, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {habit.title}
              </Text>
              {maxBadgeLabel ? (
                <View
                  style={[
                    styles.maxBadge,
                    {
                      backgroundColor: hexToRgba(palette.coral, 0.12),
                      borderColor: hexToRgba(palette.coral, 0.42),
                    },
                  ]}
                >
                  <Text style={[styles.maxBadgeText, { color: palette.coral }]}>
                    {maxBadgeLabel}
                  </Text>
                </View>
              ) : null}
            </View>
            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {subtitle}
            </MonoText>
          </Pressable>

          <RadialRingButton
            progress={progress}
            color={ringColor}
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

        <LEDMatrixGrid
          habit={habit}
          logs={logs}
          todayKey={todayKey}
          weekCount={14}
          onPressCell={(dateKey, isFuture) => {
            if (isFuture) return;
            router.push({
              pathname: '/modals/miss-reason',
              params: { habitId: habit.id, date: dateKey },
            });
          }}
        />
      </TactileCard>

      {/* Exact numeric input modal on long-press (COUNT / MEASURE) */}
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
            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('detail.editValueTitle')} ({habit.unit ?? ''})
            </MonoText>
            <TextInput
              value={exactDraft}
              onChangeText={setExactDraft}
              keyboardType="decimal-pad"
              autoFocus
              placeholder="0"
              placeholderTextColor={palette.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: palette.recessed,
                  borderColor: palette.border,
                  color: palette.textPrimary,
                },
              ]}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setExactModalOpen(false)}
                style={[
                  styles.modalBtn,
                  { backgroundColor: palette.recessed, borderColor: palette.border },
                ]}
              >
                <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void handleSaveExact();
                }}
                style={[
                  styles.modalBtn,
                  { backgroundColor: habit.color, borderColor: habit.color },
                ]}
              >
                <Text style={[typography.bodySmall, { color: palette.onAccent }]}>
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
    gap: spacing.sm,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titlePress: {
    flex: 1,
    gap: 3,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    flexShrink: 1,
  },
  maxBadge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  maxBadgeText: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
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
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamilies.monoSemiBold,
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
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
