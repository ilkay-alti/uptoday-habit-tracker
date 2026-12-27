import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toDateKey } from '@/domain/dateUtils';
import { REWARD_CONSTANTS } from '@/domain/xpCalculator';
import { makeHabit, makeLog, resetStores } from '@/test/factories';
import { useGamificationStore } from '../useGamificationStore';
import { useHabitStore } from '../useHabitStore';

const mocks = vi.hoisted(() => ({
  habitList: vi.fn(),
  habitUpsert: vi.fn(),
  habitSetArchived: vi.fn(),
  habitRemove: vi.fn(),
  habitListReminders: vi.fn(),
  habitShiftPrimaryReminder: vi.fn(),
  logListAll: vi.fn(),
  logUpsert: vi.fn(),
  logRemove: vi.fn(),
  categoryList: vi.fn(),
  categoryCreate: vi.fn(),
  progressUpdate: vi.fn().mockResolvedValue(undefined),
  unlockBadge: vi.fn(),
  triggerHaptic: vi.fn().mockResolvedValue(undefined),
  cancelHabitReminders: vi.fn().mockResolvedValue(undefined),
  syncHabitReminders: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/data/repositories/HabitRepo', () => ({
  HabitRepo: {
    list: mocks.habitList,
    upsert: mocks.habitUpsert,
    setArchived: mocks.habitSetArchived,
    remove: mocks.habitRemove,
    listReminders: mocks.habitListReminders,
    shiftPrimaryReminder: mocks.habitShiftPrimaryReminder,
  },
}));

vi.mock('@/data/repositories/LogRepo', () => ({
  LogRepo: {
    listAll: mocks.logListAll,
    upsert: mocks.logUpsert,
    remove: mocks.logRemove,
  },
}));

vi.mock('@/data/repositories/CategoryRepo', () => ({
  CategoryRepo: {
    list: mocks.categoryList,
    create: mocks.categoryCreate,
  },
}));

vi.mock('@/data/repositories/ProgressRepo', () => ({
  ProgressRepo: {
    update: mocks.progressUpdate,
    unlockBadge: mocks.unlockBadge,
  },
}));

vi.mock('@/services/haptics', () => ({
  triggerHaptic: mocks.triggerHaptic,
  setHapticsEnabledCache: vi.fn(),
}));

vi.mock('@/services/notifications', () => ({
  cancelHabitReminders: mocks.cancelHabitReminders,
  syncHabitReminders: mocks.syncHabitReminders,
}));

