import { create } from 'zustand';
import { CategoryRepo } from '@/data/repositories/CategoryRepo';
import { HabitRepo } from '@/data/repositories/HabitRepo';
import { LogRepo } from '@/data/repositories/LogRepo';
import type {
  Category,
  Habit,
  HabitDraft,
  HabitLog,
  HabitReminder,
  MissReasonTag,
} from '@/data/types';
import { toDateKey } from '@/domain/dateUtils';
import { calculateHabitTelemetry, evaluateLogStatus } from '@/domain/streakEngine';
import { calculateLogRewards } from '@/domain/xpCalculator';
import { triggerHaptic } from '@/services/haptics';
import { cancelHabitReminders, syncHabitReminders } from '@/services/notifications';
import { useGamificationStore } from './useGamificationStore';
import { useSettingsStore } from './useSettingsStore';

export interface ActiveTimerState {
  habitId: string;
  startedAtMs: number;
  elapsedSeconds: number;
  loggedSeconds: number;
  running: boolean;
}

interface HabitStoreState {
  habits: Habit[];
  archivedHabits: Habit[];
  logs: HabitLog[];
  reminders: HabitReminder[];
  categories: Category[];
  activeTimers: Record<string, ActiveTimerState>;
  selectedCategoryId: string | null;
  loaded: boolean;
  reloadAll: () => Promise<void>;
  setSelectedCategory: (categoryId: string | null) => void;
  saveHabit: (draft: HabitDraft) => Promise<Habit>;
  archiveHabit: (id: string, archived: boolean) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  createCategory: (name: string) => Promise<Category>;
  shiftReminder: (habitId: string, timeHhmm: string) => Promise<void>;
  logValue: (habitId: string, date: string, value: number, note?: string | null) => Promise<void>;
  toggleBinary: (habitId: string, date?: string) => Promise<void>;
  incrementBy: (habitId: string, delta: number, date?: string) => Promise<void>;
  logMissReason: (params: {
    habitId: string;
    date: string;
    reason: MissReasonTag | null;
    note: string;
    useFreeze: boolean;
  }) => Promise<boolean>;
  applyFreeze: (habitId: string, date: string) => Promise<boolean>;
  startTimer: (habitId: string) => void;
  pauseTimer: (habitId: string) => void;
  resetTimer: (habitId: string) => void;
  completeTimer: (habitId: string) => Promise<void>;
}

