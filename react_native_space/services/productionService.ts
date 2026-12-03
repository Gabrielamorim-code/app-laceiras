import { Platform } from 'react-native';
import { eq, isNull, and, desc, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { productionOrders, products, productRecipes, rawMaterials } from '../db/schema';
import { newId, now } from './helpers';
import { getSettings } from './settingsService';
import { getRecipe } from './productService';

export type ProductionOrder = {
  id: string; number: number; product_id: string; quantity: number; labor_hours: number; status: string;
  material_cost: number; labor_cost: number; profit_margin_percent: number; total_cost: number;
  suggested_total_price: number; suggested_unit_price: number; notes: string | null; completed_at: string | null;
  product_name?: string;
};

export type MaterialNeed = { id: string; name: string; unit: string; needed: number; available: number; short: number };

export async function getAllOrders(statusFilter?: string): Promise<ProductionOrder[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  let rows;
  if (statusFilter && statusFilter !== 'all') {
    rows = await db.select().from(productionOrders).where(and(eq(productionOrders.status, statusFilter), isNull(productionOrders.deleted_at))).orderBy(desc(productionOrders.created_at));
  } else {
    rows = await db.select().from(productionOrders).where(isNull(productionOrders.deleted_at)).orderBy(desc(productionOrders.created_at));
  }
  return (rows ?? []).map((r: any) => ({ id: r.id, number: r.number, product_id: r.product_id, quantity: r.quantity, labor_hours: r.labor_hours, status: r.status, material_cost: r.material_cost ?? 0, labor_cost: r.labor_cost ?? 0, profit_margin_percent: r.profit_margin_percent ?? 0, total_cost: r.total_cost ?? 0, suggested_total_price: r.suggested_total_price ?? 0, suggested_unit_price: r.suggested_unit_price ?? 0, notes: r.notes, completed_at: r.completed_at }));
}

export async function getOrder(id: string): Promise<ProductionOrder | null> {
  if (Platform.OS === 'web') return null;
  const db = getDb();
  if (!db) return null;
  const rows = await db.select().from(productionOrders).where(eq(productionOrders.id, id)).limit(1);
  const r = rows?.[0];
  if (!r) return null;
  return { id: r.id, number: r.number, product_id: r.product_id, quantity: r.quantity, labor_hours: r.labor_hours, status: r.status, material_cost: r.material_cost ?? 0, labor_cost: r.labor_cost ?? 0, profit_margin_percent: r.profit_margin_percent ?? 0, total_cost: r.total_cost ?? 0, suggested_total_price: r.suggested_total_price ?? 0, suggested_unit_price: r.suggested_unit_price ?? 0, notes: r.notes, completed_at: r.completed_at };
}

export async function getPendingCount(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const db = getDb();
  if (!db) return 0;
  const rows = await db.select({ count: sql<number>`count(*)` }).from(productionOrders).where(and(eq(productionOrders.status, 'pending'), isNull(productionOrders.deleted_at)));
  return rows?.[0]?.count ?? 0;
}

export async function getNextNumber(): Promise<number> {
  const db = getDb();
  if (!db) return 1;
  const rows = await db.select().from(productionOrders).where(isNull(productionOrders.deleted_at));
  const nums = (rows ?? []).map((r: any) => r.number);
  return nums.length ? Math.max(...nums) + 1 : 1;
}

export async function computeOrderCosts(productId: string, quantity: number, laborHours: number): Promise<{ materialCost: number; laborCost: number; totalCost: number; suggestedTotal: number; suggestedUnit: number; margin: number }> {
  const recipe = await getRecipe(productId);
  const s = await getSettings();
  let materialCost = 0;
  for (const r of recipe) {
    materialCost += r.quantity_used * (r.material_avg_cost ?? 0);
  }
  materialCost *= quantity;
  const laborCost = laborHours * s.labor_cost_per_hour;
  const totalCost = materialCost + laborCost;
  const margin = s.profit_margin_percent;
  const suggestedTotal = totalCost * (1 + margin / 100);
  const suggestedUnit = quantity > 0 ? suggestedTotal / quantity : 0;
  return { materialCost, laborCost, totalCost, suggestedTotal, suggestedUnit, margin };
}

export async function getMaterialNeeds(productId: string, quantity: number): Promise<MaterialNeed[]> {
  const recipe = await getRecipe(productId);
  const db = getDb();
  if (!db) return [];
  const needs: MaterialNeed[] = [];
  for (const r of recipe) {
    const matRows = await db.select().from(rawMaterials).where(eq(rawMaterials.id, r.raw_material_id)).limit(1);
    const mat = matRows?.[0];
    const needed = r.quantity_used * quantity;
    const available = mat?.current_stock ?? 0;
    needs.push({ id: r.raw_material_id, name: mat?.name ?? '?', unit: mat?.unit ?? 'un', needed, available, short: Math.max(0, needed - available) });
  }
  return needs;
}

export async function createOrder(data: { product_id: string; quantity: number; labor_hours: number; notes?: string }, complete?: boolean): Promise<{ ok: boolean; id?: string; shortages?: MaterialNeed[] }> {
  const db = getDb();
  if (!db) return { ok: false };
  const costs = await computeOrderCosts(data.product_id, data.quantity, data.labor_hours);
  const id = newId();
  const ts = now();
  const num = await getNextNumber();
  
  await db.insert(productionOrders).values({ id, number: num, product_id: data.product_id, quantity: data.quantity, labor_hours: data.labor_hours, status: complete ? 'completed' : 'pending', material_cost: costs.materialCost, labor_cost: costs.laborCost, profit_margin_percent: costs.margin, total_cost: costs.totalCost, suggested_total_price: costs.suggestedTotal, suggested_unit_price: costs.suggestedUnit, notes: data.notes ?? null, completed_at: complete ? ts : null, created_at: ts, updated_at: ts, dirty: 1 });
  
  if (complete) {
    const result = await completeOrderInternal(db, id, data.product_id, data.quantity, costs.suggestedUnit);
    if (!result.ok) {
      await db.update(productionOrders).set({ status: 'pending', completed_at: null, updated_at: now(), dirty: 1 }).where(eq(productionOrders.id, id));
      return { ok: false, id, shortages: result.shortages };
    }
  }
  return { ok: true, id };
}

async function completeOrderInternal(db: any, orderId: string, productId: string, quantity: number, suggestedUnit: number): Promise<{ ok: boolean; shortages?: MaterialNeed[] }> {
  const recipe = await getRecipe(productId);
  const shortages: MaterialNeed[] = [];
  
  for (const r of recipe) {
    const matRows = await db.select().from(rawMaterials).where(eq(rawMaterials.id, r.raw_material_id)).limit(1);
    const mat = matRows?.[0];
    const needed = r.quantity_used * quantity;
    const available = mat?.current_stock ?? 0;
    if (available < needed) {
      shortages.push({ id: r.raw_material_id, name: mat?.name ?? '?', unit: mat?.unit ?? 'un', needed, available, short: needed - available });
    }
  }
  if (shortages.length) return { ok: false, shortages };
  
  const ts = now();
  for (const r of recipe) {
    const matRows = await db.select().from(rawMaterials).where(eq(rawMaterials.id, r.raw_material_id)).limit(1);
    const mat = matRows?.[0];
    if (mat) {
      const newStock = (mat.current_stock ?? 0) - r.quantity_used * quantity;
      await db.update(rawMaterials).set({ current_stock: Math.max(0, newStock), updated_at: ts, dirty: 1 }).where(eq(rawMaterials.id, r.raw_material_id));
    }
  }
  
  const pRows = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  const prod = pRows?.[0];
  if (prod) {
    const newQty = (prod.stock_quantity ?? 0) + quantity;
    const qr = JSON.stringify({ app: 'lacos', id: productId, sku: prod.sku ?? '', nome: prod.name, preco: suggestedUnit });
    await db.update(products).set({ stock_quantity: newQty, suggested_price: suggestedUnit, qr_code: qr, updated_at: ts, dirty: 1 }).where(eq(products.id, productId));
  }
  
  return { ok: true };
}

export async function completeOrder(id: string): Promise<{ ok: boolean; shortages?: MaterialNeed[] }> {
  const db = getDb();
  if (!db) return { ok: false };
  const order = await getOrder(id);
  if (!order || order.status !== 'pending') return { ok: false };
  
  const costs = await computeOrderCosts(order.product_id, order.quantity, order.labor_hours);
  const ts = now();
  await db.update(productionOrders).set({ material_cost: costs.materialCost, labor_cost: costs.laborCost, total_cost: costs.totalCost, suggested_total_price: costs.suggestedTotal, suggested_unit_price: costs.suggestedUnit, profit_margin_percent: costs.margin, status: 'completed', completed_at: ts, updated_at: ts, dirty: 1 }).where(eq(productionOrders.id, id));
  
  const result = await completeOrderInternal(db, id, order.product_id, order.quantity, costs.suggestedUnit);
  if (!result.ok) {
    await db.update(productionOrders).set({ status: 'pending', completed_at: null, updated_at: now(), dirty: 1 }).where(eq(productionOrders.id, id));
  }
  return result;
}

export async function cancelOrder(id: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.update(productionOrders).set({ status: 'cancelled', updated_at: now(), dirty: 1 }).where(eq(productionOrders.id, id));
}
