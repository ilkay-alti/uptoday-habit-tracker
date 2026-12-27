import { getDb } from '@/data/db';
import type { BadgeCode, Locale, UnlockedBadge, UserProgress } from '@/data/types';
import type { CellShape, ThemeId } from '@/theme/tokens';
import { generateId } from './id';

interface ProgressRow {
  id: 1;
  xp: number;
  level: number;
  coins: number;
  freeze_tokens: number;
  active_theme: ThemeId;
  active_cell_shape: CellShape;
  unlocked_items_json: string;
  is_pro: number;
  partial_counts_for_streak: number;
  week_starts_on: 0 | 1;
  haptics_enabled: number;
  language: Locale;
}

function mapProgress(row: ProgressRow): UserProgress {
  let unlockedItems: string[] = [];
  try {
    const parsed = JSON.parse(row.unlocked_items_json) as unknown;
    if (Array.isArray(parsed)) {
      unlockedItems = parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    unlockedItems = [];
  }
  return {
    id: 1,
    xp: row.xp,
    level: row.level,
    coins: row.coins,
    freezeTokens: row.freeze_tokens,
    activeTheme: row.active_theme,
    activeCellShape: row.active_cell_shape,
    unlockedItems,
    isPro: row.is_pro === 1,
    partialCountsForStreak: row.partial_counts_for_streak === 1,
    weekStartsOn: row.week_starts_on === 0 ? 0 : 1,
    hapticsEnabled: row.haptics_enabled === 1,
    language: row.language === 'en' ? 'en' : 'tr',
  };
}

export const ProgressRepo = {
  async get(): Promise<UserProgress> {
    const db = await getDb();
    const row = await db.getFirstAsync<ProgressRow>('SELECT * FROM user_progress WHERE id = 1');
    if (!row) {
      throw new Error('user_progress row missing');
    }
    return mapProgress(row);
  },

  async update(patch: Partial<Omit<UserProgress, 'id'>>): Promise<UserProgress> {
    const db = await getDb();
    const current = await ProgressRepo.get();
    const next: UserProgress = { ...current, ...patch, id: 1 };
    await db.runAsync(
      `UPDATE user_progress SET
        xp = ?, level = ?, coins = ?, freeze_tokens = ?, active_theme = ?,
        active_cell_shape = ?, unlocked_items_json = ?, is_pro = ?,
        partial_counts_for_streak = ?, week_starts_on = ?, haptics_enabled = ?,
        language = ?
       WHERE id = 1`,
      [
        next.xp,
        next.level,
        next.coins,
        next.freezeTokens,
        next.activeTheme,
        next.activeCellShape,
        JSON.stringify(next.unlockedItems),
        next.isPro ? 1 : 0,
        next.partialCountsForStreak ? 1 : 0,
        next.weekStartsOn,
        next.hapticsEnabled ? 1 : 0,
        next.language,
      ]
    );
    return next;
  },

  async listBadges(): Promise<UnlockedBadge[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<{ id: string; code: BadgeCode; unlocked_at: string }>(
      'SELECT * FROM badges ORDER BY unlocked_at DESC'
    );
    return rows.map((r) => ({ id: r.id, code: r.code, unlockedAt: r.unlocked_at }));
  },

  async unlockBadge(code: BadgeCode): Promise<UnlockedBadge> {
    const db = await getDb();
    const unlockedAt = new Date().toISOString();
    await db.runAsync(
      'INSERT OR IGNORE INTO badges (id, code, unlocked_at) VALUES (?, ?, ?)',
      [generateId(), code, unlockedAt]
    );
    const row = await db.getFirstAsync<{ id: string; code: BadgeCode; unlocked_at: string }>(
      'SELECT * FROM badges WHERE code = ?',
      [code]
    );
    return {
      id: row?.id ?? generateId(),
      code,
      unlockedAt: row?.unlocked_at ?? unlockedAt,
    };
  },
};
