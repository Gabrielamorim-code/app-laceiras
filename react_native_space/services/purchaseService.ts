import { Platform } from 'react-native';
import { eq, isNull, and, desc } from 'drizzle-orm';
import { getDb } from '../db/client';
import { rawMaterialPurchases, rawMaterials } from '../db/schema';
import { newId, now } from './helpers';
import type { Material } from './materialService';

export type Purchase = {
  id: string; raw_material_id: string; contact_id: string | null; quantity: number; unit_price: number; total_price: number; purchase_date: string;
  material_name?: string; material_unit?: string; supplier_name?: string;
};

export async function getAllPurchases(): Promise<Purchase[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(rawMaterialPurchases).where(isNull(rawMaterialPurchases.deleted_at)).orderBy(desc(rawMaterialPurchases.purchase_date));
  return (rows ?? []).map((r: any) => ({ id: r.id, raw_material_id: r.raw_material_id, contact_id: r.contact_id, quantity: r.quantity, unit_price: r.unit_price, total_price: r.total_price, purchase_date: r.purchase_date }));
}

export async function getPurchasesForMaterial(materialId: string): Promise<Purchase[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(rawMaterialPurchases).where(and(eq(rawMaterialPurchases.raw_material_id, materialId), isNull(rawMaterialPurchases.deleted_at))).orderBy(desc(rawMaterialPurchases.purchase_date));
  return (rows ?? []).map((r: any) => ({ id: r.id, raw_material_id: r.raw_material_id, contact_id: r.contact_id, quantity: r.quantity, unit_price: r.unit_price, total_price: r.total_price, purchase_date: r.purchase_date }));
}

export async function createPurchase(data: { raw_material_id: string; contact_id?: string; quantity: number; unit_price: number; purchase_date: string }): Promise<string> {
  const db = getDb();
  if (!db) return '';
  const id = newId();
  const ts = now();
  const total = data.quantity * data.unit_price;
  
  const matRows = await db.select().from(rawMaterials).where(eq(rawMaterials.id, data.raw_material_id)).limit(1);
  const mat = matRows?.[0];
  if (!mat) return '';
  
  const oldStock = mat.current_stock ?? 0;
  const oldAvg = mat.average_cost ?? 0;
  const newStock = oldStock + data.quantity;
  const newAvg = oldStock <= 0 ? data.unit_price : (oldStock * oldAvg + data.quantity * data.unit_price) / newStock;
  
  await db.insert(rawMaterialPurchases).values({ id, raw_material_id: data.raw_material_id, contact_id: data.contact_id ?? null, quantity: data.quantity, unit_price: data.unit_price, total_price: total, purchase_date: data.purchase_date, created_at: ts, updated_at: ts, dirty: 1 });
  await db.update(rawMaterials).set({ current_stock: newStock, average_cost: newAvg, updated_at: ts, dirty: 1 }).where(eq(rawMaterials.id, data.raw_material_id));
  return id;
}

export async function deletePurchase(id: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  const rows = await db.select().from(rawMaterialPurchases).where(eq(rawMaterialPurchases.id, id)).limit(1);
  const p = rows?.[0];
  if (!p) return;
  
  await db.update(rawMaterialPurchases).set({ deleted_at: now(), updated_at: now(), dirty: 1 }).where(eq(rawMaterialPurchases.id, id));
  
  const matRows = await db.select().from(rawMaterials).where(eq(rawMaterials.id, p.raw_material_id)).limit(1);
  const mat = matRows?.[0];
  if (!mat) return;
  
  const newStock = Math.max(0, (mat.current_stock ?? 0) - p.quantity);
  
  const remaining = await db.select().from(rawMaterialPurchases).where(and(eq(rawMaterialPurchases.raw_material_id, p.raw_material_id), isNull(rawMaterialPurchases.deleted_at)));
  let newAvg = mat.average_cost ?? 0;
  if (remaining?.length) {
    const totalQty = remaining.reduce((s: number, r: any) => s + r.quantity, 0);
    const totalVal = remaining.reduce((s: number, r: any) => s + r.total_price, 0);
    newAvg = totalQty > 0 ? totalVal / totalQty : 0;
  }
  
  await db.update(rawMaterials).set({ current_stock: newStock, average_cost: newAvg, updated_at: now(), dirty: 1 }).where(eq(rawMaterials.id, p.raw_material_id));
}
