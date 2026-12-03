CREATE TABLE `contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`phone` text,
	`email` text,
	`city` text,
	`notes` text
);
--> statement-breakpoint
CREATE TABLE `product_recipes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`product_id` text NOT NULL,
	`raw_material_id` text NOT NULL,
	`quantity_used` real NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_recipe_unique` ON `product_recipes` (`product_id`,`raw_material_id`);--> statement-breakpoint
CREATE TABLE `production_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`number` integer NOT NULL,
	`product_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`labor_hours` real NOT NULL,
	`status` text NOT NULL,
	`material_cost` real DEFAULT 0,
	`labor_cost` real DEFAULT 0,
	`profit_margin_percent` real DEFAULT 0,
	`total_cost` real DEFAULT 0,
	`suggested_total_price` real DEFAULT 0,
	`suggested_unit_price` real DEFAULT 0,
	`notes` text,
	`completed_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_orders_status` ON `production_orders` (`status`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`name` text NOT NULL,
	`description` text,
	`sku` text,
	`color` text,
	`qr_code` text,
	`labor_hours_per_unit` real DEFAULT 0,
	`suggested_price` real DEFAULT 0,
	`sale_price` real,
	`stock_quantity` integer DEFAULT 0
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_products_sku` ON `products` (`sku`);--> statement-breakpoint
CREATE TABLE `raw_material_purchases` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`raw_material_id` text NOT NULL,
	`contact_id` text,
	`quantity` real NOT NULL,
	`unit_price` real NOT NULL,
	`total_price` real NOT NULL,
	`purchase_date` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_purchases_material` ON `raw_material_purchases` (`raw_material_id`);--> statement-breakpoint
CREATE TABLE `raw_materials` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`name` text NOT NULL,
	`unit` text NOT NULL,
	`current_stock` real DEFAULT 0,
	`average_cost` real DEFAULT 0,
	`min_stock` real DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`profit_margin_percent` real DEFAULT 100,
	`labor_cost_per_hour` real DEFAULT 15,
	`configured` integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE `stock_outputs` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`dirty` integer DEFAULT 1,
	`type` text NOT NULL,
	`contact_id` text,
	`product_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`unit_price` real NOT NULL,
	`total` real NOT NULL,
	`status` text NOT NULL,
	`output_date` text NOT NULL,
	`settled_at` text,
	`notes` text
);
--> statement-breakpoint
CREATE INDEX `idx_outputs_type_status` ON `stock_outputs` (`type`,`status`);--> statement-breakpoint
CREATE INDEX `idx_outputs_contact` ON `stock_outputs` (`contact_id`);