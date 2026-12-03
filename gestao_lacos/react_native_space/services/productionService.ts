import { Platform } from 'react-native';
import { eq, isNull, and, desc, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { productionOrders, products, productRecipes, rawMaterials } from 
'../db/schema';
import { newId, now } from './helpers';
import { getSettings } from './settingsService';
import { getRecipe } from './productService';
export type ProductionOrder = {
  id: string; number: number; product_id: string; quantity: number; 
  labor_hours: number; status: string;
  material_cost: number; labor_cost: number; profit_margin_percent: number; 
  total_cost: number;
  suggested_total_price: number; suggested_unit_price: number; notes: 
  string | null; completed_at: string | null;
  product_name?: string;
};
export type MaterialNeed = { id: string; name: string; unit: string; 
needed: number; available: number; short: number };
export async function getAllOrders(statusFilter?: string): 
Promise<ProductionOrder[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  let rows;
  if (statusFilter && statusFilter !== 'all') {
    rows = await db.select().from(productionOrders).where(and(eq