import { sqliteTable, text, real, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

const syncColumns = {
  id: text('id').primaryKey(),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
  deleted_at: text('deleted_at'),
  dirty: integer('dirty').default(1),
};

export const settings = sqliteTable('settings', {
  ...syncColumns,
  profit_margin_percent: real('profit_margin_percent').default(100),
  labor_cost_per_hour: real('labor_cost_per_hour').default(15),
  configured: integer('configured').default(0),
});

export const rawMaterials = sqliteTable('raw_materials', {
  ...syncColumns,
  name: text('name').notNull(),
  unit: text('unit').notNull(),
  current_stock: real('current_stock').default(0),
  average_cost: real('average_cost').default(0),
  min_stock: real('min_stock').default(0),
});

export const rawMaterialPurchases = sqliteTable('raw_material_purchases', {
  ...syncColumns,
  raw_material_id: text('raw_material_id').notNull(),
  contact_id: text('contact_id'),
  quantity: real('quantity').notNull(),
  unit_price: real('unit_price').notNull(),
  total_price: real('total_price').notNull(),
  purchase_date: text('purchase_date').notNull(),
}, (table) => [index('idx_purchases_material').on(table.raw_material_id)]);

export const products = sqliteTable('products', {
  ...syncColumns,
  name: text('name').notNull(),
  description: text('description'),
  sku: text('sku'),
  color: text('color'),
  qr_code: text('qr_code'),
  labor_hours_per_unit: real('labor_hours_per_unit').default(0),
  suggested_price: real('suggested_price').default(0),
  sale_price: real('sale_price'),
  stock_quantity: integer('stock_quantity').default(0),
}, (table) => [uniqueIndex('idx_products_sku').on(table.sku)]);

export const productRecipes = sqliteTable('product_recipes', {
  ...syncColumns,
  product_id: text('product_id').notNull(),
  raw_material_id: text('raw_material_id').notNull(),
  quantity_used: real('quantity_used').notNull(),
}, (table) => [uniqueIndex('idx_recipe_unique').on(table.product_id, table.raw_material_id)]);

export const productionOrders = sqliteTable('production_orders', {
  ...syncColumns,
  number: integer('number').notNull(),
  product_id: text('product_id').notNull(),
  quantity: integer('quantity').notNull(),
  labor_hours: real('labor_hours').notNull(),
  status: text('status').notNull(),
  material_cost: real('material_cost').default(0),
  labor_cost: real('labor_cost').default(0),
  profit_margin_percent: real('profit_margin_percent').default(0),
  total_cost: real('total_cost').default(0),
  suggested_total_price: real('suggested_total_price').default(0),
  suggested_unit_price: real('suggested_unit_price').default(0),
  notes: text('notes'),
  completed_at: text('completed_at'),
}, (table) => [index('idx_orders_status').on(table.status)]);

export const contacts = sqliteTable('contacts', {
  ...syncColumns,
  name: text('name').notNull(),
  type: text('type').notNull(),
  phone: text('phone'),
  email: text('email'),
  city: text('city'),
  notes: text('notes'),
});

export const stockOutputs = sqliteTable('stock_outputs', {
  ...syncColumns,
  type: text('type').notNull(),
  contact_id: text('contact_id'),
  product_id: text('product_id').notNull(),
  quantity: integer('quantity').notNull(),
  unit_price: real('unit_price').notNull(),
  total: real('total').notNull(),
  status: text('status').notNull(),
  output_date: text('output_date').notNull(),
  settled_at: text('settled_at'),
  notes: text('notes'),
}, (table) => [index('idx_outputs_type_status').on(table.type, table.status), index('idx_outputs_contact').on(table.contact_id)]);
