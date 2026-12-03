import { Platform } from 'react-native';
import { eq, isNull, and, desc, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { products, productRecipes, rawMaterials, productionOrders, stockOutputs } from '../db/schema';
import { newId, now } from './helpers';
import { getSettings } from './settingsService';

export type Product = {
  id: string; name: string; description: string | null; sku: string | null; color: string | null;
  labor_hours_per_unit: number; suggested_price: number; sale_price: number | null; stock_quantity: number;
  qr_code: string | null;
};

export type RecipeRow = { id: string; product_id: string; raw_material_id: string; quantity_used: number; material_name?: string; material_unit?: string; material_avg_cost?: number };

export async function getAllProducts(search?: string): Promise<Product[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(products).where(isNull(products.deleted_at));
  let results = (rows ?? []).map((p: any) => mapProduct(p));
  if (search) {
    const s = search.toLowerCase();
    results = results.filter((p: any) => p.name.toLowerCase().includes(s) || (p.sku ?? '').toLowerCase().includes(s));
  }
  return results.sort((a: any, b: any) => a.name.localeCompare(b.name));
}

export async function getProduct(id: string): Promise<Product | null> {
  if (Platform.OS === 'web') return null;
  const db = getDb();
  if (!db) return null;
  const rows = await db.select().from(products).where(and(eq(products.id, id), isNull(products.deleted_at))).limit(1);
  return rows?.[0] ? mapProduct(rows[0]) : null;
}

function mapProduct(r: any): Product {
  return { id: r.id, name: r.name, description: r.description, sku: r.sku, color: r.color, labor_hours_per_unit: r.labor_hours_per_unit ?? 0, suggested_price: r.suggested_price ?? 0, sale_price: r.sale_price, stock_quantity: r.stock_quantity ?? 0, qr_code: r.qr_code };
}

export async function getRecipe(productId: string): Promise<RecipeRow[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(productRecipes).where(and(eq(productRecipes.product_id, productId), isNull(productRecipes.deleted_at)));
  const result: RecipeRow[] = [];
  for (const r of rows ?? []) {
    const matRows = await db.select().from(rawMaterials).where(eq(rawMaterials.id, r.raw_material_id)).limit(1);
    const mat = matRows?.[0];
    result.push({ id: r.id, product_id: r.product_id, raw_material_id: r.raw_material_id, quantity_used: r.quantity_used, material_name: mat?.name ?? '?', material_unit: mat?.unit ?? 'un', material_avg_cost: mat?.average_cost ?? 0 });
  }
  return result;
}

export async function getProductCount(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const db = getDb();
  if (!db) return 0;
  const rows = await db.select({ count: sql<number>`count(*)` }).from(products).where(isNull(products.deleted_at));
  return rows?.[0]?.count ?? 0;
}

export async function getNextSku(): Promise<string> {
  if (Platform.OS === 'web') return 'LAC-0001';
  const db = getDb();
  if (!db) return 'LAC-0001';
  const rows = await db.select().from(products).where(isNull(products.deleted_at));
  const nums = (rows ?? []).map((r: any) => {
    const m = r.sku?.match(/LAC-(\d+)/);
    return m ? parseInt(m[1], 10) : 0;
  });
  const max = nums.length ? Math.max(...nums) : 0;
  return `LAC-${String(max + 1).padStart(4, '0')}`;
}

function generateQrCode(id: string, sku: string | null, name: string, price: number): string {
  return JSON.stringify({ app: 'lacos', id, sku: sku ?? '', nome: name, preco: price });
}

export async function computeSuggestedPrice(recipe: { raw_material_id: string; quantity_used: number }[], laborHours: number): Promise<{ materialCost: number; laborCost: number; totalCost: number; suggestedPrice: number; margin: number }> {
  const db = getDb();
  const s = await getSettings();
  let materialCost = 0;
  if (db) {
    for (const r of recipe) {
      const matRows = await db.select().from(rawMaterials).where(eq(rawMaterials.id, r.raw_material_id)).limit(1);
      const mat = matRows?.[0];
      materialCost += r.quantity_used * (mat?.average_cost ?? 0);
    }
  }
  const laborCost = laborHours * s.labor_cost_per_hour;
  const totalCost = materialCost + laborCost;
  const margin = s.profit_margin_percent;
  const suggestedPrice = totalCost * (1 + margin / 100);
  return { materialCost, laborCost, totalCost, suggestedPrice, margin };
}

export async function saveProduct(data: { id?: string; name: string; description?: string; sku: string; color: string; labor_hours_per_unit: number; sale_price?: number; recipe: { raw_material_id: string; quantity_used: number }[] }): Promise<string> {
  const db = getDb();
  if (!db) return '';
  const ts = now();
  const pricing = await computeSuggestedPrice(data.recipe, data.labor_hours_per_unit);
  const isNew = !data.id;
  const id = data.id ?? newId();
  const qr = generateQrCode(id, data.sku, data.name, data.sale_price ?? pricing.suggestedPrice);
  
  if (isNew) {
    await db.insert(products).values({ id, name: data.name, description: data.description ?? null, sku: data.sku, color: data.color, labor_hours_per_unit: data.labor_hours_per_unit, suggested_price: pricing.suggestedPrice, sale_price: data.sale_price ?? null, stock_quantity: 0, qr_code: qr, created_at: ts, updated_at: ts, dirty: 1 });
  } else {
    await db.update(products).set({ name: data.name, description: data.description ?? null, sku: data.sku, color: data.color, labor_hours_per_unit: data.labor_hours_per_unit, suggested_price: pricing.suggestedPrice, sale_price: data.sale_price ?? null, qr_code: qr, updated_at: ts, dirty: 1 }).where(eq(products.id, id));
    // delete old recipe
    const oldRecipes = await db.select().from(productRecipes).where(eq(productRecipes.product_id, id));
    for (const old of oldRecipes ?? []) {
      await db.update(productRecipes).set({ deleted_at: ts, updated_at: ts, dirty: 1 }).where(eq(productRecipes.id, old.id));
    }
  }
  // insert recipe
  for (const r of data.recipe) {
    await db.insert(productRecipes).values({ id: newId(), product_id: id, raw_material_id: r.raw_material_id, quantity_used: r.quantity_used, created_at: ts, updated_at: ts, dirty: 1 });
  }
  return id;
}

export async function deleteProduct(id: string): Promise<{ ok: boolean; reason?: string }> {
  const db = getDb();
  if (!db) return { ok: false };
  const orders = await db.select().from(productionOrders).where(and(eq(productionOrders.product_id, id), isNull(productionOrders.deleted_at))).limit(1);
  const outputs = await db.select().from(stockOutputs).where(and(eq(stockOutputs.product_id, id), isNull(stockOutputs.deleted_at))).limit(1);
  if ((orders?.length ?? 0) > 0 || (outputs?.length ?? 0) > 0) return { ok: false, reason: 'Produto possui ordens ou saídas' };
  await db.update(products).set({ deleted_at: now(), updated_at: now(), dirty: 1 }).where(eq(products.id, id));
  return { ok: true };
}

export async function getProductsUsing(materialId: string): Promise<Product[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const recipes = await db.select().from(productRecipes).where(and(eq(productRecipes.raw_material_id, materialId), isNull(productRecipes.deleted_at)));
  const result: Product[] = [];
  for (const r of recipes ?? []) {
    const p = await getProduct(r.product_id);
    if (p) result.push(p);
  }
  return result;
}
