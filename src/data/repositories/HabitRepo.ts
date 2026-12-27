import { getDb } from '@/data/db';
import type {
  Habit,
  HabitDraft,
  HabitReminder,
  HabitType,
  IconKind,
  QuitSubmode,
  ScheduleConfig,
  ScheduleType,
  TimerStyle,
  TrackingMode,
} from '@/data/types';
import { generateId } from './id';

interface HabitRow {
  id: string;
  title: string;
  description: string | null;
  icon_kind: IconKind;
  icon_value: string;
  color: string;
  type: HabitType;
  quit_submode: QuitSubmode | null;
  tracking_mode: TrackingMode;
  target_value: number;
  unit: string | null;
  decimal_precision: number;
  quick_step: number;
  presets_json: string;
  min_viable_goal: number | null;
  grace_limit: number | null;
  timer_style: TimerStyle;
  auto_log_timer: number;
  keep_screen_awake: number;
  money_saved_per_day: number | null;
  trigger_note: string | null;
  schedule_type: ScheduleType;
  schedule_config_json: string;
  streak_goal: number | null;
  auto_freeze: number;
  quiet_reminder_when_done: number;
  archived: number;
  sort_order: number;
  created_at: string;
}

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapHabitRow(row: HabitRow, categoryIds: string[]): Habit {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    iconKind: row.icon_kind,
    iconValue: row.icon_value,
    color: row.color,
    type: row.type,
    quitSubmode: row.quit_submode,
    trackingMode: row.tracking_mode,
    targetValue: row.target_value,
    unit: row.unit,
    decimalPrecision: row.decimal_precision,
    quickStep: row.quick_step,
    presets: parseJson<number[]>(row.presets_json, []),
    minViableGoal: row.min_viable_goal,
    graceLimit: row.grace_limit,
    timerStyle: row.timer_style,
    autoLogTimer: row.auto_log_timer === 1,
    keepScreenAwake: row.keep_screen_awake === 1,
    moneySavedPerDay: row.money_saved_per_day,
    triggerNote: row.trigger_note,
    scheduleType: row.schedule_type,
    scheduleConfig: parseJson<ScheduleConfig>(row.schedule_config_json, {}),
    streakGoal: row.streak_goal,
    autoFreeze: row.auto_freeze === 1,
    quietReminderWhenDone: row.quiet_reminder_when_done === 1,
    archived: row.archived === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    categoryIds,
  };
}

