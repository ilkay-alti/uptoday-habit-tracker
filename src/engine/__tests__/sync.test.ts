import { describe, expect, it } from 'vitest';
import {
  deduplicateOutbox,
  mergeRemoteLogs,
  mergeRemoteProfile,
  type SyncOutboxItem,
} from '../sync';

describe('offline-first cloud sync engine', () => {
  it('collapses repeated entity upserts while preserving distinct append-only logs', () => {
    const items: SyncOutboxItem[] = [
      {
        id: 'o1',
        entityType: 'habit',
        entityId: 'h1',
        operation: 'upsert',
        payloadJson: '{"name":"Old"}',
        createdAt: '2026-12-26T01:00:00.000Z',
      },
      {
        id: 'o2',
        entityType: 'habit_log',
        entityId: 'l1',
        operation: 'upsert',
        payloadJson: '{"durationMinutes":25}',
        createdAt: '2026-12-26T01:05:00.000Z',
      },
      {
        id: 'o3',
        entityType: 'habit',
        entityId: 'h1',
        operation: 'upsert',
        payloadJson: '{"name":"New"}',
        createdAt: '2026-12-26T01:10:00.000Z',
      },
      {
        id: 'o4',
        entityType: 'habit_log',
        entityId: 'l2',
        operation: 'upsert',
        payloadJson: '{"durationMinutes":30}',
        createdAt: '2026-12-26T01:15:00.000Z',
      },
    ];

    const compacted = deduplicateOutbox(items);
    expect(compacted).toHaveLength(3);
    expect(compacted.find((i) => i.entityId === 'h1')?.payloadJson).toBe('{"name":"New"}');
    expect(compacted.filter((i) => i.entityType === 'habit_log')).toHaveLength(2);
  });

  it('merges local and remote habit logs via additive set-union without dropping entries', () => {
    const merged = mergeRemoteLogs(
      [
        { id: 'l1', dateKey: '2026-12-25', durationMinutes: 30 },
        { id: 'l2', dateKey: '2026-12-26', durationMinutes: 20 },
      ],
      [
        { id: 'l2', dateKey: '2026-12-26', durationMinutes: 20 },
        { id: 'l3', dateKey: '2026-12-26', durationMinutes: 45 },
      ]
    );

    expect(merged).toHaveLength(3);
    expect(merged.map((l) => l.id).sort()).toEqual(['l1', 'l2', 'l3']);
  });

  it('merges profile state using max monotonic progression and LWW preferences', () => {
    const merged = mergeRemoteProfile(
      {
        totalXp: 500,
        globalLevel: 4,
        coins: 120,
        isPro: false,
        locale: 'tr',
        activeSoundPack: 'crystal_chime',
        updatedAt: '2026-12-26T02:00:00.000Z',
      },
      {
        totalXp: 420,
        globalLevel: 3,
        coins: 180,
        isPro: true,
        locale: 'en',
        activeSoundPack: 'default',
        updatedAt: '2026-12-26T01:00:00.000Z',
      }
    );

    expect(merged.totalXp).toBe(500);
    expect(merged.globalLevel).toBe(4);
    expect(merged.coins).toBe(180);
    expect(merged.isPro).toBe(true);
    expect(merged.locale).toBe('tr');
    expect(merged.activeSoundPack).toBe('crystal_chime');
  });
});
