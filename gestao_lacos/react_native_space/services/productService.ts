import { Platform } from 'react-native';
import { eq, isNull, and, desc, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { products, productRecipes, rawMaterials, productionOrders, 
stockOutputs } from '../db/schema';
import { newId, now } from './helpers';
import { getSettings } from './settingsService';
export type Product = {
  id: string; name: string; description: string | null; sku: string | null; 
  color: string | null;
  labor_hours_per_unit: number; suggested_price: number; sale_price: 
  number | null; stock_quantity: number;
  qr_code: string | null;
};
export type RecipeRow = { id: string; product_id: string; raw_material_id: 
string; quantity_used: number; material_name?: string; material_unit?: 
string; material_avg_cost?: number };
export async function getAllProducts(search?: string): Promise<Product[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(products).where(isNull(products.
  deleted_at));
  let results = (rows ?? []).map((p: any) => mapProduct(p));
  if (search) {
    const s = search.toLowerCase();
    results = results.filter((p: any) => p.name.toLowerCase().includes