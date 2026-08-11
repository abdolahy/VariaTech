ALTER TABLE `vfd_requests` ADD COLUMN `submission_id` text;
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_vfd_requests_submission` ON `vfd_requests` (`submission_id`) WHERE `submission_id` IS NOT NULL;
