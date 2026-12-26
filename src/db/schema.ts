import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const userProfile = sqliteTable('user_profile', {
  id: text('id').primaryKey(),
  totalXp: integer('total_xp').notNull().default(0),
  globalLevel: integer('global_level').notNull().default(1),
  coins: integer('coins').notNull().default(0),
  streakFreezes: integer('streak_freezes').notNull().default(0),
  isPro: integer('is_pro', { mode: 'boolean' }).notNull().default(false),
  proExpiresAt: text('pro_expires_at'),
  activeSoundPack: text('active_sound_pack').notNull().default('default'),
  locale: text('locale').$type<'en' | 'tr'>().notNull().default('en'),
  lastDailyChestDate: text('last_daily_chest_date'),
  rewardedTopupDate: text('rewarded_topup_date'),
  rewardedTopupCount: integer('rewarded_topup_count').notNull().default(0),
  lastActiveDate: text('last_active_date'),
  lastSyncedAt: text('last_synced_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const habits = sqliteTable(
  'habits',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    icon: text('icon').notNull(),
    colorPaletteId: text('color_palette_id').notNull().default('emerald_core'),
    cardFrameId: text('card_frame_id').notNull().default('default'),
    targetMinutesPerDay: integer('target_minutes_per_day').notNull().default(30),
    targetDaysPerWeek: integer('target_days_per_week').notNull().default(7),
    habitXp: integer('habit_xp').notNull().default(0),
    habitLevel: integer('habit_level').notNull().default(1),
    currentStreak: integer('current_streak').notNull().default(0),
    longestStreak: integer('longest_streak').notNull().default(0),
    lastCompletedDate: text('last_completed_date'),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_habits_archived_order').on(table.isArchived, table.sortOrder)]
);

export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    dateKey: text('date_key').notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    xpEarned: integer('xp_earned').notNull().default(0),
    coinsEarned: integer('coins_earned').notNull().default(0),
    wasCritical: integer('was_critical', { mode: 'boolean' }).notNull().default(false),
    source: text('source').$type<'manual' | 'timer' | 'task'>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('idx_habit_logs_date_key').on(table.dateKey),
    index('idx_habit_logs_habit_date').on(table.habitId, table.dateKey),
  ]
);

export const streakShields = sqliteTable(
  'streak_shields',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    dateKey: text('date_key').notNull(),
    method: text('method').$type<'freeze' | 'rescue_coins' | 'rescue_ad'>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [uniqueIndex('uq_streak_shields_habit_date').on(table.habitId, table.dateKey)]
);

export const dailyTasks = sqliteTable(
  'daily_tasks',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id').references(() => habits.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    dateKey: text('date_key').notNull(),
    startTime: text('start_time'),
    endTime: text('end_time'),
    estimatedMinutes: integer('estimated_minutes').notNull().default(25),
    isCompleted: integer('is_completed', { mode: 'boolean' }).notNull().default(false),
    completedAt: text('completed_at'),
    priority: text('priority').$type<'low' | 'medium' | 'high'>().notNull().default('medium'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('idx_daily_tasks_date_key').on(table.dateKey),
    index('idx_daily_tasks_habit_id').on(table.habitId),
  ]
);

export const focusSessions = sqliteTable(
  'focus_sessions',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    taskId: text('task_id').references(() => dailyTasks.id, { onDelete: 'set null' }),
    mode: text('mode').$type<'pomodoro' | 'stopwatch'>().notNull(),
    targetMinutes: integer('target_minutes'),
    startedAt: text('started_at').notNull(),
    pausedAt: text('paused_at'),
    accumulatedPauseSeconds: integer('accumulated_pause_seconds').notNull().default(0),
    endedAt: text('ended_at'),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    xpMultiplier: real('xp_multiplier').notNull().default(1.0),
    status: text('status')
      .$type<'running' | 'paused' | 'completed' | 'abandoned'>()
      .notNull()
      .default('running'),
  },
  (table) => [index('idx_focus_sessions_status').on(table.status)]
);

export const badgesUnlocked = sqliteTable('badges_unlocked', {
  badgeId: text('badge_id').primaryKey(),
  unlockedAt: text('unlocked_at').notNull(),
  progressValue: integer('progress_value').notNull().default(0),
});

export const inventoryItems = sqliteTable(
  'inventory_items',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    itemType: text('item_type')
      .$type<'palette' | 'frame' | 'sound' | 'pass' | 'consumable'>()
      .notNull(),
    quantity: integer('quantity').notNull().default(1),
    unlockedAt: text('unlocked_at').notNull(),
    expiresAt: text('expires_at'),
  },
  (table) => [uniqueIndex('uq_inventory_item').on(table.itemId, table.itemType)]
);

export const economyLedger = sqliteTable(
  'economy_ledger',
  {
    id: text('id').primaryKey(),
    deltaCoins: integer('delta_coins').notNull(),
    reason: text('reason')
      .$type<
        | 'task_complete'
        | 'focus_session'
        | 'habit_checkin'
        | 'rewarded_ad'
        | 'shop_purchase'
        | 'daily_chest'
        | 'streak_rescue'
        | 'pro_bonus'
        | 'comeback_bonus'
      >()
      .notNull(),
    referenceId: text('reference_id'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_economy_ledger_created').on(table.createdAt)]
);

export const syncOutbox = sqliteTable(
  'sync_outbox',
  {
    id: text('id').primaryKey(),
    entityType: text('entity_type')
      .$type<'profile' | 'habit' | 'habit_log' | 'daily_task' | 'streak_shield'>()
      .notNull(),
    entityId: text('entity_id').notNull(),
    operation: text('operation').$type<'upsert' | 'delete'>().notNull(),
    payloadJson: text('payload_json').notNull(),
    syncedAt: text('synced_at'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_sync_outbox_pending').on(table.syncedAt, table.createdAt)]
);

export type UserProfile = typeof userProfile.$inferSelect;
export type NewUserProfile = typeof userProfile.$inferInsert;
export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;
export type HabitLog = typeof habitLogs.$inferSelect;
export type NewHabitLog = typeof habitLogs.$inferInsert;
export type StreakShield = typeof streakShields.$inferSelect;
export type DailyTask = typeof dailyTasks.$inferSelect;
export type FocusSession = typeof focusSessions.$inferSelect;
export type BadgeUnlocked = typeof badgesUnlocked.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type NewInventoryItem = typeof inventoryItems.$inferInsert;
export type EconomyLedgerEntry = typeof economyLedger.$inferSelect;
export type SyncOutboxRow = typeof syncOutbox.$inferSelect;
