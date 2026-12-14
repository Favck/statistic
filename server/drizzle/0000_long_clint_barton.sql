CREATE TABLE `hits` (
	`day` text NOT NULL,
	`code` text NOT NULL,
	`n` integer NOT NULL,
	PRIMARY KEY(`day`, `code`)
);
