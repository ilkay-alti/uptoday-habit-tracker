import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { makeHabit, makeLog, makeProgress } from '@/test/factories';
import {
  buildBackupJson,
  buildLogsCsv,
  exportCsvLogs,
  exportJsonBackup,
  importJsonBackup,
} from '../backup';

const fsState = vi.hoisted(() => ({
  files: new Map<string, string>(),
  deleted: [] as string[],
  created: [] as string[],
}));

const mocks = vi.hoisted(() => ({
  getDocumentAsync: vi.fn(),
  isAvailableAsync: vi.fn().mockResolvedValue(true),
  shareAsync: vi.fn().mockResolvedValue(undefined),
  habitList: vi.fn(),
  habitListReminders: vi.fn(),
  habitUpsert: vi.fn(),
  habitSetArchived: vi.fn(),
  logListAll: vi.fn(),
  logUpsert: vi.fn(),
  categoryList: vi.fn(),
  categoryCreate: vi.fn(),
  progressGet: vi.fn(),
  progressUpdate: vi.fn(),
  progressListBadges: vi.fn(),
}));

vi.mock('expo-file-system', () => {
  class MockFile {
    uri: string;
    constructor(base: string, name?: string) {
      this.uri = name ? `${base}/${name}` : base;
    }
    get exists(): boolean {
      return fsState.files.has(this.uri);
    }
    delete(): void {
      fsState.deleted.push(this.uri);
      fsState.files.delete(this.uri);
    }
    create(): void {
      fsState.created.push(this.uri);
      fsState.files.set(this.uri, '');
    }
    write(content: string): void {
      fsState.files.set(this.uri, content);
    }
    async text(): Promise<string> {
      return fsState.files.get(this.uri) ?? '';
    }
  }
  return {
    File: MockFile,
    Paths: { cache: 'file:///cache' },
  };
});

vi.mock('expo-document-picker', () => ({
  getDocumentAsync: mocks.getDocumentAsync,
}));

vi.mock('expo-sharing', () => ({
  isAvailableAsync: mocks.isAvailableAsync,
  shareAsync: mocks.shareAsync,
}));

vi.mock('@/data/repositories/HabitRepo', () => ({
  HabitRepo: {
    list: mocks.habitList,
    listReminders: mocks.habitListReminders,
    upsert: mocks.habitUpsert,
    setArchived: mocks.habitSetArchived,
  },
}));

vi.mock('@/data/repositories/LogRepo', () => ({
  LogRepo: {
    listAll: mocks.logListAll,
    upsert: mocks.logUpsert,
  },
}));

vi.mock('@/data/repositories/CategoryRepo', () => ({
  CategoryRepo: {
    list: mocks.categoryList,
    create: mocks.categoryCreate,
  },
}));

vi.mock('@/data/repositories/ProgressRepo', () => ({
  ProgressRepo: {
    get: mocks.progressGet,
    update: mocks.progressUpdate,
    listBadges: mocks.progressListBadges,
  },
}));

