import { Platform } from 'react-native';
import { getDb } from './client';
const journal = {
  version: '7',
  dialect: 'sqlite',
  entries: [
    { idx: 0, version: '6', when: 1796154916915, tag: 
    '0000_cheerful_the_hood', breakpoints: true },
  ],
};
const m0000 = `CREATE TABLE \`contacts\` (\n\t\`id\` text PRIMARY KEY NOT 
NULL,\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,
\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`name\` text 
NOT NULL,\n\t\`type\` text NOT NULL,\n\t\`phone\` text,\n\t\`email\` text,
\n\t\`city\` text,\n\t\`notes\` text\n);\n--> statement-breakpoint\nCREATE 
TABLE \`product_recipes\` (\n\t\`id\` text PRIMARY KEY NOT NULL,
\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,
\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`product_id\` 
text NOT NULL,\n\t\`raw_material_id\` text NOT NULL,\n\t\`quantity_used\` 
real NOT NULL\n);\n--> statement-breakpoint\nCREATE UNIQUE INDEX 
\`idx_recipe_unique\` ON \`product_recipes\` (\`product_id\`,
\`raw_material_id\`);\n--> statement-breakpoint\nCREATE TABLE 
\`production_orders\` (\n\t\`id\` text PRIMARY KEY NOT NULL,
\n\t\`created_at\` text NOT NULL,\n\t\`updated_at\` text NOT NULL,
\n\t\`deleted_at\` text,\n\t\`dirty\` integer DEFAULT 1,\n\t\`number\` 
integer NOT NULL,\n\t\`product_id\` text NOT NULL,\n\t\`quantity\` integer 
NOT NULL,\n\t\`labor_hours\` real NOT NULL,\n\t\`status\` text NOT NULL,
\n\t\`material_cost\` real DEFAULT 0,\n\t\`labor_cost\` real DEFAULT 0,