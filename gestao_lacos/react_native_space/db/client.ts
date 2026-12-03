import { Platform } from 'react-native';
import * as schema from './schema';
type DrizzleDb = any;
let db: DrizzleDb | null = null;
export function getDb(): DrizzleDb | null {
  if (Platform.OS === 'web') return null;
  if (!db) {
    // Use global.__r (Metro's internal require) to truly prevent static 
    analysis
    const r = typeof globalThis !== 'undefined' && (globalThis as any).
    __r ? (globalThis as any).__r : require;
    const expoSqlite = r(r.resolveWeak ? r.resolveWeak('expo-sqlite') : 
    'expo-sqlite');
    const drizzleExpo = r(r.resolveWeak ? r.resolveWeak('drizzle-orm/
    expo-sqlite') : 'drizzle-orm/expo-sqlite');
    const sqlite = expoSqlite.openDatabaseSync('lacos.db');
    db = drizzleExpo.drizzle(sqlite, { schema });
  }
  return db;
}
export type AppDb = NonNullable<ReturnType<typeof getDb>>;