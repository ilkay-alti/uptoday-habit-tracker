export interface MigrationBundle {
  journal: {
    entries: {
      idx: number;
      when: number;
      tag: string;
      breakpoints: boolean;
    }[];
  };
  migrations: Record<string, string>;
}

export interface AsyncSqlExecutor {
  execAsync(sql: string): Promise<void>;
  getAppliedTags(): Promise<string[]>;
  recordAppliedTag(tag: string, createdAt: number): Promise<void>;
}

export async function runAsyncSqlMigrations(
  executor: AsyncSqlExecutor,
  bundle: MigrationBundle
): Promise<number> {
  const applied = new Set(await executor.getAppliedTags());
  let appliedCount = 0;

  for (const entry of bundle.journal.entries) {
    if (applied.has(entry.tag)) {
      continue;
    }
    const key = `m${entry.idx.toString().padStart(4, '0')}`;
    const rawSql = bundle.migrations[key];
    if (!rawSql) {
      throw new Error(`Missing SQL migration payload for tag: ${entry.tag}`);
    }

    const statements = rawSql
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      await executor.execAsync(stmt);
    }

    await executor.recordAppliedTag(entry.tag, entry.when);
    applied.add(entry.tag);
    appliedCount += 1;
  }

  return appliedCount;
}
