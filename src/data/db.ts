import * as SQLite from 'expo-sqlite';

export type SqlDb = SQLite.SQLiteDatabase;

let dbInstance: SqlDb | null = null;
let initPromise: Promise<SqlDb> | null = null;

export const SYSTEM_CATEGORIES = [
  { id: 'cat-focus', name: 'Focus', isSystem: 1, sortOrder: 0 },
  { id: 'cat-health', name: 'Health', isSystem: 1, sortOrder: 1 },
  { id: 'cat-fitness', name: 'Fitness', isSystem: 1, sortOrder: 2 },
  { id: 'cat-quit', name: 'Quit', isSystem: 1, sortOrder: 3 },
] as const;

const MIGRATION_V1_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habits (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  icon_kind TEXT NOT NULL CHECK(icon_kind IN ('ICON','EMOJI')) DEFAULT 'ICON',
  icon_value TEXT NOT NULL DEFAULT 'terminal',
  color TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('BUILD','QUIT')) DEFAULT 'BUILD',
  quit_submode TEXT CHECK(quit_submode IN ('ABSTAIN','MAX_LIMIT')),
  tracking_mode TEXT NOT NULL CHECK(tracking_mode IN ('BINARY','COUNT','MEASURE','DURATION')) DEFAULT 'BINARY',
  target_value REAL NOT NULL DEFAULT 1,
  unit TEXT,
  decimal_precision REAL NOT NULL DEFAULT 1,
  quick_step REAL NOT NULL DEFAULT 1,
  presets_json TEXT NOT NULL DEFAULT '[]',
  min_viable_goal REAL,
  grace_limit REAL,
  timer_style TEXT NOT NULL DEFAULT 'COUNTDOWN',
  auto_log_timer INTEGER NOT NULL DEFAULT 1,
  keep_screen_awake INTEGER NOT NULL DEFAULT 1,
  money_saved_per_day REAL,
  trigger_note TEXT,
  schedule_type TEXT NOT NULL DEFAULT 'DAILY',
  schedule_config_json TEXT NOT NULL DEFAULT '{}',
  streak_goal INTEGER,
  auto_freeze INTEGER NOT NULL DEFAULT 0,
  quiet_reminder_when_done INTEGER NOT NULL DEFAULT 1,
  archived INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  value REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK(status IN ('DONE','PARTIAL','FROZEN','GRACE','MISSED')),
  miss_reason TEXT,
  note TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(habit_id, date)
);

CREATE TABLE IF NOT EXISTS habit_reminders (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  time_hhmm TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  is_system INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS habit_categories (
  habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY(habit_id, category_id)
);

CREATE TABLE IF NOT EXISTS user_progress (
  id INTEGER PRIMARY KEY CHECK(id=1),
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  coins INTEGER NOT NULL DEFAULT 50,
  freeze_tokens INTEGER NOT NULL DEFAULT 1,
  active_theme TEXT NOT NULL DEFAULT 'obsidian_telemetry',
  active_cell_shape TEXT NOT NULL DEFAULT 'squircle',
  unlocked_items_json TEXT NOT NULL DEFAULT '[]',
  is_pro INTEGER NOT NULL DEFAULT 0,
  partial_counts_for_streak INTEGER NOT NULL DEFAULT 0,
  week_starts_on INTEGER NOT NULL DEFAULT 1,
  haptics_enabled INTEGER NOT NULL DEFAULT 1,
  language TEXT NOT NULL DEFAULT 'tr'
);

CREATE TABLE IF NOT EXISTS badges (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  unlocked_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON habit_logs(habit_id, date);
CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);
CREATE INDEX IF NOT EXISTS idx_habit_reminders_habit ON habit_reminders(habit_id);
CREATE INDEX IF NOT EXISTS idx_habits_active_order ON habits(archived, sort_order);
`;

async function runMigrations(db: SqlDb, defaultLanguage: 'en' | 'tr'): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  try {
    await db.execAsync('PRAGMA journal_mode = WAL;');
  } catch {
    // Web WASM sqlite may reject WAL pragma
  }

  await db.execAsync(
    'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);'
  );
  const current = await db.getFirstAsync<{ maxVer: number | null }>(
    'SELECT MAX(version) as maxVer FROM schema_migrations'
  );
  const version = current?.maxVer ?? 0;

  if (version < 1) {
    await db.execAsync(MIGRATION_V1_SQL);
    await db.runAsync(
      'INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)',
      [1, new Date().toISOString()]
    );
  }

  await db.runAsync(
    `INSERT OR IGNORE INTO user_progress
      (id, xp, level, coins, freeze_tokens, active_theme, active_cell_shape, unlocked_items_json, is_pro, partial_counts_for_streak, week_starts_on, haptics_enabled, language)
      VALUES (1, 0, 1, 50, 1, 'obsidian_telemetry', 'squircle', '[]', 0, 0, 1, 1, ?)`,
    [defaultLanguage]
  );

  for (const cat of SYSTEM_CATEGORIES) {
    await db.runAsync(
      'INSERT OR IGNORE INTO categories (id, name, is_system, sort_order) VALUES (?, ?, ?, ?)',
      [cat.id, cat.name, cat.isSystem, cat.sortOrder]
    );
  }
}

export async function initDatabase(defaultLanguage: 'en' | 'tr' = 'tr'): Promise<SqlDb> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('pulsegrid.db');
      await runMigrations(db, defaultLanguage);
      dbInstance = db;
      return db;
    })();
  }
  return initPromise;
}

export async function getDb(): Promise<SqlDb> {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function setDbForTests(db: SqlDb | null): void {
  dbInstance = db;
  initPromise = db ? Promise.resolve(db) : null;
}
