import type { Habit, HabitLog } from '@/data/types';

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatNumber(value: number, precision: number): string {
  if (precision >= 1) {
    return String(Math.round(value));
  }
  const decimals = precision === 0.25 || precision === 0.01 ? 2 : 1;
  return value.toFixed(decimals);
}

export function formatPresetLabel(value: number, unit: string | null, precision: number): string {
  const num = formatNumber(value, precision);
  const suffix = unit ? (unit === 'min' ? 'm' : unit) : '';
  return `+${num}${suffix}`;
}

export function formatHabitSubtitle(
  habit: Habit,
  todayLog: HabitLog | undefined,
  streak: number,
  labels: { left: string; clean: string; daySuffix: string }
): string {
  const value = todayLog && todayLog.status !== 'FROZEN' ? todayLog.value : 0;

  if (habit.type === 'QUIT') {
    if (habit.quitSubmode === 'ABSTAIN') {
      return `${streak}${labels.daySuffix} ${labels.clean}`;
    }
    const remaining = Math.max(0, habit.targetValue - value);
    const remStr = formatNumber(remaining, habit.decimalPrecision);
    const tgtStr = formatNumber(habit.targetValue, habit.decimalPrecision);
    const u = habit.unit === 'min' ? 'm' : (habit.unit ?? '');
    return `${remStr}/${tgtStr}${u} ${labels.left} · ${streak}${labels.daySuffix} ${labels.clean}`;
  }

  if (habit.trackingMode === 'BINARY') {
    return `${streak}${labels.daySuffix}`;
  }

  if (habit.trackingMode === 'DURATION') {
    const unitLabel = (habit.unit ?? 'MIN').toUpperCase();
    return `${formatNumber(habit.targetValue, 1)} ${unitLabel} · ${streak}${labels.daySuffix}`;
  }

  const curStr = formatNumber(value, habit.decimalPrecision);
  const tgtStr = formatNumber(habit.targetValue, habit.decimalPrecision);
  const unitLabel = habit.unit ? ` ${habit.unit.toUpperCase()}` : '';
  return `${curStr} / ${tgtStr}${unitLabel} · ${streak}${labels.daySuffix}`;
}
