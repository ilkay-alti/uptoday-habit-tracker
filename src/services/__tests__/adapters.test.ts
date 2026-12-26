import { describe, expect, it, vi } from 'vitest';
import { AdMobRewardedAdService, createAdService, MockAdService } from '../ads';
import {
  createMonetizationService,
  MockMonetizationService,
  RevenueCatMonetizationService,
} from '../monetization';
import { MockCloudSyncService, SupabaseSyncService } from '../sync';

describe('native SDK adapter factories (Expo Go vs Production CNG)', () => {
  it('selects Mock adapters in Expo Go or when keys are omitted, and Native adapters in Prod', () => {
    expect(createMonetizationService({ isExpoGo: true, apiKey: 'rc_live_123' })).toBeInstanceOf(
      MockMonetizationService
    );
    expect(createMonetizationService({ isExpoGo: false, apiKey: undefined })).toBeInstanceOf(
      MockMonetizationService
    );
    expect(createMonetizationService({ isExpoGo: false, apiKey: 'rc_live_123' })).toBeInstanceOf(
      RevenueCatMonetizationService
    );

    expect(createAdService({ isExpoGo: true, adUnitId: 'ca-app-pub-123' })).toBeInstanceOf(
      MockAdService
    );
    expect(createAdService({ isExpoGo: false, adUnitId: undefined })).toBeInstanceOf(
      MockAdService
    );
    expect(createAdService({ isExpoGo: false, adUnitId: 'ca-app-pub-123' })).toBeInstanceOf(
      AdMobRewardedAdService
    );
  });

  it('pushes outbox batches cleanly via MockCloudSyncService and SupabaseSyncService', async () => {
    const mockSync = new MockCloudSyncService();
    const res = await mockSync.pushOutbox([
      {
        id: 'o1',
        entityType: 'habit',
        entityId: 'h1',
        operation: 'upsert',
        payloadJson: '{}',
        createdAt: '2026-12-26T00:00:00.000Z',
      },
    ]);
    expect(res.ok).toBe(true);
    expect(res.pushedCount).toBe(1);

    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }));
    const supabaseSync = new SupabaseSyncService({
      supabaseUrl: 'https://example.supabase.co',
      anonKey: 'anon-key',
      accessToken: 'jwt-token',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const prodRes = await supabaseSync.pushOutbox([
      {
        id: 'o1',
        entityType: 'habit_log',
        entityId: 'l1',
        operation: 'upsert',
        payloadJson: '{"durationMinutes":25}',
        createdAt: '2026-12-26T00:00:00.000Z',
      },
    ]);
    expect(prodRes.ok).toBe(true);
    expect(prodRes.pushedCount).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
