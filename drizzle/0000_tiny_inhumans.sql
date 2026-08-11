CREATE TABLE `catalogue_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reference` text NOT NULL,
	`name` text NOT NULL,
	`power_kw` real NOT NULL,
	`voltage_v` real NOT NULL,
	`current_a` real NOT NULL,
	`status` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `catalogue_items_reference_unique` ON `catalogue_items` (`reference`);--> statement-breakpoint
CREATE TABLE `documents` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`request_reference` text,
	`object_key` text NOT NULL,
	`filename` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `documents_object_key_unique` ON `documents` (`object_key`);--> statement-breakpoint
CREATE TABLE `vfd_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reference` text NOT NULL,
	`status` text DEFAULT 'Soumise' NOT NULL,
	`site` text NOT NULL,
	`entity` text NOT NULL,
	`workshop` text DEFAULT '' NOT NULL,
	`application` text NOT NULL,
	`need_type` text NOT NULL,
	`motor_power_kw` real NOT NULL,
	`nominal_voltage_v` real NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`criticality` text DEFAULT 'Moyenne' NOT NULL,
	`desired_date` text NOT NULL,
	`requester_email` text NOT NULL,
	`assigned_product` text,
	`payload` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vfd_requests_reference_unique` ON `vfd_requests` (`reference`);