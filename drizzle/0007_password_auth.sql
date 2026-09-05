CREATE TABLE `user_accounts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `full_name` text NOT NULL,
  `email` text NOT NULL,
  `entity` text NOT NULL,
  `function_title` text DEFAULT '' NOT NULL,
  `phone` text DEFAULT '' NOT NULL,
  `role` text DEFAULT 'entity' NOT NULL CHECK (`role` IN ('entity', 'admin')),
  `password_hash` text NOT NULL,
  `password_salt` text NOT NULL,
  `password_iterations` integer NOT NULL,
  `status` text DEFAULT 'active' NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_accounts_email_unique` ON `user_accounts` (`email`);
--> statement-breakpoint
CREATE TABLE `user_sessions` (
  `token_hash` text PRIMARY KEY NOT NULL,
  `account_id` integer NOT NULL,
  `expires_at` text NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`account_id`) REFERENCES `user_accounts` (`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `user_sessions_account_idx` ON `user_sessions` (`account_id`);
--> statement-breakpoint
CREATE INDEX `user_sessions_expiry_idx` ON `user_sessions` (`expires_at`);
