CREATE TABLE `access_requests` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `full_name` text NOT NULL,
  `email` text NOT NULL,
  `entity` text NOT NULL,
  `function_title` text DEFAULT '' NOT NULL,
  `phone` text DEFAULT '' NOT NULL,
  `status` text DEFAULT 'pending' NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `access_requests_email_unique` ON `access_requests` (`email`);
