CREATE TABLE `contacts` (
    `id` text PRIMARY KEY NOT NULL,
    `created_at` text NOT NULL,
    `updated_at` text NOT NULL,
    `deleted_at` text,
    `dirty` integer DEFAULT 1,
    `name` text NOT NULL,
    `type` text NOT NULL,
    `phone` text,
    `email` text,
    `city` text,
    `notes` text
);
--> statement-breakpoint
CREATE TABLE `product_recipes` (
    `id` text PRIMARY KEY NOT NULL,
    `created_at` text NOT NULL,
    `updated_at` text NOT NULL,
    `deleted_at` text,
    `dirty` integer DEFAULT 1,
    `product_id` text NOT NULL,
    `raw_material_id` text NOT NULL,
    `quantity_used` real NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_recipe_unique` ON `product_recipes` (`product_id`,
`raw_material_id`);--> statement-breakpoint
CREATE TABLE `production_orders` (
    `id` text PRIMARY KEY NOT NULL,
    `created_at` text NOT NULL,