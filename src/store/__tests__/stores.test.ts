import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../useAppStore';
import { useTimerStore } from '../useTimerStore';

describe('useAppStore', () => {
  beforeEach(() => {
    useAppStore.getState().reset();
  });

  it('hydrates profile, applies XP/coin deltas, and manages reward toasts', () => {
    const store = useAppStore.getState();
    expect(store.isDbReady).toBe(false);

    store.setDbReady(true);
    store.hydrateProfile({
      totalXp: 120,
      globalLevel: 2,
      coins: 50,
      streakFreezes: 1,
      isPro: false,
      proExpiresAt: null,
      activeSoundPack: 'default',
      locale: 'en',
    });

    useAppStore.getState().applyRewardDelta({ xpDelta: 45, coinsDelta: 15, newGlobalLevel: 2 });
    const updated = useAppStore.getState();
    expect(updated.totalXp).toBe(165);
    expect(updated.coins).toBe(65);
    expect(updated.isDbReady).toBe(true);

    updated.pushToast({ id: 't1', xp: 45, coins: 15, wasCritical: true });
    expect(useAppStore.getState().toasts).toHaveLength(1);
    useAppStore.getState().dismissToast('t1');
    expect(useAppStore.getState().toasts).toHaveLength(0);
  });
});

describe('useTimerStore', () => {
  beforeEach(() => {
    useTimerStore.getState().resetSession();
  });

  it('tracks elapsed seconds accurately across background suspension and pause/resume', () => {
    const startMs = Date.parse('2026-12-25T10:00:00.000Z');
    useTimerStore.getState().startSession({
      sessionId: 'sess-1',
      habitId: 'hab-1',
      taskId: null,
      mode: 'pomodoro',
      targetMinutes: 25,
      xpMultiplier: 2,
      startedAtMs: startMs,
    });

    // 10 minutes elapsed while app was suspended
    const after10m = startMs + 600_000;
    expect(useTimerStore.getState().getElapsedSeconds(after10m)).toBe(600);

    // Pause for 2 minutes
    useTimerStore.getState().pauseSession(after10m);
    const duringPause = after10m + 120_000;
    expect(useTimerStore.getState().getElapsedSeconds(duringPause)).toBe(600);

    // Resume and run 5 more minutes => total active elapsed = 15m (900s)
    useTimerStore.getState().resumeSession(duringPause);
    const afterResume5m = duringPause + 300_000;
    expect(useTimerStore.getState().getElapsedSeconds(afterResume5m)).toBe(900);
  });
});
