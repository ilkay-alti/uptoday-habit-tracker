import { getDb } from '@/data/db';
import type { HabitLog, LogStatus, MissReasonTag } from '@/data/types';
import { generateId } from './id';

interface LogRow {
  id: string;
  habit_id: string;
  date: string;
  value: number;
  status: LogStatus;
  miss_reason: MissReasonTag | null;
  note: string | null;
  updated_at: string;
}

function mapLogRow(row: LogRow): HabitLog {
  return {
    id: row.id,
    habitId: row.habit_id,
    date: row.date,
    value: row.value,
    status: row.status,
    missReason: row.miss_reason,
    note: row.note,
    updatedAt: row.updated_at,
  };
}

export const LogRepo = {
  async listAll(): Promise<HabitLog[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<LogRow>(
      'SELECT * FROM habit_logs ORDER BY date DESC'
    );
    return rows.map(mapLogRow);
  },

  async listByHabit(habitId: string): Promise<HabitLog[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<LogRow>(
      'SELECT * FROM habit_logs WHERE habit_id = ? ORDER BY date DESC',
      [habitId]
    );
    return rows.map(mapLogRow);
  },

  async get(habitId: string, date: string): Promise<HabitLog | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<LogRow>(
      'SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?',
      [habitId, date]
    );
    return row ? mapLogRow(row) : null;
  },

  async upsert(input: {
    habitId: string;
    date: string;
    value: number;
    status: LogStatus;
    missReason?: MissReasonTag | null;
    note?: string | null;
  }): Promise<HabitLog> {
    const db = await getDb();
    const updatedAt = new Date().toISOString();
    const id = generateId();

    await db.runAsync(
      `INSERT INTO habit_logs (id, habit_id, date, value, status, miss_reason, note, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(habit_id, date) DO UPDATE SET
         value = excluded.value,
         status = excluded.status,
         miss_reason = excluded.miss_reason,
         note = excluded.note,
         updated_at = excluded.updated_at`,
      [
        id,
        input.habitId,
        input.date,
        input.value,
        input.status,
        input.missReason ?? null,
        input.note?.trim() || null,
        updatedAt,
      ]
    );

    const saved = await LogRepo.get(input.habitId, input.date);
    if (!saved) throw new Error('Failed to load saved log');
    return saved;
  },

  async remove(habitId: string, date: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?', [habitId, date]);
  },
};
