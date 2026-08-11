ALTER TABLE `documents` ADD COLUMN `uploaded_by` text;
--> statement-breakpoint
CREATE TABLE `counters` (
  `name` text PRIMARY KEY NOT NULL,
  `value` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `counters` (`name`, `value`) VALUES ('vfd_request', 42);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `actor_id` text NOT NULL,
  `actor_email` text NOT NULL,
  `action` text NOT NULL,
  `target_type` text NOT NULL,
  `target_id` text NOT NULL,
  `source_ip` text NOT NULL,
  `details` text DEFAULT '{}' NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_vfd_requests_requester` ON `vfd_requests` (`requester_email`);
--> statement-breakpoint
CREATE INDEX `idx_documents_uploader` ON `documents` (`uploaded_by`);
--> statement-breakpoint
CREATE INDEX `idx_audit_logs_target` ON `audit_logs` (`target_type`, `target_id`, `created_at`);
--> statement-breakpoint
CREATE INDEX `idx_audit_logs_actor` ON `audit_logs` (`actor_email`, `created_at`);
