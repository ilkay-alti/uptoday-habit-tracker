CREATE TABLE `badges_unlocked` (
	`badge_id` text PRIMARY KEY NOT NULL,
	`unlocked_at` text NOT NULL,
	`progress_value` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `daily_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text,
	`title` text NOT NULL,
	`date_key` text NOT NULL,
	`start_time` text,
	`end_time` text,
	`estimated_minutes` integer DEFAULT 25 NOT NULL,
	`is_completed` integer DEFAULT false NOT NULL,
	`completed_at` text,
	`priority` text DEFAULT 'medium' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_daily_tasks_date_key` ON `daily_tasks` (`date_key`);--> statement-breakpoint
CREATE INDEX `idx_daily_tasks_habit_id` ON `daily_tasks` (`habit_id`);--> statement-breakpoint
CREATE TABLE `economy_ledger` (
	`id` text PRIMARY KEY NOT NULL,
	`delta_coins` integer NOT NULL,
	`reason` text NOT NULL,
	`reference_id` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_economy_ledger_created` ON `economy_ledger` (`created_at`);--> statement-breakpoint
CREATE TABLE `focus_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`task_id` text,
	`mode` text NOT NULL,
	`target_minutes` integer,
	`started_at` text NOT NULL,
	`paused_at` text,
	`accumulated_pause_seconds` integer DEFAULT 0 NOT NULL,
	`ended_at` text,
	`duration_seconds` integer DEFAULT 0 NOT NULL,
	`xp_multiplier` real DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'running' NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`task_id`) REFERENCES `daily_tasks`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_focus_sessions_status` ON `focus_sessions` (`status`);--> statement-breakpoint
CREATE TABLE `habit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`date_key` text NOT NULL,
	`duration_minutes` integer NOT NULL,
	`xp_earned` integer DEFAULT 0 NOT NULL,
	`coins_earned` integer DEFAULT 0 NOT NULL,
	`was_critical` integer DEFAULT false NOT NULL,
	`source` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_habit_logs_date_key` ON `habit_logs` (`date_key`);--> statement-breakpoint
CREATE INDEX `idx_habit_logs_habit_date` ON `habit_logs` (`habit_id`,`date_key`);--> statement-breakpoint
CREATE TABLE `habits` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`icon` text NOT NULL,
	`color_palette_id` text DEFAULT 'emerald_core' NOT NULL,
	`card_frame_id` text DEFAULT 'default' NOT NULL,
	`target_minutes_per_day` integer DEFAULT 30 NOT NULL,
	`target_days_per_week` integer DEFAULT 7 NOT NULL,
	`habit_xp` integer DEFAULT 0 NOT NULL,
	`habit_level` integer DEFAULT 1 NOT NULL,
	`current_streak` integer DEFAULT 0 NOT NULL,
	`longest_streak` integer DEFAULT 0 NOT NULL,
	`last_completed_date` text,
	`is_archived` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_habits_archived_order` ON `habits` (`is_archived`,`sort_order`);--> statement-breakpoint
CREATE TABLE `inventory_items` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`item_type` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`unlocked_at` text NOT NULL,
	`expires_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_inventory_item` ON `inventory_items` (`item_id`,`item_type`);--> statement-breakpoint
CREATE TABLE `streak_shields` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`date_key` text NOT NULL,
	`method` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_streak_shields_habit_date` ON `streak_shields` (`habit_id`,`date_key`);--> statement-breakpoint
CREATE TABLE `user_profile` (
	`id` text PRIMARY KEY NOT NULL,
	`total_xp` integer DEFAULT 0 NOT NULL,
	`global_level` integer DEFAULT 1 NOT NULL,
	`coins` integer DEFAULT 0 NOT NULL,
	`streak_freezes` integer DEFAULT 0 NOT NULL,
	`is_pro` integer DEFAULT false NOT NULL,
	`pro_expires_at` text,
	`active_sound_pack` text DEFAULT 'default' NOT NULL,
	`locale` text DEFAULT 'en' NOT NULL,
	`last_daily_chest_date` text,
	`rewarded_topup_date` text,
	`rewarded_topup_count` integer DEFAULT 0 NOT NULL,
	`last_active_date` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
