CREATE TABLE `webhook_integrations` (
	`id` varchar(32) NOT NULL,
	`owner_id` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`endpoint_ciphertext` text NOT NULL,
	`bearer_token_ciphertext` text,
	`enabled` boolean NOT NULL DEFAULT true,
	`approval_required` boolean NOT NULL DEFAULT true,
	`last_test_at` timestamp,
	`last_test_http_status` int,
	`last_test_error_code` varchar(64),
	`last_test_duration_ms` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `webhook_integrations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhook_runs` (
	`id` varchar(32) NOT NULL,
	`integration_id` varchar(32) NOT NULL,
	`owner_id` int NOT NULL,
	`outcome` enum('success','failure') NOT NULL,
	`http_status` int,
	`error_code` varchar(64),
	`duration_ms` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `webhook_runs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `webhook_integrations` ADD CONSTRAINT `webhook_integrations_owner_id_users_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_runs` ADD CONSTRAINT `webhook_runs_integration_id_webhook_integrations_id_fk` FOREIGN KEY (`integration_id`) REFERENCES `webhook_integrations`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_runs` ADD CONSTRAINT `webhook_runs_owner_id_users_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `webhook_integrations_owner_created_idx` ON `webhook_integrations` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `webhook_runs_integration_created_idx` ON `webhook_runs` (`integration_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `webhook_runs_owner_created_idx` ON `webhook_runs` (`owner_id`,`created_at`);