describe('useHabitStore', () => {
  const today = toDateKey();

  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
    mocks.habitList.mockResolvedValue([]);
    mocks.logListAll.mockResolvedValue([]);
    mocks.habitListReminders.mockResolvedValue([]);
    mocks.categoryList.mockResolvedValue([]);
    mocks.logRemove.mockResolvedValue(undefined);
    mocks.logUpsert.mockImplementation(async (input) => ({
      id: `log-${input.habitId}-${input.date}`,
      habitId: input.habitId,
      date: input.date,
      value: input.value,
      status: input.status,
      missReason: input.missReason ?? null,
      note: input.note ?? null,
      updatedAt: new Date().toISOString(),
    }));
    mocks.unlockBadge.mockImplementation(async (code: string) => ({
      id: `b-${code}`,
      code,
      unlockedAt: new Date().toISOString(),
    }));
  });

  it('reloadAll separates active and archived habits cleanly', async () => {
    mocks.habitList.mockResolvedValueOnce([
      makeHabit({ id: 'h1', archived: false }),
      makeHabit({ id: 'h2', archived: true }),
    ]);
    await useHabitStore.getState().reloadAll();
    const s = useHabitStore.getState();

    expect(s.loaded).toBe(true);
    expect(s.habits.map((h) => h.id)).toEqual(['h1']);
    expect(s.archivedHabits.map((h) => h.id)).toEqual(['h2']);
  });

  it('logValue awards XP, triggers daily sweep coins at most once per day, and cancels quiet reminders', async () => {
    const h1 = makeHabit({ id: 'h1', quietReminderWhenDone: true });
    const h2 = makeHabit({ id: 'h2', quietReminderWhenDone: false });
    useHabitStore.setState({ habits: [h1, h2], logs: [] });

    // Completing h1 alone does not sweep
    await useHabitStore.getState().logValue('h1', today, 1);
    expect(useGamificationStore.getState().xp).toBe(REWARD_CONSTANTS.completeXp);
    expect(useGamificationStore.getState().coins).toBe(50); // no sweep yet
    expect(mocks.cancelHabitReminders).toHaveBeenCalledWith('h1');
    expect(mocks.triggerHaptic).toHaveBeenCalledWith('success');

    // Completing h2 completes all active habits -> daily sweep bonus awarded once
    await useHabitStore.getState().logValue('h2', today, 1);
    expect(useGamificationStore.getState().coins).toBe(50 + REWARD_CONSTANTS.dailySweepCoins);
    expect(useGamificationStore.getState().lastDailySweepDate).toBe(today);
    expect(mocks.cancelHabitReminders).toHaveBeenCalledTimes(1); // h2 has quietReminderWhenDone=false

    // Undoing and re-completing h2 on the same day must NOT re-award daily sweep
    const coinsAfterSweep = useGamificationStore.getState().coins;
    await useHabitStore.getState().toggleBinary('h2', today);
    await useHabitStore.getState().toggleBinary('h2', today);
    expect(useGamificationStore.getState().coins).toBe(coinsAfterSweep);
  });

  it('toggleBinary deletes DONE log for BUILD habits and flips ABSTAIN QUIT habits between 0 and 1', async () => {
    const build = makeHabit({ id: 'b1', type: 'BUILD', trackingMode: 'BINARY' });
    const abstain = makeHabit({
      id: 'q1',
      type: 'QUIT',
      quitSubmode: 'ABSTAIN',
      trackingMode: 'BINARY',
      targetValue: 0,
    });
    useHabitStore.setState({
      habits: [build, abstain],
      logs: [
        makeLog({ habitId: 'b1', date: today, value: 1, status: 'DONE' }),
        makeLog({ habitId: 'q1', date: today, value: 0, status: 'DONE' }),
      ],
    });

    await useHabitStore.getState().toggleBinary('b1', today);
    expect(mocks.logRemove).toHaveBeenCalledWith('b1', today);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 'b1')).toBeUndefined();

    // ABSTAIN DONE -> relapses to value 1 (MISSED)
    await useHabitStore.getState().toggleBinary('q1', today);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 'q1')?.value).toBe(1);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 'q1')?.status).toBe('MISSED');

    // ABSTAIN MISSED -> flips back to clean value 0 (DONE)
    await useHabitStore.getState().toggleBinary('q1', today);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 'q1')?.value).toBe(0);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 'q1')?.status).toBe('DONE');
  });

  it('incrementBy starts from 0 when prior log is FROZEN and clamps at 0', async () => {
    const countHabit = makeHabit({
      id: 'c1',
      trackingMode: 'COUNT',
      targetValue: 5,
      quickStep: 1,
    });
    useHabitStore.setState({
      habits: [countHabit],
      logs: [makeLog({ habitId: 'c1', date: today, value: 99, status: 'FROZEN' })],
    });

    await useHabitStore.getState().incrementBy('c1', 2, today);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 'c1')?.value).toBe(2);

    await useHabitStore.getState().incrementBy('c1', -10, today);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 'c1')?.value).toBe(0);
  });

  it('logMissReason respects freeze token availability and records MISSED otherwise', async () => {
    const h = makeHabit({ id: 'h1' });
    useHabitStore.setState({ habits: [h], logs: [] });
    useGamificationStore.setState({ freezeTokens: 0 });

    // Fails without token and writes nothing
    const failed = await useHabitStore.getState().logMissReason({
      habitId: 'h1',
      date: today,
      reason: 'TIRED',
      note: 'Crash',
      useFreeze: true,
    });
    expect(failed).toBe(false);
    expect(mocks.logUpsert).not.toHaveBeenCalled();

    // Succeeds with token -> FROZEN and spends 1 token
    useGamificationStore.setState({ freezeTokens: 1 });
    const frozen = await useHabitStore.getState().logMissReason({
      habitId: 'h1',
      date: today,
      reason: 'SICK',
      note: 'Flu',
      useFreeze: true,
    });
    expect(frozen).toBe(true);
    expect(useGamificationStore.getState().freezeTokens).toBe(0);
    expect(useHabitStore.getState().logs[0]?.status).toBe('FROZEN');

    // Without freeze -> MISSED with warning haptic
    const missed = await useHabitStore.getState().logMissReason({
      habitId: 'h1',
      date: '2026-03-01',
      reason: 'FORGOT',
      note: '',
      useFreeze: false,
    });
    expect(missed).toBe(true);
    expect(useHabitStore.getState().logs.find((l) => l.date === '2026-03-01')?.status).toBe(
      'MISSED'
    );
    expect(mocks.triggerHaptic).toHaveBeenCalledWith('warning');
  });

  it('saves partial elapsed minutes on pause/stop, resumes from remaining time, and awards XP only on full DONE', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-15T09:00:00.000Z'));

    const autoHabit = makeHabit({
      id: 't1',
      trackingMode: 'DURATION',
      targetValue: 20,
      autoLogTimer: true,
    });
    useHabitStore.setState({ habits: [autoHabit], logs: [] });

    // 5s run then DONE -> no reward, stays PARTIAL
    useHabitStore.getState().startTimer('t1');
    vi.advanceTimersByTime(5_000);
    await useHabitStore.getState().completeTimer('t1');
    expect(useHabitStore.getState().activeTimers.t1).toBeUndefined();
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 't1')?.status).toBe('PARTIAL');
    expect(useGamificationStore.getState().xp).toBe(0);
    expect(useGamificationStore.getState().coins).toBe(50);

    // Clear and test exact 5m pause -> 5m PARTIAL, 0 XP
    useHabitStore.setState({ logs: [] });
    useHabitStore.getState().startTimer('t1');
    vi.advanceTimersByTime(300_000);
    useHabitStore.getState().pauseTimer('t1');
    await Promise.resolve();
    expect(useHabitStore.getState().activeTimers.t1?.elapsedSeconds).toBe(300);
    expect(useHabitStore.getState().activeTimers.t1?.loggedSeconds).toBe(300);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 't1')?.value).toBe(5);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 't1')?.status).toBe('PARTIAL');
    expect(useGamificationStore.getState().xp).toBe(0);

    // Calling completeTimer stops timer without double-counting or jumping to 20m
    await useHabitStore.getState().completeTimer('t1');
    expect(useHabitStore.getState().activeTimers.t1).toBeUndefined();
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 't1')?.value).toBe(5);
    expect(useGamificationStore.getState().xp).toBe(0);

    // Restarting after stop seeds elapsedSeconds & loggedSeconds from today's 5m log
    useHabitStore.getState().startTimer('t1');
    expect(useHabitStore.getState().activeTimers.t1?.elapsedSeconds).toBe(300);
    expect(useHabitStore.getState().activeTimers.t1?.loggedSeconds).toBe(300);

    // Run 2 more minutes then finish -> total 7m PARTIAL, still 0 XP
    vi.advanceTimersByTime(120_000);
    await useHabitStore.getState().completeTimer('t1');
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 't1')?.value).toBe(7);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 't1')?.status).toBe('PARTIAL');
    expect(useGamificationStore.getState().xp).toBe(0);

    // Finishing remaining 13m -> 20m DONE, awards full completeXp (15)
    await useHabitStore.getState().logValue('t1', today, 20);
    expect(useHabitStore.getState().logs.find((l) => l.habitId === 't1')?.status).toBe('DONE');
    expect(useGamificationStore.getState().xp).toBe(REWARD_CONSTANTS.completeXp);

    vi.useRealTimers();
  });

  it('saveHabit, archiveHabit, deleteHabit, and shiftReminder sync notifications', async () => {
    const h = makeHabit({ id: 'h1', title: 'Focus' });
    mocks.habitUpsert.mockResolvedValueOnce(h);
    mocks.habitList.mockResolvedValue([h]);
    mocks.habitListReminders.mockResolvedValue([
      { id: 'r1', habitId: 'h1', timeHhmm: '20:00', enabled: true },
    ]);

    await useHabitStore.getState().saveHabit({
      title: 'Focus',
      iconKind: 'ICON',
      iconValue: 'terminal',
      color: '#2EE59D',
      type: 'BUILD',
      trackingMode: 'BINARY',
      targetValue: 1,
      scheduleType: 'DAILY',
      reminderTimes: ['20:00'],
    });
    expect(mocks.syncHabitReminders).toHaveBeenCalledWith(h, ['20:00'], false);

    await useHabitStore.getState().shiftReminder('h1', '18:30');
    expect(mocks.habitShiftPrimaryReminder).toHaveBeenCalledWith('h1', '18:30');

    await useHabitStore.getState().archiveHabit('h1', true);
    expect(mocks.habitSetArchived).toHaveBeenCalledWith('h1', true);
    expect(mocks.cancelHabitReminders).toHaveBeenCalledWith('h1');

    await useHabitStore.getState().deleteHabit('h1');
    expect(mocks.habitRemove).toHaveBeenCalledWith('h1');
  });
});
