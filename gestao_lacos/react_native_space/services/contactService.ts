import { Platform } from 'react-native';
import { eq, isNull, and } from 'drizzle-orm';
import { getDb } from '../db/client';
import { contacts, stockOutputs } from '../db/schema';
import { newId, now } from './helpers';
export type Contact = {
  id: string; name: string; type: string; phone: string | null; email: 
  string | null; city: string | null; notes: string | null;
  pending_consignment_value?: number;
};
export async function getAllContacts(typeFilter?: string, search?: string): 
Promise<Contact[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(contacts).where(isNull(contacts.
  deleted_at));
  let results = (rows ?? []).map((r: any) => ({ id: r.id, name: r.name, 
  type: r.type, phone: r.phone, email: r.email, city: r.city, notes: r.
  notes }));
  if (typeFilter === 'supplier') results = results.filter((c: any) => c.
  type === 'supplier' || c.type === 'both');
  if (typeFilter === 'consignee') results = results.filter((c: any) => c.
  type === 'consignee' || c.type === 'both');
  if (search) {
    const s = search.toLowerCase();
    results = results.filter((c: any) => c.name.toLowerCase().includes(s));
  }