CREATE TABLE `favorites` (
	`owner` text NOT NULL,
	`poem` integer NOT NULL,
	PRIMARY KEY(`owner`, `poem`)
);
--> statement-breakpoint
CREATE TABLE `letters` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`recipient` text NOT NULL,
	`kind` integer NOT NULL,
	`unlock` text NOT NULL,
	`sealed` integer NOT NULL,
	`created` integer NOT NULL,
	`modified` integer NOT NULL,
	`content` text NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
