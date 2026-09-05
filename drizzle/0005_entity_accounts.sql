CREATE TABLE `entity_accounts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `full_name` text NOT NULL,
  `email` text NOT NULL,
  `entity` text NOT NULL,
  `function_title` text DEFAULT '' NOT NULL,
  `phone` text DEFAULT '' NOT NULL,
  `status` text DEFAULT 'active' NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `entity_accounts_email_unique` ON `entity_accounts` (`email`);
