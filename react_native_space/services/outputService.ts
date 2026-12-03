import { Platform } from 'react-native';
import { eq, isNull, and, desc, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { stockOutputs, products } from '../db/schema';
import { newId, now } from './helpers';

export type StockOutput = {
  id: string; type: string; contact_id: string | null; product_id: string; quantity: number;
  unit_price: number; total: number; status: string; output_date: string; settled_at: string | null; notes: string | null;
  product_name?: string; contact_name?: string;
};

export async function getAllOutputs(type?: string, status?: string): Promise<StockOutput[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(stockOutputs).where(isNull(stockOutputs.deleted_at)).orderBy(desc(stockOutputs.output_date));
  let results = (rows ?? []).map((r: any) => mapOutput(r));
  if (type) results = results.filter((r: any) => r.type === type);
  if (status) results = results.filter((r: any) => r.status === status);
  return results;
}

function mapOutput(r: any): StockOutput {
  return { id: r.id, type: r.type, contact_id: r.contact_id, product_id: r.product_id, quantity: r.quantity, unit_price: r.unit_price, total: r.total, status: r.status, output_date: r.output_date, settled_at: r.settled_at, notes: r.notes };
}

export async function getMonthRevenue(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const db = getDb();
  if (!db) return 0;
  const nowDate = new Date();
  const monthStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1).toISOString();
  const rows = await db.select().from(stockOutputs).where(and(eq(stockOutputs.status, 'sold'), isNull(stockOutputs.deleted_at)));
  return (rows ?? []).filter((r: any) => r.output_date >= monthStart).reduce((s: number, r: any) => s + (r.total ?? 0), 0);
}

export async function getMonthSalesCount(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const db = getDb();
  if (!db) return 0;
  const nowDate = new Date();
  const monthStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1).toISOString();
  const rows = await db.select().from(stockOutputs).where(and(eq(stockOutputs.status, 'sold'), eq(stockOutputs.type, 'sale'), isNull(stockOutputs.deleted_at)));
  return (rows ?? []).filter((r: any) => r.output_date >= monthStart).length;
}

export async function getMonthSettlementCount(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const db = getDb();
  if (!db) return 0;
  const nowDate = new Date();
  const monthStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1).toISOString();
  const rows = await db.select().from(stockOutputs).where(and(eq(stockOutputs.status, 'sold'), eq(stockOutputs.type, 'consignment'), isNull(stockOutputs.deleted_at)));
  return (rows ?? []).filter((r: any) => (r.settled_at ?? '') >= monthStart).length;
}

export async function getConsignmentValue(): Promise<{ value: number; count: number }> {
  if (Platform.OS === 'web') return { value: 0, count: 0 };
  const db = getDb();
  if (!db) return { value: 0, count: 0 };
  const rows = await db.select().from(stockOutputs).where(and(eq(stockOutputs.type, 'consignment'), eq(stockOutputs.status, 'pending'), isNull(stockOutputs.deleted_at)));
  const value = (rows ?? []).reduce((s: number, r: any) => s + (r.total ?? 0), 0);
  return { value, count: (rows ?? []).reduce((s: number, r: any) => s + (r.quantity ?? 0), 0) };
}

export async function createOutput(data: { type: string; product_id: string; contact_id?: string; quantity: number; unit_price: number; output_date: string; notes?: string }): Promise<string> {
  const db = getDb();
  if (!db) return '';
  const id = newId();
  const ts = now();
  const total = data.quantity * data.unit_price;
  const status = data.type === 'sale' ? 'sold' : 'pending';
  
  await db.insert(stockOutputs).values({ id, type: data.type, contact_id: data.contact_id ?? null, product_id: data.product_id, quantity: data.quantity, unit_price: data.unit_price, total, status, output_date: data.output_date, settled_at: data.type === 'sale' ? ts : null, notes: data.notes ?? null, created_at: ts, updated_at: ts, dirty: 1 });
  
  const pRows = await db.select().from(products).where(eq(products.id, data.product_id)).limit(1);
  const prod = pRows?.[0];
  if (prod) {
    await db.update(products).set({ stock_quantity: Math.max(0, (prod.stock_quantity ?? 0) - data.quantity), updated_at: ts, dirty: 1 }).where(eq(products.id, data.product_id));
  }
  return id;
}

export async function getOutput(id: string): Promise<StockOutput | null> {
  if (Platform.OS === 'web') return null;
  const db = getDb();
  if (!db) return null;
  const rows = await db.select().from(stockOutputs).where(eq(stockOutputs.id, id)).limit(1);
  return rows?.[0] ? mapOutput(rows[0]) : null;
}

export async function settleConsignment(id: string, action: 'sold' | 'returned'): Promise<void> {
  const db = getDb();
  if (!db) return;
  const o = await getOutput(id);
  if (!o || o.status !== 'pending') return;
  const ts = now();
  await db.update(stockOutputs).set({ status: action === 'sold' ? 'sold' : 'returned', settled_at: ts, updated_at: ts, dirty: 1 }).where(eq(stockOutputs.id, id));
  if (action === 'returned') {
    const pRows = await db.select().from(products).where(eq(products.id, o.product_id)).limit(1);
    const prod = pRows?.[0];
    if (prod) {
      await db.update(products).set({ stock_quantity: (prod.stock_quantity ?? 0) + o.quantity, updated_at: ts, dirty: 1 }).where(eq(products.id, o.product_id));
    }
  }
}

export async function deleteOutput(id: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  const o = await getOutput(id);
  if (!o) return;
  const ts = now();
  await db.update(stockOutputs).set({ deleted_at: ts, updated_at: ts, dirty: 1 }).where(eq(stockOutputs.id, id));
  if (o.status === 'sold' || o.status === 'pending') {
    const pRows = await db.select().from(products).where(eq(products.id, o.product_id)).limit(1);
    const prod = pRows?.[0];
    if (prod) {
      await db.update(products).set({ stock_quantity: (prod.stock_quantity ?? 0) + o.quantity, updated_at: ts, dirty: 1 }).where(eq(products.id, o.product_id));
    }
  }
}

export async function getConsignmentByContact(contactId: string): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const db = getDb();
  if (!db) return 0;
  const rows = await db.select().from(stockOutputs).where(and(eq(stockOutputs.contact_id, contactId), eq(stockOutputs.type, 'consignment'), eq(stockOutputs.status, 'pending'), isNull(stockOutputs.deleted_at)));
  return (rows ?? []).reduce((s: number, r: any) => s + (r.total ?? 0), 0);
}
