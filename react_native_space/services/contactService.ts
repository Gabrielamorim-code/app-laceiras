import { Platform } from 'react-native';
import { eq, isNull, and } from 'drizzle-orm';
import { getDb } from '../db/client';
import { contacts, stockOutputs } from '../db/schema';
import { newId, now } from './helpers';

export type Contact = {
  id: string; name: string; type: string; phone: string | null; email: string | null; city: string | null; notes: string | null;
  pending_consignment_value?: number;
};

export async function getAllContacts(typeFilter?: string, search?: string): Promise<Contact[]> {
  if (Platform.OS === 'web') return [];
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(contacts).where(isNull(contacts.deleted_at));
  let results = (rows ?? []).map((r: any) => ({ id: r.id, name: r.name, type: r.type, phone: r.phone, email: r.email, city: r.city, notes: r.notes }));
  if (typeFilter === 'supplier') results = results.filter((c: any) => c.type === 'supplier' || c.type === 'both');
  if (typeFilter === 'consignee') results = results.filter((c: any) => c.type === 'consignee' || c.type === 'both');
  if (search) {
    const s = search.toLowerCase();
    results = results.filter((c: any) => c.name.toLowerCase().includes(s));
  }
  return results.sort((a: any, b: any) => a.name.localeCompare(b.name));
}

export async function getContact(id: string): Promise<Contact | null> {
  if (Platform.OS === 'web') return null;
  const db = getDb();
  if (!db) return null;
  const rows = await db.select().from(contacts).where(and(eq(contacts.id, id), isNull(contacts.deleted_at))).limit(1);
  const r = rows?.[0];
  if (!r) return null;
  return { id: r.id, name: r.name, type: r.type, phone: r.phone, email: r.email, city: r.city, notes: r.notes };
}

export async function saveContact(data: { id?: string; name: string; type: string; phone?: string; email?: string; city?: string; notes?: string }): Promise<string> {
  const db = getDb();
  if (!db) return '';
  const ts = now();
  if (data.id) {
    await db.update(contacts).set({ name: data.name, type: data.type, phone: data.phone ?? null, email: data.email ?? null, city: data.city ?? null, notes: data.notes ?? null, updated_at: ts, dirty: 1 }).where(eq(contacts.id, data.id));
    return data.id;
  }
  const id = newId();
  await db.insert(contacts).values({ id, name: data.name, type: data.type, phone: data.phone ?? null, email: data.email ?? null, city: data.city ?? null, notes: data.notes ?? null, created_at: ts, updated_at: ts, dirty: 1 });
  return id;
}

export async function deleteContact(id: string): Promise<{ ok: boolean; reason?: string }> {
  const db = getDb();
  if (!db) return { ok: false };
  const pending = await db.select().from(stockOutputs).where(and(eq(stockOutputs.contact_id, id), eq(stockOutputs.status, 'pending'), isNull(stockOutputs.deleted_at))).limit(1);
  if ((pending?.length ?? 0) > 0) return { ok: false, reason: 'Contato possui consigna\u00e7\u00f5es pendentes' };
  await db.update(contacts).set({ deleted_at: now(), updated_at: now(), dirty: 1 }).where(eq(contacts.id, id));
  return { ok: true };
}
