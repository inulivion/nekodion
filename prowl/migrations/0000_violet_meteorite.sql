CREATE TABLE `account_templates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_type` text NOT NULL,
	`account_name` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	FOREIGN KEY (`account_type`) REFERENCES `account_types`(`account_type`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `account_templates_account_name_unique` ON `account_templates` (`account_name`);--> statement-breakpoint
CREATE TABLE `account_types` (
	`account_type` text PRIMARY KEY NOT NULL,
	`account_type_name` text NOT NULL,
	`sort_order` integer NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `accounts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`account_type` text NOT NULL,
	`account_template_id` integer,
	`account_name` text NOT NULL,
	`closing_day` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_type`) REFERENCES `account_types`(`account_type`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_template_id`) REFERENCES `account_templates`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_user_id_account_name_unique` ON `accounts` (`user_id`,`account_name`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text,
	`category_type_id` integer NOT NULL,
	`category_name` text NOT NULL,
	`sort_order` integer NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_type_id`) REFERENCES `category_types`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_categories_user_id` ON `categories` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_categories_category_type_id` ON `categories` (`category_type_id`);--> statement-breakpoint
CREATE TABLE `category_mappings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text,
	`category_id` integer,
	`keyword` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_category_mappings_user_id` ON `category_mappings` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_category_mappings_category_id` ON `category_mappings` (`category_id`);--> statement-breakpoint
CREATE TABLE `category_types` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`category_type_name` text NOT NULL,
	`sort_order` integer NOT NULL,
	`is_income` integer NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_forwarding_confirmations` (
	`user_id` text PRIMARY KEY NOT NULL,
	`from_address` text NOT NULL,
	`subject` text,
	`body_text` text,
	`received_at` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `email_import_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`message_id` text NOT NULL,
	`received_at` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `email_import_logs_user_id_message_id_unique` ON `email_import_logs` (`user_id`,`message_id`);--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`account_id` integer NOT NULL,
	`transaction_type` text NOT NULL,
	`direction` text NOT NULL,
	`transaction_name` text NOT NULL,
	`amount` integer NOT NULL,
	`transaction_at` text NOT NULL,
	`description` text,
	`category_id` integer NOT NULL,
	`transfer_id` integer,
	`is_aggregated` integer NOT NULL,
	`is_confirmed` integer NOT NULL,
	`is_read` integer DEFAULT true NOT NULL,
	`is_deletable` integer DEFAULT true NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`transfer_id`) REFERENCES `transfers`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "chk_transactions_amount" CHECK("transactions"."amount" > 0),
	CONSTRAINT "chk_transactions_transaction_type" CHECK("transactions"."transaction_type" IN ('NORMAL', 'TRANSFER', 'ADJUSTMENT')),
	CONSTRAINT "chk_transactions_direction" CHECK("transactions"."direction" IN ('IN', 'OUT')),
	CONSTRAINT "chk_transactions_transaction_type_transfer_id" CHECK(("transactions"."transaction_type" = 'TRANSFER' AND "transactions"."transfer_id" IS NOT NULL)
        OR ("transactions"."transaction_type" IN ('NORMAL', 'ADJUSTMENT') AND "transactions"."transfer_id" IS NULL))
);
--> statement-breakpoint
CREATE INDEX `idx_transactions_user_id_transaction_at` ON `transactions` (`user_id`,`transaction_at`);--> statement-breakpoint
CREATE INDEX `idx_transactions_account_id` ON `transactions` (`account_id`);--> statement-breakpoint
CREATE INDEX `idx_transactions_category_id` ON `transactions` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_transactions_transfer_id` ON `transactions` (`transfer_id`);--> statement-breakpoint
CREATE TABLE `transfers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`auth0_id` text NOT NULL,
	`email` text NOT NULL,
	`email_forward_token` text,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now', '+9 hours')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_auth0_id_unique` ON `users` (`auth0_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_forward_token_unique` ON `users` (`email_forward_token`);