import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setDbForTests, type SqlDb } from '../db';
import { loadDemoData } from '../demoSeed';
import { CategoryRepo } from '../repositories/CategoryRepo';
import { HabitRepo } from '../repositories/HabitRepo';
import { LogRepo } from '../repositories/LogRepo';
import { ProgressRepo } from '../repositories/ProgressRepo';

interface MockState {
  habits: Map<string, Record<string, unknown>>;
  habitCategories: Set<string>;
  habitReminders: Map<string, Record<string, unknown>>;
  habitLogs: Map<string, Record<string, unknown>>;
  categories: Map<string, Record<string, unknown>>;
  badges: Map<string, Record<string, unknown>>;
  progress: Record<string, unknown>;
}

function createMockSqlDb(): SqlDb {
  const state: MockState = {
    habits: new Map(),
    habitCategories: new Set(),
    habitReminders: new Map(),
    habitLogs: new Map(),
    categories: new Map([
      ['cat-focus', { id: 'cat-focus', name: 'Focus', is_system: 1, sort_order: 0 }],
      ['cat-health', { id: 'cat-health', name: 'Health', is_system: 1, sort_order: 1 }],
    ]),
    badges: new Map(),
    progress: {
      id: 1,
      xp: 0,
      level: 1,
      coins: 50,
      freeze_tokens: 1,
      active_theme: 'obsidian_telemetry',
      active_cell_shape: 'squircle',
      unlocked_items_json: '[]',
      is_pro: 0,
      partial_counts_for_streak: 0,
      week_starts_on: 1,
      haptics_enabled: 1,
      language: 'tr',
    },
  };

  const norm = (sql: string) => sql.replace(/\s+/g, ' ').trim();

  const db = {
    async execAsync() {
      return undefined;
    },
    async getFirstAsync(rawSql: string, params: unknown[] = []) {
      const sql = norm(rawSql);
      if (sql.startsWith('SELECT * FROM habits WHERE id = ?')) {
        return state.habits.get(String(params[0])) ?? null;
      }
      if (sql.startsWith('SELECT COUNT(*) as cnt FROM habits')) {
        return { cnt: state.habits.size };
      }
      if (sql.startsWith('SELECT id FROM habit_reminders WHERE habit_id = ?')) {
        const list = [...state.habitReminders.values()]
          .filter((r) => r.habit_id === params[0])
          .sort((a, b) => String(a.time_hhmm).localeCompare(String(b.time_hhmm)));
        return list[0] ? { id: list[0].id } : null;
      }
      if (sql.startsWith('SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?')) {
        return state.habitLogs.get(`${String(params[0])}|${String(params[1])}`) ?? null;
      }
      if (sql.startsWith('SELECT * FROM categories WHERE LOWER(name) = LOWER(?)')) {
        const target = String(params[0]).toLowerCase();
        return (
          [...state.categories.values()].find((c) => String(c.name).toLowerCase() === target) ??
          null
        );
      }
      if (sql.startsWith('SELECT MAX(sort_order) as m FROM categories')) {
        const max = [...state.categories.values()].reduce(
          (acc, c) => Math.max(acc, Number(c.sort_order)),
          0
        );
        return { m: max };
      }
      if (sql.startsWith('SELECT * FROM user_progress WHERE id = 1')) {
        return { ...state.progress };
      }
      if (sql.startsWith('SELECT * FROM badges WHERE code = ?')) {
        return state.badges.get(String(params[0])) ?? null;
      }
      return null;
    },
    async getAllAsync(rawSql: string, params: unknown[] = []) {
      const sql = norm(rawSql);
      if (sql.startsWith('SELECT * FROM habits WHERE archived = 0')) {
        return [...state.habits.values()]
          .filter((h) => h.archived === 0)
          .sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
      }
      if (sql.startsWith('SELECT * FROM habits ORDER BY archived ASC')) {
        return [...state.habits.values()].sort(
          (a, b) => Number(a.archived) - Number(b.archived) || Number(a.sort_order) - Number(b.sort_order)
        );
      }
      if (sql.startsWith('SELECT habit_id, category_id FROM habit_categories')) {
        return [...state.habitCategories].map((k) => {
          const [habit_id, category_id] = k.split('|');
          return { habit_id, category_id };
        });
      }
      if (sql.startsWith('SELECT category_id FROM habit_categories WHERE habit_id = ?')) {
        return [...state.habitCategories]
          .filter((k) => k.startsWith(`${String(params[0])}|`))
          .map((k) => ({ category_id: k.split('|')[1] }));
      }
      if (sql.startsWith('SELECT * FROM habit_reminders WHERE habit_id = ?')) {
        return [...state.habitReminders.values()]
          .filter((r) => r.habit_id === params[0])
          .sort((a, b) => String(a.time_hhmm).localeCompare(String(b.time_hhmm)));
      }
      if (sql.startsWith('SELECT * FROM habit_reminders ORDER BY')) {
        return [...state.habitReminders.values()].sort((a, b) =>
          String(a.time_hhmm).localeCompare(String(b.time_hhmm))
        );
      }
      if (sql.startsWith('SELECT * FROM habit_logs WHERE habit_id = ?')) {
        return [...state.habitLogs.values()]
          .filter((l) => l.habit_id === params[0])
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      }
      if (sql.startsWith('SELECT * FROM habit_logs ORDER BY')) {
        return [...state.habitLogs.values()].sort((a, b) =>
          String(b.date).localeCompare(String(a.date))
        );
      }
      if (sql.startsWith('SELECT * FROM categories ORDER BY')) {
        return [...state.categories.values()].sort(
          (a, b) =>
            Number(a.sort_order) - Number(b.sort_order) ||
            String(a.name).localeCompare(String(b.name))
        );
      }
      if (sql.startsWith('SELECT * FROM badges ORDER BY')) {
        return [...state.badges.values()].sort((a, b) =>
          String(b.unlocked_at).localeCompare(String(a.unlocked_at))
        );
      }
      return [];
    },
    async runAsync(rawSql: string, params: unknown[] = []) {
      const sql = norm(rawSql);
      if (sql.startsWith('INSERT INTO habits (')) {
        const [
          id,
          title,
          description,
          icon_kind,
          icon_value,
          color,
          type,
          quit_submode,
          tracking_mode,
          target_value,
          unit,
          decimal_precision,
          quick_step,
          presets_json,
          min_viable_goal,
          grace_limit,
          timer_style,
          auto_log_timer,
          keep_screen_awake,
          money_saved_per_day,
          trigger_note,
          schedule_type,
          schedule_config_json,
          streak_goal,
          auto_freeze,
          quiet_reminder_when_done,
          sort_order,
          created_at,
        ] = params;
        state.habits.set(String(id), {
          id,
          title,
          description,
          icon_kind,
          icon_value,
          color,
          type,
          quit_submode,
          tracking_mode,
          target_value,
          unit,
          decimal_precision,
          quick_step,
          presets_json,
          min_viable_goal,
          grace_limit,
          timer_style,
          auto_log_timer,
          keep_screen_awake,
          money_saved_per_day,
          trigger_note,
          schedule_type,
          schedule_config_json,
          streak_goal,
          auto_freeze,
          quiet_reminder_when_done,
          archived: 0,
          sort_order,
          created_at,
        });
      } else if (sql.startsWith('UPDATE habits SET title =')) {
        const id = String(params[25]);
        const prev = state.habits.get(id);
        if (prev) {
          state.habits.set(id, {
            ...prev,
            title: params[0],
            description: params[1],
            icon_kind: params[2],
            icon_value: params[3],
            color: params[4],
            type: params[5],
            quit_submode: params[6],
            tracking_mode: params[7],
            target_value: params[8],
            unit: params[9],
            decimal_precision: params[10],
            quick_step: params[11],
            presets_json: params[12],
            min_viable_goal: params[13],
            grace_limit: params[14],
            timer_style: params[15],
            auto_log_timer: params[16],
            keep_screen_awake: params[17],
            money_saved_per_day: params[18],
            trigger_note: params[19],
            schedule_type: params[20],
            schedule_config_json: params[21],
            streak_goal: params[22],
            auto_freeze: params[23],
            quiet_reminder_when_done: params[24],
          });
        }
      } else if (sql.startsWith('UPDATE habits SET archived = ? WHERE id = ?')) {
        const prev = state.habits.get(String(params[1]));
        if (prev) prev.archived = params[0];
      } else if (sql.startsWith('DELETE FROM habits WHERE id = ?')) {
        const id = String(params[0]);
        state.habits.delete(id);
        for (const key of [...state.habitCategories]) {
          if (key.startsWith(`${id}|`)) state.habitCategories.delete(key);
        }
        for (const [rid, r] of [...state.habitReminders]) {
          if (r.habit_id === id) state.habitReminders.delete(rid);
        }
        for (const [lid, l] of [...state.habitLogs]) {
          if (l.habit_id === id) state.habitLogs.delete(lid);
        }
      } else if (sql.startsWith('DELETE FROM habit_categories WHERE habit_id = ?')) {
        const id = String(params[0]);
        for (const key of [...state.habitCategories]) {
          if (key.startsWith(`${id}|`)) state.habitCategories.delete(key);
        }
      } else if (sql.startsWith('INSERT OR IGNORE INTO habit_categories')) {
        state.habitCategories.add(`${String(params[0])}|${String(params[1])}`);
      } else if (sql.startsWith('DELETE FROM habit_reminders WHERE habit_id = ?')) {
        const id = String(params[0]);
        for (const [rid, r] of [...state.habitReminders]) {
          if (r.habit_id === id) state.habitReminders.delete(rid);
        }
      } else if (sql.startsWith('INSERT INTO habit_reminders')) {
        state.habitReminders.set(String(params[0]), {
          id: params[0],
          habit_id: params[1],
          time_hhmm: params[2],
          enabled: 1,
        });
      } else if (sql.startsWith('UPDATE habit_reminders SET time_hhmm =')) {
        const row = state.habitReminders.get(String(params[1]));
        if (row) {
          row.time_hhmm = params[0];
          row.enabled = 1;
        }
      } else if (sql.startsWith('INSERT INTO habit_logs')) {
        const [id, habit_id, date, value, status, miss_reason, note, updated_at] = params;
        const key = `${String(habit_id)}|${String(date)}`;
        const prev = state.habitLogs.get(key);
        state.habitLogs.set(key, {
          id: prev?.id ?? id,
          habit_id,
          date,
          value,
          status,
          miss_reason,
          note,
          updated_at,
        });
      } else if (sql.startsWith('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?')) {
        state.habitLogs.delete(`${String(params[0])}|${String(params[1])}`);
      } else if (sql.startsWith('INSERT INTO categories')) {
        state.categories.set(String(params[0]), {
          id: params[0],
          name: params[1],
          is_system: 0,
          sort_order: params[2],
        });
      } else if (sql.startsWith('DELETE FROM categories WHERE id = ? AND is_system = 0')) {
        const existing = state.categories.get(String(params[0]));
        if (existing && existing.is_system === 0) {
          state.categories.delete(String(params[0]));
        }
      } else if (sql.startsWith('UPDATE user_progress SET')) {
        state.progress = {
          id: 1,
          xp: params[0],
          level: params[1],
          coins: params[2],
          freeze_tokens: params[3],
          active_theme: params[4],
          active_cell_shape: params[5],
          unlocked_items_json: params[6],
          is_pro: params[7],
          partial_counts_for_streak: params[8],
          week_starts_on: params[9],
          haptics_enabled: params[10],
          language: params[11],
        };
      } else if (sql.startsWith('INSERT OR IGNORE INTO badges')) {
        const code = String(params[1]);
        if (!state.badges.has(code)) {
          state.badges.set(code, {
            id: params[0],
            code,
            unlocked_at: params[2],
          });
        }
      }
      return { changes: 1, lastInsertRowId: 1 };
    },
  };

  return db as unknown as SqlDb;
}

