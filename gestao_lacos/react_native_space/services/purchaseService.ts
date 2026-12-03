import { Platform } from 'react-native';
import { eq, isNull, and, desc } from 'drizzle-orm';
import { getDb } from '../db/client';
import { rawMaterialPurchases, rawMaterials } from '../db/schema';
import { newId, now } from './helpers';
import type { Material } from './materialService';
export type Purchase = {
  id: string; raw_material_id: string; contact_id: string | null; quantity: 
  number; unit_price: number; total_price: number; purchase_date: string;
  material_name?: string; material_unit?: string; supplier_name?: string;
};
export async function getAllPurchases(): Promise<Purchase[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(rawMaterialPurchases).where(isNull
  (rawMaterialPurchases.deleted_at)).orderBy(desc(rawMaterialPurchases.
  purchase_date));
  return (rows ?? []).map((r: any) => ({ id: r.id, raw_material_id: r.
  raw_material_id, contact_id: r.contact_id, quantity: r.quantity, 
  unit_price: r.unit_price, total_price: r.total_price, purchase_date: r.
  purchase_date }));
}
export async function getPurchasesForMaterial(materialId: string): 
Promise<Purchase[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();