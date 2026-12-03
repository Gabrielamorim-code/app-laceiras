import { Platform } from 'react-native';
import { eq } from 'drizzle-orm';
import { getDb } from '../db/client';
import { settings } from '../db/schema';
import { now } from './helpers';

export type Settings = {
  id: string;
  profit_margin_percent: number;
  labor_cost_per_hour: number;
  configured: number;
};

const DEFAULTS: Settings = { id: 'default', profit_margin_percent: 100, labor_cost_per_hour: 15, configured: 0 };

export async function getSettings(): Promise<Settings> {
  if (Platform.OS === 'web') return DEFAULTS;
  const db = getDb();
  if (!db) return DEFAULTS;
  const rows = await db.select().from(settings).where(eq(settings.id, 'default')).limit(1);
  if (rows?.length) {
    const r = rows[0]!;
    return { id: r.id, profit_margin_percent: r.profit_margin_percent ?? 100, labor_cost_per_hour: r.labor_cost_per_hour ?? 15, configured: r.configured ?? 0 };
  }
  const ts = now();
  await db.insert(settings).values({ id: 'default', profit_margin_percent: 100, labor_cost_per_hour: 15, configured: 0, created_at: ts, updated_at: ts, dirty: 1 });
  return DEFAULTS;
}

export async function saveSettings(margin: number, labor: number): Promise<void> {
  if (Platform.OS === 'web') return;
  const db = getDb();
  if (!db) return;
  await db.update(settings).set({ profit_margin_percent: margin, labor_cost_per_hour: labor, configured: 1, updated_at: now(), dirty: 1 }).where(eq(settings.id, 'default'));
}
