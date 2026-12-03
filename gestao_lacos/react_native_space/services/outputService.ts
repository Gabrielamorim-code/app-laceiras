import { Platform } from 'react-native';
import { eq, isNull, and, desc, sql } from 'drizzle-orm';
import { getDb } from '../db/client';
import { stockOutputs, products } from '../db/schema';
import { newId, now } from './helpers';
export type StockOutput = {
  id: string; type: string; contact_id: string | null; product_id: string; 
  quantity: number;
  unit_price: number; total: number; status: string; output_date: string; 
  settled_at: string | null; notes: string | null;
  product_name?: string; contact_name?: string;
};
export async function getAllOutputs(type?: string, status?: string): 
Promise<StockOutput[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(stockOutputs).where(isNull
  (stockOutputs.deleted_at)).orderBy(desc(stockOutputs.output_date));
  let results = (rows ?? []).map((r: any) => mapOutput(r));
  if (type) results = results.filter((r: any) => r.type === type);
  if (status) results = results.filter((r: any) => r.status === status);
  return results;
}
function mapOutput(r: any): StockOutput {
  return { id: r.id, type: r.type, contact_id: r.contact_id, product_id: r.
  product_id, quantity: r.quantity, unit_price: r.unit_price, total: r.