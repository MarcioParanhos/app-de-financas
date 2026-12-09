CREATE TABLE `investments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`bank` text NOT NULL,
	`balance_cents` integer NOT NULL DEFAULT 0,
	`monthly_cents` integer,
	`start_month` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `investment_contributions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`investment_id` integer NOT NULL REFERENCES `investments`(`id`),
	`month` text NOT NULL,
	`contributed` integer NOT NULL DEFAULT 0,
	`contributed_at` integer
);
