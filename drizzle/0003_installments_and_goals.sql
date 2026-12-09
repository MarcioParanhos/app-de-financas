CREATE TABLE `installments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`card_id` integer NOT NULL REFERENCES `cards`(`id`),
	`name` text NOT NULL,
	`total_cents` integer NOT NULL,
	`count` integer NOT NULL,
	`start_month` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `goals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`target_cents` integer NOT NULL,
	`saved_cents` integer NOT NULL DEFAULT 0,
	`deadline_month` text,
	`created_at` integer NOT NULL
);