describe('backup service', () => {
  beforeEach(() => {
    Platform.OS = 'ios';
    fsState.files.clear();
    fsState.deleted.length = 0;
    fsState.created.length = 0;
    vi.clearAllMocks();

    mocks.habitList.mockResolvedValue([
      makeHabit({ id: 'h1', title: 'Read "Deep" Work, Daily', archived: false }),
      makeHabit({ id: 'h2', title: 'Run', archived: true }),
    ]);
    mocks.logListAll.mockResolvedValue([
      makeLog({
        habitId: 'h1',
        date: '2026-03-10',
        value: 1,
        status: 'DONE',
        note: 'Great "focus", 10/10',
      }),
      makeLog({
        habitId: 'unknown',
        date: '2026-03-11',
        value: 0,
        status: 'MISSED',
        missReason: 'TIRED',
        note: null,
      }),
    ]);
    mocks.habitListReminders.mockResolvedValue([
      { id: 'r1', habitId: 'h1', timeHhmm: '09:00', enabled: true },
    ]);
    mocks.categoryList.mockResolvedValue([
      { id: 'cat-focus', name: 'Focus', isSystem: true, sortOrder: 0 },
      { id: 'cat-custom', name: 'Music', isSystem: false, sortOrder: 4 },
    ]);
    mocks.progressGet.mockResolvedValue(makeProgress({ xp: 200, level: 2, coins: 90 }));
    mocks.progressListBadges.mockResolvedValue([
      { id: 'b1', code: 'FIRST_CHAIN', unlockedAt: '2026-03-01T00:00:00.000Z' },
    ]);
    mocks.isAvailableAsync.mockResolvedValue(true);
  });

  it('builds a schemaVersion 1 PulseGrid JSON payload containing archived habits and all tables', async () => {
    const raw = await buildBackupJson();
    const parsed = JSON.parse(raw) as Record<string, unknown>;

    expect(mocks.habitList).toHaveBeenCalledWith({ includeArchived: true });
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.app).toBe('PulseGrid');
    expect((parsed.habits as unknown[]).length).toBe(2);
    expect((parsed.logs as unknown[]).length).toBe(2);
    expect((parsed.reminders as unknown[]).length).toBe(1);
    expect((parsed.categories as unknown[]).length).toBe(2);
    expect((parsed.badges as unknown[]).length).toBe(1);
    expect((parsed.progress as { coins: number }).coins).toBe(90);
  });

  it('builds RFC4180-escaped CSV logs with quotes and commas properly escaped', async () => {
    const csv = await buildLogsCsv();
    const lines = csv.split('\n');

    expect(lines[0]).toBe('date,habit_id,habit_title,value,status,miss_reason,note,updated_at');
    expect(lines[1]).toContain('"h1"');
    expect(lines[1]).toContain('"Read ""Deep"" Work, Daily"');
    expect(lines[1]).toContain('"Great ""focus"", 10/10"');
    expect(lines[2]).toContain('""');
    expect(lines[2]).toContain('TIRED');
  });

  it('writes cache file, replaces existing file, and shares on native export', async () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const jsonPath = `file:///cache/pulsegrid-backup-${dateStamp}.json`;
    fsState.files.set(jsonPath, 'stale');

    const okJson = await exportJsonBackup();
    expect(okJson).toBe(true);
    expect(fsState.deleted).toContain(jsonPath);
    expect(fsState.created).toContain(jsonPath);
    expect(mocks.shareAsync).toHaveBeenCalledWith(jsonPath, { mimeType: 'application/json' });

    mocks.isAvailableAsync.mockResolvedValueOnce(false);
    const okCsv = await exportCsvLogs();
    expect(okCsv).toBe(false);
    expect(fsState.files.get(`file:///cache/pulsegrid-logs-${dateStamp}.csv`)).toContain(
      'date,habit_id,habit_title'
    );
  });

  it('returns restored=false when picker is canceled and throws on invalid payload', async () => {
    mocks.getDocumentAsync.mockResolvedValueOnce({ canceled: true, assets: [] });
    await expect(importJsonBackup()).resolves.toEqual({ restored: false, habitsCount: 0 });

    fsState.files.set('file:///bad.json', JSON.stringify({ schemaVersion: 99 }));
    mocks.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///bad.json' }],
    });
    await expect(importJsonBackup()).rejects.toThrow('Invalid PulseGrid backup payload');
  });

  it('restores custom categories, habits (including archived flag), logs, and progress', async () => {
    const payload = await buildBackupJson();
    fsState.files.set('file:///backup.json', payload);
    mocks.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///backup.json' }],
    });

    const result = await importJsonBackup();
    expect(result).toEqual({ restored: true, habitsCount: 2 });

    // Only non-system category recreated
    expect(mocks.categoryCreate).toHaveBeenCalledTimes(1);
    expect(mocks.categoryCreate).toHaveBeenCalledWith('Music');

    // Both habits upserted; archived habit explicitly flagged
    expect(mocks.habitUpsert).toHaveBeenCalledTimes(2);
    expect(mocks.habitSetArchived).toHaveBeenCalledTimes(1);
    expect(mocks.habitSetArchived).toHaveBeenCalledWith('h2', true);

    // Logs & progress restored
    expect(mocks.logUpsert).toHaveBeenCalledTimes(2);
    expect(mocks.progressUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ xp: 200, level: 2, coins: 90 })
    );
  });
});