describe('SQLite repositories and demoSeed', () => {
  beforeEach(() => {
    setDbForTests(createMockSqlDb());
  });

  afterEach(() => {
    setDbForTests(null);
  });

  it('HabitRepo: inserts, updates, caps reminders at 3, shifts reminder, archives, and cascades delete', async () => {
    const created = await HabitRepo.upsert({
      id: 'h1',
      title: '  Deep Work  ',
      iconKind: 'ICON',
      iconValue: 'terminal',
      color: '#2EE59D',
      type: 'BUILD',
      trackingMode: 'DURATION',
      targetValue: 45,
      presets: [15, 30, 45],
      scheduleType: 'DAILY',
      categoryIds: ['cat-focus'],
      reminderTimes: ['08:00', '12:00', '18:00', '22:00'],
    });

    expect(created.title).toBe('Deep Work');
    expect(created.categoryIds).toEqual(['cat-focus']);
    expect(created.presets).toEqual([15, 30, 45]);
    expect(await HabitRepo.listReminders('h1')).toHaveLength(3);

    // Shift primary reminder updates earliest slot
    await HabitRepo.shiftPrimaryReminder('h1', '09:30');
    expect((await HabitRepo.listReminders('h1')).map((r) => r.timeHhmm)).toEqual([
      '09:30',
      '12:00',
      '18:00',
    ]);

    // Shift reminder for habit with none inserts a new reminder
    await HabitRepo.upsert({
      id: 'h2',
      title: 'No Smoking',
      iconKind: 'ICON',
      iconValue: 'shield',
      color: '#FF5468',
      type: 'QUIT',
      trackingMode: 'BINARY',
      targetValue: 0,
      scheduleType: 'DAILY',
    });
    expect((await HabitRepo.getById('h2'))?.quitSubmode).toBe('ABSTAIN');
    await HabitRepo.shiftPrimaryReminder('h2', '20:00');
    expect((await HabitRepo.listReminders('h2')).map((r) => r.timeHhmm)).toEqual(['20:00']);

    // Archive hides from default list
    await HabitRepo.setArchived('h2', true);
    expect((await HabitRepo.list()).map((h) => h.id)).toEqual(['h1']);
    expect((await HabitRepo.list({ includeArchived: true })).map((h) => h.id)).toEqual(['h1', 'h2']);

    // Delete cascades logs & reminders
    await LogRepo.upsert({ habitId: 'h1', date: '2026-03-15', value: 45, status: 'DONE' });
    await HabitRepo.remove('h1');
    expect(await HabitRepo.getById('h1')).toBeNull();
    expect(await HabitRepo.listReminders('h1')).toEqual([]);
    expect(await LogRepo.listByHabit('h1')).toEqual([]);
  });

  it('LogRepo: upserts with conflict update, trims empty note to null, and removes logs', async () => {
    await LogRepo.upsert({
      habitId: 'h1',
      date: '2026-03-15',
      value: 1,
      status: 'PARTIAL',
      note: '   ',
    });
    const first = await LogRepo.get('h1', '2026-03-15');
    expect(first?.status).toBe('PARTIAL');
    expect(first?.note).toBeNull();

    // Conflict update preserves row id and updates values
    const updated = await LogRepo.upsert({
      habitId: 'h1',
      date: '2026-03-15',
      value: 2.5,
      status: 'DONE',
      note: '  Completed  ',
    });
    expect(updated.id).toBe(first?.id);
    expect(updated.value).toBe(2.5);
    expect(updated.note).toBe('Completed');

    await LogRepo.remove('h1', '2026-03-15');
    expect(await LogRepo.get('h1', '2026-03-15')).toBeNull();
  });

  it('CategoryRepo: deduplicates case-insensitively and protects system categories from deletion', async () => {
    const dup = await CategoryRepo.create('  focus ');
    expect(dup.id).toBe('cat-focus');
    expect(dup.isSystem).toBe(true);

    const custom = await CategoryRepo.create('Reading');
    expect(custom.isSystem).toBe(false);

    await CategoryRepo.remove('cat-focus');
    expect((await CategoryRepo.list()).some((c) => c.id === 'cat-focus')).toBe(true);

    await CategoryRepo.remove(custom.id);
    expect((await CategoryRepo.list()).some((c) => c.id === custom.id)).toBe(false);
  });

  it('ProgressRepo: updates fields, persists unlocked items JSON, and unlocks badges idempotently', async () => {
    const initial = await ProgressRepo.get();
    expect(initial.coins).toBe(50);

    const updated = await ProgressRepo.update({
      xp: 350,
      level: 3,
      unlockedItems: ['shape_dot'],
      isPro: true,
      language: 'en',
    });
    expect(updated.unlockedItems).toEqual(['shape_dot']);
    expect(updated.isPro).toBe(true);
    expect(updated.language).toBe('en');

    const b1 = await ProgressRepo.unlockBadge('7_DAY_CHAIN');
    const b2 = await ProgressRepo.unlockBadge('7_DAY_CHAIN');
    expect(b1.id).toBe(b2.id);
    expect(await ProgressRepo.listBadges()).toHaveLength(1);
  });

  it('loadDemoData seeds all 5 demo habits and is idempotent on repeat calls', async () => {
    await loadDemoData();
    const habitsAfterFirst = await HabitRepo.list();
    const logsAfterFirst = await LogRepo.listAll();
    expect(habitsAfterFirst).toHaveLength(5);
    expect(logsAfterFirst.length).toBeGreaterThan(250);
    expect((await ProgressRepo.get()).xp).toBe(420);
    expect((await ProgressRepo.listBadges()).map((b) => b.code)).toEqual(
      expect.arrayContaining(['FIRST_CHAIN', '7_DAY_CHAIN', 'BAD_DAY_SAVER'])
    );

    // Second invocation must be a no-op
    await loadDemoData();
    expect(await HabitRepo.list()).toHaveLength(5);
    expect(await LogRepo.listAll()).toHaveLength(logsAfterFirst.length);
  });
});
