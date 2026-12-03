import { Platform } from 'react-native';
import { eq, isNull, and, like, lte, gt, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { rawMaterials, rawMaterialPurchases, productRecipes } from '../db/schema';
import { newId, now } from './helpers';

export type Material = {
  id: string; name: string; unit: string; current_stock: number; average_cost: number; min_stock: number;
};

export async function getAllMaterials(search?: string): Promise<Material[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  let q = db.select().from(rawMaterials).where(isNull(rawMaterials.deleted_at));
  const rows = await q;
  let results = (rows ?? []).map((r: any) => ({ id: r.id, name: r.name, unit: r.unit, current_stock: r.current_stock ?? 0, average_cost: r.average_cost ?? 0, min_stock: r.min_stock ?? 0 }));
  if (search) {
    const s = search.toLowerCase();
    results = results.filter((m: any) => m.name.toLowerCase().includes(s));
  }
  return results.sort((a: any, b: any) => a.name.localeCompare(b.name));
}

export async function getMaterial(id: string): Promise<Material | null> {
  if (Platform.OS === 'web') return null;
  const db = getDb();
  if (!db) return null;
  const rows = await db.select().from(rawMaterials).where(and(eq(rawMaterials.id, id), isNull(rawMaterials.deleted_at))).limit(1);
  const r = rows?.[0];
  if (!r) return null;
  return { id: r.id, name: r.name, unit: r.unit, current_stock: r.current_stock ?? 0, average_cost: r.average_cost ?? 0, min_stock: r.min_stock ?? 0 };
}

export async function createMaterial(data: { name: string; unit: string; min_stock?: number; current_stock?: number; average_cost?: number }): Promise<string> {
  const db = getDb();
  if (!db) return '';
  const id = newId();
  const ts = now();
  await db.insert(rawMaterials).values({ id, name: data.name, unit: data.unit, min_stock: data.min_stock ?? 0, current_stock: data.current_stock ?? 0, average_cost: data.average_cost ?? 0, created_at: ts, updated_at: ts, dirty: 1 });
  return id;
}

export async function updateMaterial(id: string, data: { name: string; unit: string; min_stock?: number }): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.update(rawMaterials).set({ name: data.name, unit: data.unit, min_stock: data.min_stock ?? 0, updated_at: now(), dirty: 1 }).where(eq(rawMaterials.id, id));
}

export async function deleteMaterial(id: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const recipes = await db.select().from(productRecipes).where(eq(productRecipes.raw_material_id, id)).limit(1);
  if (recipes?.length) return false;
  await db.update(rawMaterials).set({ deleted_at: now(), updated_at: now(), dirty: 1 }).where(eq(rawMaterials.id, id));
  return true;
}

export async function getLowStockMaterials(limit = 5): Promise<Material[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(rawMaterials).where(and(isNull(rawMaterials.deleted_at), gt(rawMaterials.min_stock, 0)));
  return (rows ?? []).filter((r: any) => (r.current_stock ?? 0) <= (r.min_stock ?? 0)).map((r: any) => ({ id: r.id, name: r.name, unit: r.unit, current_stock: r.current_stock ?? 0, average_cost: r.average_cost ?? 0, min_stock: r.min_stock ?? 0 })).slice(0, limit);
}

export async function getLowStockCount(): Promise<number> {
  const items = await getLowStockMaterials(999);
  return items.length;
}

export async function isMaterialUsedInRecipes(id: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const recipes = await db.select().from(productRecipes).where(eq(productRecipes.raw_material_id, id)).limit(1);
  return (recipes?.length ?? 0) > 0;
}
