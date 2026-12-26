import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import migrations from '../../drizzle/migrations';
import * as schema from './schema';

export const DB_NAME = 'uptoday.db';

export type AppDatabase = ExpoSQLiteDatabase<typeof schema>;

let expoDbInstance: SQLiteDatabase | null = null;
let dbInstance: AppDatabase | null = null;
let initPromise: Promise<AppDatabase> | null = null;

export let db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop) {
    if (!dbInstance) {
      throw new Error('Database accessed before initAndMigrateDatabase() completed.');
    }
    return Reflect.get(dbInstance, prop, dbInstance);
  },
});

export function initAndMigrateDatabase(): Promise<AppDatabase> {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }
  if (!initPromise) {
    initPromise = (async () => {
      const sqlite = await openDatabaseAsync(DB_NAME, {
        enableChangeListener: true,
      });
      try {
        await sqlite.execAsync('PRAGMA foreign_keys = ON;');
        await sqlite.execAsync('PRAGMA journal_mode = WAL;');
      } catch {
        // Ignore pragma failures on restricted SQLite builds
      }
      const instance = drizzle(sqlite, { schema });
      await migrate(instance, migrations);
      expoDbInstance = sqlite;
      dbInstance = instance;
      db = instance;
      return instance;
    })();
  }
  return initPromise;
}

export function getExpoDb(): SQLiteDatabase | null {
  return expoDbInstance;
}
