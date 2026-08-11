CREATE INDEX `idx_documents_request` ON `documents` (`request_reference`);--> statement-breakpoint
CREATE INDEX `idx_vfd_requests_status` ON `vfd_requests` (`status`);--> statement-breakpoint
CREATE INDEX `idx_vfd_requests_entity_date` ON `vfd_requests` (`entity`,`desired_date`);--> statement-breakpoint
CREATE INDEX `idx_vfd_requests_power_voltage` ON `vfd_requests` (`motor_power_kw`,`nominal_voltage_v`);