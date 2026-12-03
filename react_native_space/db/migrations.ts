import { Platform } from 'react-native';
import { getDb } from './client';

const journal = {
  version: '7',
  dialect: 'sqlite',
  entries: [
    { idx: 0, version: '6', when: 1796154916915, tag: '0000_cheerful_the_hood', breakpoints: true },
  ],
};

const m0000 = `CREATE TABLE \`contacts\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`name\` text NOT NULL,\n\t\`type\` text NOT NULL,\n\t\`phone\` text,\n\t\`email\` text,\n\t\`city\` text,\n\t\`notes\` text\n);\n--> statement-breakpoint\nCREATE TABLE \`product_recipes\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`product_id\` text NOT NULL,\n\t\`raw_material_id\` text NOT NULL,\n\t\`quantity_used\` real NOT NULL\n);\n--> statement-breakpoint\nCREATE UNIQUE INDEX \`idx_recipe_unique\` ON \`product_recipes\` (\`product_id\`,\`raw_material_id\`);\n--> statement-breakpoint\nCREATE TABLE \`production_orders\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`number\` integer NOT NULL,\n\t\`product_id\` text NOT NULL,\n\t\`quantity\` integer NOT NULL,\n\t\`labor_hours\` real NOT NULL,\n\t\`status\` text NOT NULL,\n\t\`material_cost\` real DEFAULT 0,\n\t\`labor_cost\` real DEFAULT 0,\n\t\`profit_margin_percent\` real DEFAULT 0,\n\t\`total_cost\` real DEFAULT 0,\n\t\`suggested_total_price\` real DEFAULT 0,\n\t\`suggested_unit_price\` real DEFAULT 0,\n\t\`notes\` text,\n\t\`completed_at\` text\n);\n--> statement-breakpoint\nCREATE INDEX \`idx_orders_status\` ON \`production_orders\` (\`status\`);\n--> statement-breakpoint\nCREATE TABLE \`products\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`name\` text NOT NULL,\n\t\`description\` text,\n\t\`sku\` text,\n\t\`color\` text,\n\t\`qr_code\` text,\n\t\`labor_hours_per_unit\` real DEFAULT 0,\n\t\`suggested_price\` real DEFAULT 0,\n\t\`sale_price\` real,\n\t\`stock_quantity\` integer DEFAULT 0\n);\n--> statement-breakpoint\nCREATE UNIQUE INDEX \`idx_products_sku\` ON \`products\` (\`sku\`);\n--> statement-breakpoint\nCREATE TABLE \`raw_material_purchases\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`raw_material_id\` text NOT NULL,\n\t\`contact_id\` text,\n\t\`quantity\` real NOT NULL,\n\t\`unit_price\` real NOT NULL,\n\t\`total_price\` real NOT NULL,\n\t\`purchase_date\` text NOT NULL\n);\n--> statement-breakpoint\nCREATE INDEX \`idx_purchases_material\` ON \`raw_material_purchases\` (\`raw_material_id\`);\n--> statement-breakpoint\nCREATE TABLE \`raw_materials\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`name\` text NOT NULL,\n\t\`unit\` text NOT NULL,\n\t\`current_stock\` real DEFAULT 0,\n\t\`average_cost\` real DEFAULT 0,\n\t\`min_stock\` real DEFAULT 0\n);\n--> statement-breakpoint\nCREATE TABLE \`settings\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`profit_margin_percent\` real DEFAULT 100,\n\t\`labor_cost_per_hour\` real DEFAULT 15,\n\t\`configured\` integer DEFAULT 0\n);\n--> statement-breakpoint\nCREATE TABLE \`stock_outputs\` (\n\t\`id\` text PRIMARY KEY NOT NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`type\` text NOT NULL,\n\t\`contact_id\` text,\n\t\`product_id\` text NOT NULL,\n\t\`quantity\` integer NOT NULL,\n\t\`unit_price\` real NOT NULL,\n\t\`total\` real NOT NULL,\n\t\`status\` text NOT NULL,\n\t\`output_date\` text NOT NULL,\n\t\`settled_at\` text,\n\t\`notes\` text\n);\n--> statement-breakpoint\nCREATE INDEX \`idx_outputs_type_status\` ON \`stock_outputs\` (\`type\`,\`status\`);\n--> statement-breakpoint\nCREATE INDEX \`idx_outputs_contact\` ON \`stock_outputs\` (\`contact_id\`);`;

const migrations = {
  journal,
  migrations: {
    '0000_cheerful_the_hood': m0000,
  },
};

export function useMigrations() {
  if (Platform.OS === 'web') {
    return { success: true, error: undefined };
  }

  const db = getDb();
  if (!db) {
    return { success: true, error: undefined };
  }

  const r = typeof globalThis !== 'undefined' && (globalThis as any).__r ? (globalThis as any).__r : require;
  const migMod = r(r.resolveWeak ? r.resolveWeak('drizzle-orm/expo-sqlite/migrator') : 'drizzle-orm/expo-sqlite/migrator');
  const useDrizzleMigrations = migMod.useMigrations;

  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useDrizzleMigrations(db, migrations as any);
}