export const HabitRepo = {
  async list(options: { includeArchived?: boolean } = {}): Promise<Habit[]> {
    const db = await getDb();
    const sql = options.includeArchived
      ? 'SELECT * FROM habits ORDER BY archived ASC, sort_order ASC, created_at ASC'
      : 'SELECT * FROM habits WHERE archived = 0 ORDER BY sort_order ASC, created_at ASC';
    const [rows, joins] = await Promise.all([
      db.getAllAsync<HabitRow>(sql),
      db.getAllAsync<{ habit_id: string; category_id: string }>(
        'SELECT habit_id, category_id FROM habit_categories'
      ),
    ]);
    const catMap = new Map<string, string[]>();
    for (const j of joins) {
      const list = catMap.get(j.habit_id) ?? [];
      list.push(j.category_id);
      catMap.set(j.habit_id, list);
    }
    return rows.map((r) => mapHabitRow(r, catMap.get(r.id) ?? []));
  },

  async getById(id: string): Promise<Habit | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<HabitRow>('SELECT * FROM habits WHERE id = ?', [id]);
    if (!row) return null;
    const joins = await db.getAllAsync<{ category_id: string }>(
      'SELECT category_id FROM habit_categories WHERE habit_id = ?',
      [id]
    );
    return mapHabitRow(
      row,
      joins.map((j) => j.category_id)
    );
  },

  async upsert(draft: HabitDraft): Promise<Habit> {
    const db = await getDb();
    const id = draft.id ?? generateId();
    const existing = draft.id ? await HabitRepo.getById(draft.id) : null;
    const countRow = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM habits');
    const createdAt = existing?.createdAt ?? new Date().toISOString();
    const sortOrder = existing?.sortOrder ?? countRow?.cnt ?? 0;

    if (existing) {
      await db.runAsync(
        `UPDATE habits SET
          title = ?, description = ?, icon_kind = ?, icon_value = ?, color = ?,
          type = ?, quit_submode = ?, tracking_mode = ?, target_value = ?, unit = ?,
          decimal_precision = ?, quick_step = ?, presets_json = ?, min_viable_goal = ?,
          grace_limit = ?, timer_style = ?, auto_log_timer = ?, keep_screen_awake = ?,
          money_saved_per_day = ?, trigger_note = ?, schedule_type = ?,
          schedule_config_json = ?, streak_goal = ?, auto_freeze = ?,
          quiet_reminder_when_done = ?
        WHERE id = ?`,
        [
          draft.title.trim(),
          draft.description?.trim() || null,
          draft.iconKind,
          draft.iconValue,
          draft.color,
          draft.type,
          draft.type === 'QUIT' ? (draft.quitSubmode ?? 'ABSTAIN') : null,
          draft.trackingMode,
          draft.targetValue,
          draft.unit?.trim() || null,
          draft.decimalPrecision ?? 1,
          draft.quickStep ?? 1,
          JSON.stringify(draft.presets ?? []),
          draft.minViableGoal ?? null,
          draft.graceLimit ?? null,
          draft.timerStyle ?? 'COUNTDOWN',
          draft.autoLogTimer === false ? 0 : 1,
          draft.keepScreenAwake === false ? 0 : 1,
          draft.moneySavedPerDay ?? null,
          draft.triggerNote?.trim() || null,
          draft.scheduleType,
          JSON.stringify(draft.scheduleConfig ?? {}),
          draft.streakGoal ?? null,
          draft.autoFreeze ? 1 : 0,
          draft.quietReminderWhenDone === false ? 0 : 1,
          id,
        ]
      );
    } else {
      await db.runAsync(
        `INSERT INTO habits (
          id, title, description, icon_kind, icon_value, color, type, quit_submode,
          tracking_mode, target_value, unit, decimal_precision, quick_step, presets_json,
          min_viable_goal, grace_limit, timer_style, auto_log_timer, keep_screen_awake,
          money_saved_per_day, trigger_note, schedule_type, schedule_config_json,
          streak_goal, auto_freeze, quiet_reminder_when_done, archived, sort_order, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        [
          id,
          draft.title.trim(),
          draft.description?.trim() || null,
          draft.iconKind,
          draft.iconValue,
          draft.color,
          draft.type,
          draft.type === 'QUIT' ? (draft.quitSubmode ?? 'ABSTAIN') : null,
          draft.trackingMode,
          draft.targetValue,
          draft.unit?.trim() || null,
          draft.decimalPrecision ?? 1,
          draft.quickStep ?? 1,
          JSON.stringify(draft.presets ?? []),
          draft.minViableGoal ?? null,
          draft.graceLimit ?? null,
          draft.timerStyle ?? 'COUNTDOWN',
          draft.autoLogTimer === false ? 0 : 1,
          draft.keepScreenAwake === false ? 0 : 1,
          draft.moneySavedPerDay ?? null,
          draft.triggerNote?.trim() || null,
          draft.scheduleType,
          JSON.stringify(draft.scheduleConfig ?? {}),
          draft.streakGoal ?? null,
          draft.autoFreeze ? 1 : 0,
          draft.quietReminderWhenDone === false ? 0 : 1,
          sortOrder,
          createdAt,
        ]
      );
    }

    if (draft.categoryIds !== undefined) {
      await db.runAsync('DELETE FROM habit_categories WHERE habit_id = ?', [id]);
      for (const catId of draft.categoryIds) {
        await db.runAsync(
          'INSERT OR IGNORE INTO habit_categories (habit_id, category_id) VALUES (?, ?)',
          [id, catId]
        );
      }
    }

    if (draft.reminderTimes !== undefined) {
      await db.runAsync('DELETE FROM habit_reminders WHERE habit_id = ?', [id]);
      for (const hhmm of draft.reminderTimes.slice(0, 3)) {
        await db.runAsync(
          'INSERT INTO habit_reminders (id, habit_id, time_hhmm, enabled) VALUES (?, ?, ?, 1)',
          [generateId(), id, hhmm]
        );
      }
    }

    const saved = await HabitRepo.getById(id);
    if (!saved) throw new Error('Failed to load saved habit');
    return saved;
  },

  async setArchived(id: string, archived: boolean): Promise<void> {
    const db = await getDb();
    await db.runAsync('UPDATE habits SET archived = ? WHERE id = ?', [archived ? 1 : 0, id]);
  },

  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM habits WHERE id = ?', [id]);
  },

  async listReminders(habitId?: string): Promise<HabitReminder[]> {
    const db = await getDb();
    const rows = habitId
      ? await db.getAllAsync<{
          id: string;
          habit_id: string;
          time_hhmm: string;
          enabled: number;
        }>('SELECT * FROM habit_reminders WHERE habit_id = ? ORDER BY time_hhmm ASC', [habitId])
      : await db.getAllAsync<{
          id: string;
          habit_id: string;
          time_hhmm: string;
          enabled: number;
        }>('SELECT * FROM habit_reminders ORDER BY time_hhmm ASC');

    return rows.map((r) => ({
      id: r.id,
      habitId: r.habit_id,
      timeHhmm: r.time_hhmm,
      enabled: r.enabled === 1,
    }));
  },

  async shiftPrimaryReminder(habitId: string, timeHhmm: string): Promise<void> {
    const db = await getDb();
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM habit_reminders WHERE habit_id = ? ORDER BY time_hhmm ASC LIMIT 1',
      [habitId]
    );
    if (existing) {
      await db.runAsync(
        'UPDATE habit_reminders SET time_hhmm = ?, enabled = 1 WHERE id = ?',
        [timeHhmm, existing.id]
      );
    } else {
      await db.runAsync(
        'INSERT INTO habit_reminders (id, habit_id, time_hhmm, enabled) VALUES (?, ?, ?, 1)',
        [generateId(), habitId, timeHhmm]
      );
    }
  },
};
