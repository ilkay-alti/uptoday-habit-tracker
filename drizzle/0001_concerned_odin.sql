CREATE TABLE `sync_outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`operation` text NOT NULL,
	`payload_json` text NOT NULL,
	`synced_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_sync_outbox_pending` ON `sync_outbox` (`synced_at`,`created_at`);--> statement-breakpoint
ALTER TABLE `user_profile` ADD `last_synced_at` text;