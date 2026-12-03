import { Platform } from 'react-native';
import { eq, isNull, and, like, lte, gt, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { rawMaterials, rawMaterialPurchases, productRecipes } from '../db/
schema';
import { newId, now } from './helpers';
export type Material = {
  id: string; name: string; unit: string; current_stock: number; 
  average_cost: number; min_stock: number;
};
export async function getAllMaterials(search?: string): Promise<Material[]> 
{
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  let q = db.select().from(rawMaterials).where(isNull(rawMaterials.
  deleted_at));
  const rows = await q;
  let results = (rows ?? []).map((r: any) => ({ id: r.id, name: r.name, 
  unit: r.unit, current_stock: r.current_stock ?? 0, average_cost: r.
  average_cost ?? 0, min_stock: r.min_stock ?? 0 }));
  if (search) {
    const s = search.toLowerCase();
    results = results.filter((m: any) => m.name.toLowerCase().includes(s));
  }
  return results.sort((a: any, b: any) => a.name.localeCompare(b.name));
}