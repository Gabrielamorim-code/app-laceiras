import { sqliteTable, text, real, integer, uniqueIndex, index } from 
'drizzle-orm/sqlite-core';
const syncColumns = {
  id: text('id').primaryKey(),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
  deleted_at: text('deleted_at'),
  dirty: integer('dirty').default(1),
};
export const settings = sqliteTable('settings', {
  ...syncColumns,
  profit_margin_percent: real('profit_margin_percent').default(100),
  labor_cost_per_hour: real('labor_cost_per_hour').default(15),
  configured: integer('configured').default(0),
});
export const rawMaterials = sqliteTable('raw_materials', {
  ...syncColumns,
  name: text('name').notNull(),
  unit: text('unit').notNull(),
  current_stock: real('current_stock').default(0),
  average_cost: real('average_cost').default(0),
  min_stock: real('min_stock').default(0),
});
export const rawMaterialPurchases = sqliteTable('raw_material_purchases', {
  ...syncColumns,
  raw_material_id: text('raw_material_id').notNull(),