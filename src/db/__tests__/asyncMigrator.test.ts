import { describe, expect, it } from 'vitest';
import { runAsyncSqlMigrations, type AsyncSqlExecutor } from '../asyncMigrator';

describe('async SQL migration runner (Web SharedArrayBuffer-free)', () => {
  it('applies pending migrations once in order and skips already applied ones on re-run', async () => {
    const executed: string[] = [];
    const appliedTags = new Set<string>();

    const executor: AsyncSqlExecutor = {
      async execAsync(sql: string) {
        executed.push(sql);
      },
      async getAppliedTags() {
        return [...appliedTags];
      },
      async recordAppliedTag(tag: string) {
        appliedTags.add(tag);
      },
    };

    const bundle = {
      journal: {
        entries: [
          { idx: 0, when: 1, tag: '0000_init', breakpoints: true },
          { idx: 1, when: 2, tag: '0001_sync', breakpoints: true },
        ],
      },
      migrations: {
        m0000: 'CREATE TABLE a (id text);--> statement-breakpoint\nCREATE INDEX idx_a ON a(id);',
        m0001: 'ALTER TABLE a ADD col text;',
      },
    };

    const firstCount = await runAsyncSqlMigrations(executor, bundle);
    expect(firstCount).toBe(2);
    expect(appliedTags.size).toBe(2);
    expect(executed).toEqual([
      'CREATE TABLE a (id text);',
      'CREATE INDEX idx_a ON a(id);',
      'ALTER TABLE a ADD col text;',
    ]);

    // Second run is a clean idempotent no-op
    executed.length = 0;
    const secondCount = await runAsyncSqlMigrations(executor, bundle);
    expect(secondCount).toBe(0);
    expect(executed).toHaveLength(0);
  });
});
