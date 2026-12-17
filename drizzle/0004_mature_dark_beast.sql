CREATE TABLE `projects` (
	`id` varchar(32) NOT NULL,
	`ownerId` int NOT NULL,
	`name` varchar(180) NOT NULL,
	`clientLabel` varchar(180),
	`context` text,
	`continuationNote` text,
	`status` enum('active','archived') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `conversations` ADD `projectId` varchar(32);--> statement-breakpoint
ALTER TABLE `memories` ADD `projectId` varchar(32);--> statement-breakpoint
ALTER TABLE `missions` ADD `projectId` varchar(32);--> statement-breakpoint
ALTER TABLE `projects` ADD CONSTRAINT `projects_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `projects_owner_status_idx` ON `projects` (`ownerId`,`status`);--> statement-breakpoint
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `memories` ADD CONSTRAINT `memories_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `missions` ADD CONSTRAINT `missions_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `conversations_owner_project_idx` ON `conversations` (`ownerId`,`projectId`,`lastMessageAt`);--> statement-breakpoint
CREATE INDEX `memories_owner_project_idx` ON `memories` (`ownerId`,`projectId`,`importance`);--> statement-breakpoint
CREATE INDEX `missions_owner_project_idx` ON `missions` (`ownerId`,`projectId`,`updatedAt`);