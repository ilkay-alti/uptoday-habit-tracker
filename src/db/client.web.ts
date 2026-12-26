import { drizzle, type SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import {
  openDatabaseAsync,
  type SQLiteBindParams,
  type SQLiteDatabase,
} from 'expo-sqlite';
import migrations from '../../drizzle/migrations';
import { runAsyncSqlMigrations } from './asyncMigrator';
import * as schema from './schema';

export const DB_NAME = 'uptoday.db';

export type AppDatabase = SqliteRemoteDatabase<typeof schema>;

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

function createAsyncProxyDriver(sqlite: SQLiteDatabase): AppDatabase {
  return drizzle(
    async (sqlText, params, method) => {
      const boundParams = (params ?? []) as SQLiteBindParams;

      if (method === 'run') {
        await sqlite.runAsync(sqlText, boundParams);
        return { rows: [] };
      }

      const stmt = await sqlite.prepareAsync(sqlText);
      try {
        const res = await stmt.executeForRawResultAsync(boundParams);
        const allRows = await res.getAllAsync();
        if (method === 'get') {
          return { rows: (allRows[0] as unknown[] | undefined) as unknown as unknown[] };
        }
        return { rows: allRows };
      } finally {
        await stmt.finalizeAsync();
      }
    },
    { schema }
  );
}

export function initAndMigrateDatabase(): Promise<AppDatabase> {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }
  if (!initPromise) {
    initPromise = (async () => {
      const sqlite = await openDatabaseAsync(DB_NAME);
      try {
        await sqlite.execAsync('PRAGMA foreign_keys = ON;');
      } catch {
        // Ignore on restricted Web VFS
      }

      await sqlite.execAsync(
        'CREATE TABLE IF NOT EXISTS "__uptoday_migrations" (tag text PRIMARY KEY NOT NULL, created_at integer NOT NULL);'
      );

      await runAsyncSqlMigrations(
        {
          execAsync: (stmt) => sqlite.execAsync(stmt),
          getAppliedTags: async () => {
            const rows = await sqlite.getAllAsync<{ tag: string }>(
              'SELECT tag FROM "__uptoday_migrations";'
            );
            return rows.map((r) => r.tag);
          },
          recordAppliedTag: async (tag, createdAt) => {
            await sqlite.runAsync(
              'INSERT OR IGNORE INTO "__uptoday_migrations" (tag, created_at) VALUES (?, ?);',
              [tag, createdAt]
            );
          },
        },
        migrations
      );

      const instance = createAsyncProxyDriver(sqlite);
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