export const useHabitStore = create<HabitStoreState>((set, get) => ({
  habits: [],
  archivedHabits: [],
  logs: [],
  reminders: [],
  categories: [],
  activeTimers: {},
  selectedCategoryId: null,
  loaded: false,

  reloadAll: async () => {
    const [allHabits, logs, reminders, categories] = await Promise.all([
      HabitRepo.list({ includeArchived: true }),
      LogRepo.listAll(),
      HabitRepo.listReminders(),
      CategoryRepo.list(),
    ]);
    set({
      habits: allHabits.filter((h) => !h.archived),
      archivedHabits: allHabits.filter((h) => h.archived),
      logs,
      reminders,
      categories,
      loaded: true,
    });
  },

  setSelectedCategory: (selectedCategoryId) => set({ selectedCategoryId }),

  saveHabit: async (draft) => {
    const saved = await HabitRepo.upsert(draft);
    await get().reloadAll();
    const today = toDateKey();
    const todayLog = get().logs.find((l) => l.habitId === saved.id && l.date === today);
    const times = get()
      .reminders.filter((r) => r.habitId === saved.id && r.enabled)
      .map((r) => r.timeHhmm);
    await syncHabitReminders(saved, times, todayLog?.status === 'DONE');
    return saved;
  },

  archiveHabit: async (id, archived) => {
    await HabitRepo.setArchived(id, archived);
    if (archived) {
      await cancelHabitReminders(id);
    }
    await get().reloadAll();
  },

  deleteHabit: async (id) => {
    await cancelHabitReminders(id);
    await HabitRepo.remove(id);
    await get().reloadAll();
  },

  createCategory: async (name) => {
    const cat = await CategoryRepo.create(name);
    await get().reloadAll();
    return cat;
  },

  shiftReminder: async (habitId, timeHhmm) => {
    await HabitRepo.shiftPrimaryReminder(habitId, timeHhmm);
    await get().reloadAll();
    const habit = get().habits.find((h) => h.id === habitId);
    if (habit) {
      const today = toDateKey();
      const todayLog = get().logs.find((l) => l.habitId === habitId && l.date === today);
      const times = get()
        .reminders.filter((r) => r.habitId === habitId && r.enabled)
        .map((r) => r.timeHhmm);
      await syncHabitReminders(habit, times, todayLog?.status === 'DONE');
    }
  },

  logValue: async (habitId, date, value, note) => {
    const habit = [...get().habits, ...get().archivedHabits].find((h) => h.id === habitId);
    if (!habit) return;

    const prevLog = get().logs.find((l) => l.habitId === habitId && l.date === date) ?? null;
    const status = evaluateLogStatus(habit, value);
    const saved = await LogRepo.upsert({
      habitId,
      date,
      value: Math.max(0, Number(value.toFixed(2))),
      status,
      missReason: status === 'MISSED' ? prevLog?.missReason ?? null : null,
      note: note !== undefined ? note : prevLog?.note ?? null,
    });

    const nextLogs = [
      saved,
      ...get().logs.filter((l) => !(l.habitId === habitId && l.date === date)),
    ];
    set({ logs: nextLogs });

    const today = toDateKey();
    const partialCounts = useSettingsStore.getState().partialCountsForStreak;
    const hLogs = nextLogs.filter((l) => l.habitId === habitId);
    const tel = calculateHabitTelemetry(habit, hLogs, today, {
      partialCountsForStreak: partialCounts,
    });

    const activeHabits = get().habits;
    const allDoneToday =
      activeHabits.length > 0 &&
      activeHabits.every((h) =>
        nextLogs.some((l) => l.habitId === h.id && l.date === today && l.status === 'DONE')
      );

    const gam = useGamificationStore.getState();
    const rewards = calculateLogRewards({
      previousStatus: prevLog?.status ?? null,
      nextStatus: status,
      previousXp: gam.xp,
      currentStreakAfter: tel.currentStreak,
      allActiveCompletedToday: allDoneToday,
      dailySweepAlreadyAwarded: gam.lastDailySweepDate === today,
    });

    if (rewards.xpDelta > 0 || rewards.coinsDelta > 0) {
      await gam.applyRewards(
        rewards.xpDelta,
        rewards.coinsDelta,
        rewards.hitDailySweep ? today : undefined
      );
      gam.pushToast(
        rewards.coinsDelta > 0
          ? `+${rewards.xpDelta} XP · +${rewards.coinsDelta} ◈`
          : `+${rewards.xpDelta} XP`,
        habit.color
      );
    }

    if (status === 'DONE') {
      void triggerHaptic('success');
      if (date === today && habit.quietReminderWhenDone) {
        await cancelHabitReminders(habit.id);
      }
    } else if (status === 'MISSED' || status === 'GRACE') {
      void triggerHaptic('warning');
    } else {
      void triggerHaptic('light');
    }

    await gam.checkBadges(activeHabits, nextLogs, today);
  },

  toggleBinary: async (habitId, date = toDateKey()) => {
    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;
    const prev = get().logs.find((l) => l.habitId === habitId && l.date === date);

    if (habit.type === 'QUIT' && habit.quitSubmode === 'ABSTAIN') {
      if (prev?.status === 'DONE') {
        await get().logValue(habitId, date, 1);
      } else {
        await get().logValue(habitId, date, 0);
      }
      return;
    }

    if (prev?.status === 'DONE') {
      await LogRepo.remove(habitId, date);
      set({
        logs: get().logs.filter((l) => !(l.habitId === habitId && l.date === date)),
      });
      void triggerHaptic('light');
      return;
    }
    await get().logValue(habitId, date, habit.targetValue || 1);
  },

  incrementBy: async (habitId, delta, date = toDateKey()) => {
    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;
    const prev = get().logs.find((l) => l.habitId === habitId && l.date === date);
    const current = prev && prev.status !== 'FROZEN' ? prev.value : 0;
    await get().logValue(habitId, date, Math.max(0, current + delta));
  },

  logMissReason: async ({ habitId, date, reason, note, useFreeze }) => {
    if (useFreeze) {
      const ok = await useGamificationStore.getState().spendFreezeToken();
      if (!ok) return false;
      const saved = await LogRepo.upsert({
        habitId,
        date,
        value: 0,
        status: 'FROZEN',
        missReason: reason,
        note,
      });
      const nextLogs = [
        saved,
        ...get().logs.filter((l) => !(l.habitId === habitId && l.date === date)),
      ];
      set({ logs: nextLogs });
      void triggerHaptic('medium');
      await useGamificationStore.getState().checkBadges(get().habits, nextLogs, toDateKey());
      return true;
    }

    const saved = await LogRepo.upsert({
      habitId,
      date,
      value: 0,
      status: 'MISSED',
      missReason: reason,
      note,
    });
    set({
      logs: [
        saved,
        ...get().logs.filter((l) => !(l.habitId === habitId && l.date === date)),
      ],
    });
    void triggerHaptic('warning');
    return true;
  },

  applyFreeze: async (habitId, date) => {
    const prev = get().logs.find((l) => l.habitId === habitId && l.date === date);
    return get().logMissReason({
      habitId,
      date,
      reason: prev?.missReason ?? null,
      note: prev?.note ?? '',
      useFreeze: true,
    });
  },

  startTimer: (habitId) => {
    const existing = get().activeTimers[habitId];
    let baseSeconds = existing?.elapsedSeconds ?? 0;
    let loggedSeconds = existing?.loggedSeconds ?? 0;

    if (!existing) {
      const today = toDateKey();
      const prev = get().logs.find((l) => l.habitId === habitId && l.date === today);
      if (prev && prev.status !== 'FROZEN' && prev.value > 0) {
        const seeded = Math.round(prev.value * 60);
        baseSeconds = seeded;
        loggedSeconds = seeded;
      }
    }

    set({
      activeTimers: {
        ...get().activeTimers,
        [habitId]: {
          habitId,
          startedAtMs: Date.now(),
          elapsedSeconds: baseSeconds,
          loggedSeconds,
          running: true,
        },
      },
    });
    void triggerHaptic('light');
  },

  pauseTimer: (habitId) => {
    const existing = get().activeTimers[habitId];
    if (!existing || !existing.running) return;
    const added = Math.max(0, Math.floor((Date.now() - existing.startedAtMs) / 1000));
    const totalSec = existing.elapsedSeconds + added;
    const deltaSec = Math.max(0, totalSec - (existing.loggedSeconds ?? 0));

    set({
      activeTimers: {
        ...get().activeTimers,
        [habitId]: {
          habitId,
          startedAtMs: Date.now(),
          elapsedSeconds: totalSec,
          loggedSeconds: totalSec,
          running: false,
        },
      },
    });

    if (deltaSec > 0 && get().habits.some((h) => h.id === habitId)) {
      const today = toDateKey();
      const prev = get().logs.find((l) => l.habitId === habitId && l.date === today);
      const baseVal = prev && prev.status !== 'FROZEN' ? prev.value : 0;
      const addedMinutes = Math.max(0.01, Number((deltaSec / 60).toFixed(2)));
      void get().logValue(habitId, today, Number((baseVal + addedMinutes).toFixed(2)));
    }
    void triggerHaptic('light');
  },

  resetTimer: (habitId) => {
    const next = { ...get().activeTimers };
    delete next[habitId];
    set({ activeTimers: next });
  },

  completeTimer: async (habitId) => {
    const existing = get().activeTimers[habitId];
    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;
    let totalSec = existing?.elapsedSeconds ?? 0;
    if (existing?.running) {
      totalSec += Math.max(0, Math.floor((Date.now() - existing.startedAtMs) / 1000));
    }
    const deltaSec = Math.max(0, totalSec - (existing?.loggedSeconds ?? 0));
    get().resetTimer(habitId);

    if (deltaSec > 0) {
      const today = toDateKey();
      const prev = get().logs.find((l) => l.habitId === habitId && l.date === today);
      const baseVal = prev && prev.status !== 'FROZEN' ? prev.value : 0;
      const addedMinutes = Math.max(0.01, Number((deltaSec / 60).toFixed(2)));
      await get().logValue(habitId, today, Number((baseVal + addedMinutes).toFixed(2)));
    }
  },
}));
