import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CheckCircle2,
  Pause,
  Play,
  Sparkles,
  Square,
  X,
  Zap,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabitIcon } from '@/components/ui/HabitIcon';
import { consumeXpPotion, getInventoryState } from '@/db/repositories/economyRepo';
import {
  abandonPersistedFocusSession,
  finishPersistedFocusSession,
  getActiveFocusSession,
  startPersistedFocusSession,
  syncPauseState,
} from '@/db/repositories/focusRepo';
import { getHabitDetail } from '@/db/repositories/habitsRepo';
import {
  DEFAULT_BREAK_MINUTES,
  DEFAULT_WORK_MINUTES,
} from '@/engine/pomodoro';
import { adService } from '@/services/ads';
import { useAppStore } from '@/store/useAppStore';
import { useTimerStore, type FocusMode } from '@/store/useTimerStore';
import {
  colors,
  heatmapPalettes,
  radii,
  spacing,
  typography,
  type HeatmapPaletteId,
} from '@/theme/tokens';

const WORK_PRESETS = [15, 25, 45, 60] as const;
const BREAK_PRESETS = [5, 10, 15] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function FocusTimerModal() {
  const { t } = useTranslation();
  const { habitId, taskId } = useLocalSearchParams<{
    habitId: string;
    taskId?: string;
  }>();

  const selectedYear = useAppStore((s) => s.selectedYear);
  const isPro = useAppStore((s) => s.isPro);
  const dataRevision = useAppStore((s) => s.dataRevision);

  const sessionId = useTimerStore((s) => s.sessionId);
  const status = useTimerStore((s) => s.status);
  const activeMode = useTimerStore((s) => s.mode);
  const activeTargetMinutes = useTimerStore((s) => s.targetMinutes);
  const activeXpMultiplier = useTimerStore((s) => s.xpMultiplier);
  const getElapsedSeconds = useTimerStore((s) => s.getElapsedSeconds);

  const [mode, setMode] = useState<FocusMode>('pomodoro');
  const [workMinutes, setWorkMinutes] = useState<number>(DEFAULT_WORK_MINUTES);
  const [breakMinutes, setBreakMinutes] = useState<number>(DEFAULT_BREAK_MINUTES);
  const [breakRemainingSecs, setBreakRemainingSecs] = useState<number | null>(null);
  const [boost2x, setBoost2x] = useState(false);
  const [, setTick] = useState(0);
  const [summary, setSummary] = useState<{
    minutes: number;
    xp: number;
    coins: number;
    wasCritical: boolean;
  } | null>(null);

  const { data: detail } = useQuery({
    queryKey: ['focus-habit', habitId, selectedYear],
    queryFn: () => (habitId ? getHabitDetail(habitId, selectedYear) : Promise.resolve(null)),
    enabled: Boolean(habitId),
  });

  const { data: inventoryData } = useQuery({
    queryKey: ['focus-inventory', dataRevision],
    queryFn: getInventoryState,
  });

  // Restore any persisted running/paused session on mount so background kills never lose time
  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      const existing = await getActiveFocusSession();
      if (!existing || cancelled) {
        return;
      }
      if (!useTimerStore.getState().sessionId) {
        useTimerStore.setState({
          sessionId: existing.id,
          habitId: existing.habitId,
          taskId: existing.taskId,
          mode: existing.mode,
          targetMinutes: existing.targetMinutes,
          xpMultiplier: existing.xpMultiplier,
          status: existing.status === 'paused' ? 'paused' : 'running',
          startedAtMs: Date.parse(existing.startedAt),
          pausedAtMs: existing.pausedAt ? Date.parse(existing.pausedAt) : null,
          accumulatedPauseMs: existing.accumulatedPauseSeconds * 1000,
        });
      }
      setTick((n) => n + 1);
    }
    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  // Tick every 1s & resync immediately on AppState foreground return
  useEffect(() => {
    if (status === 'idle') {
      return;
    }

    const bump = () => setTick((n) => n + 1);
    const interval = setInterval(bump, 1000);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        bump();
      }
    });

    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [status]);

  // Lightweight Break countdown timer
  useEffect(() => {
    if (breakRemainingSecs === null || breakRemainingSecs <= 0) {
      return;
    }
    const id = setInterval(() => {
      setBreakRemainingSecs((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [breakRemainingSecs]);

  const elapsedSeconds = status === 'idle' ? 0 : getElapsedSeconds();

  const habit = detail?.habit;
  const palette =
    heatmapPalettes[(habit?.colorPaletteId ?? 'emerald_core') as HeatmapPaletteId] ??
    heatmapPalettes.emerald_core;
  const potionCount = inventoryData?.xpPotionCount ?? 0;

  const isRunningOrPaused = status !== 'idle' && Boolean(sessionId);
  const displayMode = isRunningOrPaused ? activeMode : mode;
  const targetSecs = (isRunningOrPaused ? (activeTargetMinutes ?? workMinutes) : workMinutes) * 60;
  const displaySeconds =
    displayMode === 'pomodoro'
      ? Math.max(0, targetSecs - elapsedSeconds)
      : elapsedSeconds;

  const handleToggle2xBoost = async () => {
    if (boost2x) {
      setBoost2x(false);
      return;
    }
    if (isPro) {
      setBoost2x(true);
      return;
    }
    if (potionCount > 0) {
      const ok = await consumeXpPotion();
      if (ok) {
        setBoost2x(true);
      }
      return;
    }
    const adRes = await adService.showRewardedAd('pre_focus_2x_xp');
    if (adRes.rewarded) {
      setBoost2x(true);
    }
  };

  const handleStart = async () => {
    if (!habitId) {
      return;
    }
    await startPersistedFocusSession({
      habitId,
      taskId: taskId ?? null,
      mode,
      targetMinutes: mode === 'pomodoro' ? workMinutes : null,
      xpMultiplier: boost2x ? 2 : 1,
    });
  };

  const handleFinish = async () => {
    if (!sessionId) {
      return;
    }
    const res = await finishPersistedFocusSession(sessionId);
    setSummary({
      minutes: res.durationMinutes,
      xp: res.reward.xpEarned,
      coins: res.reward.coinsEarned,
      wasCritical: res.reward.wasCritical,
    });
  };

  const handleAbandon = async () => {
    if (sessionId) {
      await abandonPersistedFocusSession(sessionId);
    }
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('focus.title')}</Text>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <X size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      {summary ? (
        <View style={styles.summaryCard}>
          <CheckCircle2 size={46} color={colors.accent} />
          <Text style={styles.summaryTitle}>{t('focus.sessionSummaryTitle')}</Text>
          <Text style={styles.summarySub}>
            {t('focus.focusedDuration', { minutes: summary.minutes })}
          </Text>
          {summary.wasCritical ? (
            <View style={styles.critBadge}>
              <Sparkles size={14} color={colors.critical} />
              <Text style={styles.critText}>{t('gamification.criticalFocus')}</Text>
            </View>
          ) : null}
          <View style={styles.rewardRow}>
            <View style={styles.rewardBox}>
              <Text style={styles.rewardXp}>+{summary.xp} XP</Text>
            </View>
            <View style={styles.rewardBox}>
              <Text style={styles.rewardCoins}>+{summary.coins} {t('common.coins')}</Text>
            </View>
          </View>
          {breakRemainingSecs !== null ? (
            <View style={styles.breakBox}>
              <Text style={styles.breakLabel}>{t('focus.breakPhase')}</Text>
              <Text style={styles.breakClock}>{formatClock(breakRemainingSecs)}</Text>
              {breakRemainingSecs === 0 ? (
                <Text style={styles.breakDoneText}>{t('focus.breakDone')}</Text>
              ) : null}
            </View>
          ) : mode === 'pomodoro' ? (
            <Pressable
              onPress={() => setBreakRemainingSecs(breakMinutes * 60)}
              style={styles.breakBtn}
            >
              <Text style={styles.breakBtnText}>
                {t('focus.startBreak', { minutes: breakMinutes })}
              </Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => router.back()} style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>{t('common.close')}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.body}>
          {/* Linked Habit Identity */}
          {habit ? (
            <View style={styles.habitPill}>
              <HabitIcon name={habit.icon} size={16} color={palette.accent} />
              <Text style={styles.habitName}>{habit.name}</Text>
              {(isRunningOrPaused ? activeXpMultiplier : boost2x ? 2 : 1) >= 2 ? (
                <View style={styles.boostTag}>
                  <Zap size={12} color={colors.xp} />
                  <Text style={styles.boostTagText}>{t('focus.boostActive')}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Mode Toggle (locked while running) */}
          {!isRunningOrPaused ? (
            <View style={styles.modeRow}>
              {(['pomodoro', 'stopwatch'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setMode(m)}
                  style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
                >
                  <Text
                    style={[
                      styles.modeText,
                      mode === m && styles.modeTextActive,
                    ]}
                  >
                    {t(`focus.${m}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {/* Clock Ring */}
          <View style={[styles.clockRing, { borderColor: palette.accent }]}>
            <Text style={styles.clockDigits}>{formatClock(displaySeconds)}</Text>
            <Text style={styles.clockModeLabel}>
              {t(`focus.${displayMode}`)}
            </Text>
          </View>

          {/* Work & Break presets for Pomodoro before start */}
          {!isRunningOrPaused && mode === 'pomodoro' ? (
            <View style={styles.presetsGroup}>
              <View style={styles.presetRow}>
                {WORK_PRESETS.map((mins) => (
                  <Pressable
                    key={mins}
                    onPress={() => setWorkMinutes(mins)}
                    style={[
                      styles.presetChip,
                      workMinutes === mins && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        workMinutes === mins && styles.presetTextActive,
                      ]}
                    >
                      {t('common.minutesShort', { count: mins })}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.presetRow}>
                <Text style={styles.breakPresetLabel}>{t('focus.breakMinutes')}:</Text>
                {BREAK_PRESETS.map((mins) => (
                  <Pressable
                    key={mins}
                    onPress={() => setBreakMinutes(mins)}
                    style={[
                      styles.presetChip,
                      breakMinutes === mins && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        breakMinutes === mins && styles.presetTextActive,
                      ]}
                    >
                      {t('common.minutesShort', { count: mins })}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Optional 2x XP Boost Toggle (Pre-start) */}
          {!isRunningOrPaused ? (
            <Pressable
              onPress={() => {
                void handleToggle2xBoost();
              }}
              style={[styles.boostCard, boost2x && styles.boostCardActive]}
            >
              <Zap size={18} color={boost2x ? colors.xp : colors.coin} />
              <View style={{ flex: 1 }}>
                <Text style={styles.boostTitle}>{t('focus.boost2x')}</Text>
                <Text style={styles.boostSub}>
                  {isPro
                    ? t('focus.boostViaPro')
                    : potionCount > 0
                      ? t('focus.boostViaPotion', { count: potionCount })
                      : t('focus.boostViaAd')}
                </Text>
              </View>
              <Text style={[styles.boostState, boost2x && { color: colors.xp }]}>
                {boost2x ? 'ON' : 'OFF'}
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.bgSafeText}>{t('focus.backgroundSafe')}</Text>
          )}

          {/* Controls */}
          <View style={styles.controlsRow}>
            {!isRunningOrPaused ? (
              <Pressable
                onPress={() => {
                  void handleStart();
                }}
                style={[styles.primaryAction, { backgroundColor: palette.accent }]}
              >
                <Play size={18} color={colors.textInverse} fill={colors.textInverse} />
                <Text style={styles.primaryActionText}>{t('focus.start')}</Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  onPress={() => {
                    if (sessionId) {
                      void syncPauseState(sessionId, status === 'running');
                    }
                  }}
                  style={styles.secondaryAction}
                >
                  {status === 'running' ? (
                    <Pause size={18} color={colors.textPrimary} />
                  ) : (
                    <Play size={18} color={colors.textPrimary} />
                  )}
                  <Text style={styles.secondaryActionText}>
                    {status === 'running' ? t('focus.pause') : t('focus.resume')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    void handleFinish();
                  }}
                  style={[styles.primaryAction, { backgroundColor: palette.accent, flex: 1 }]}
                >
                  <CheckCircle2 size={18} color={colors.textInverse} />
                  <Text style={styles.primaryActionText}>{t('focus.finish')}</Text>
                </Pressable>
              </>
            )}
          </View>

          {isRunningOrPaused ? (
            <Pressable
              onPress={() => {
                void handleAbandon();
              }}
              style={styles.discardBtn}
            >
              <Square size={12} color={colors.danger} />
              <Text style={styles.discardText}>{t('focus.abandon')}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  habitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  habitName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  boostTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.xpMuted,
  },
  boostTagText: {
    ...typography.micro,
    color: colors.xp,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  modeBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  modeBtnActive: {
    backgroundColor: colors.surfaceElevated,
  },
  modeText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  modeTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  clockRing: {
    width: 224,
    height: 224,
    borderRadius: 112,
    borderWidth: 3,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  clockDigits: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  clockModeLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  presetsGroup: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  breakPresetLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  presetChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  presetText: {
    ...typography.monoStat,
    color: colors.textSecondary,
  },
  presetTextActive: {
    color: colors.accent,
  },
  boostCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  boostCardActive: {
    backgroundColor: colors.xpMuted,
    borderColor: colors.xp,
  },
  boostTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  boostSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  boostState: {
    ...typography.monoStat,
    color: colors.textMuted,
  },
  bgSafeText: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.sm,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: 15,
    borderRadius: radii.md,
  },
  primaryActionText: {
    ...typography.h2,
    color: colors.textInverse,
  },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: 15,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  secondaryActionText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  discardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: spacing.xs,
  },
  discardText: {
    ...typography.caption,
    color: colors.danger,
  },
  summaryCard: {
    margin: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    gap: spacing.sm,
  },
  summaryTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  summarySub: {
    ...typography.body,
    color: colors.textSecondary,
  },
  critBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.criticalMuted,
    borderWidth: 1,
    borderColor: colors.critical,
  },
  critText: {
    ...typography.caption,
    color: colors.critical,
    fontWeight: '700',
  },
  rewardRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  rewardBox: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rewardXp: {
    ...typography.monoStat,
    color: colors.xp,
    fontSize: 16,
  },
  rewardCoins: {
    ...typography.monoStat,
    color: colors.coin,
    fontSize: 16,
  },
  doneBtn: {
    width: '100%',
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  doneBtnText: {
    ...typography.h2,
    color: colors.textInverse,
  },
  breakBtn: {
    width: '100%',
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.xpMuted,
    borderWidth: 1,
    borderColor: colors.xp,
  },
  breakBtnText: {
    ...typography.bodyMedium,
    color: colors.xp,
    fontWeight: '700',
  },
  breakBox: {
    width: '100%',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.xp,
    alignItems: 'center',
    gap: 4,
  },
  breakLabel: {
    ...typography.micro,
    color: colors.xp,
    textTransform: 'uppercase',
  },
  breakClock: {
    ...typography.display,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  breakDoneText: {
    ...typography.caption,
    color: colors.accent,
    fontWeight: '700',
  },
});
