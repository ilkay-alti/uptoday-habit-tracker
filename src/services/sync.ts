import { deduplicateOutbox, type SyncOutboxItem } from '@/engine/sync';

export interface SyncPushResult {
  ok: boolean;
  pushedCount: number;
  syncedAtIso: string;
  error?: string;
}

export interface ICloudSyncService {
  pushOutbox(items: readonly SyncOutboxItem[]): Promise<SyncPushResult>;
}

export class MockCloudSyncService implements ICloudSyncService {
  async pushOutbox(items: readonly SyncOutboxItem[]): Promise<SyncPushResult> {
    const compacted = deduplicateOutbox(items);
    return {
      ok: true,
      pushedCount: compacted.length,
      syncedAtIso: new Date().toISOString(),
    };
  }
}

export class SupabaseSyncService implements ICloudSyncService {
  private readonly supabaseUrl: string;
  private readonly anonKey: string;
  private readonly accessToken: string | null;
  private readonly fetchImpl: typeof fetch;

  constructor(config: {
    supabaseUrl: string;
    anonKey: string;
    accessToken?: string | null;
    fetchImpl?: typeof fetch;
  }) {
    this.supabaseUrl = config.supabaseUrl.replace(/\/+$/, '');
    this.anonKey = config.anonKey;
    this.accessToken = config.accessToken ?? null;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async pushOutbox(items: readonly SyncOutboxItem[]): Promise<SyncPushResult> {
    const compacted = deduplicateOutbox(items);
    const syncedAtIso = new Date().toISOString();
    if (compacted.length === 0) {
      return { ok: true, pushedCount: 0, syncedAtIso };
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      apikey: this.anonKey,
    };
    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    const response = await this.fetchImpl(
      `${this.supabaseUrl}/rest/v1/rpc/apply_uptoday_sync_batch`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ mutations: compacted }),
      }
    );

    if (!response.ok) {
      return {
        ok: false,
        pushedCount: 0,
        syncedAtIso,
        error: `HTTP ${response.status}`,
      };
    }

    return {
      ok: true,
      pushedCount: compacted.length,
      syncedAtIso,
    };
  }
}

export function createCloudSyncService(options?: {
  supabaseUrl?: string;
  anonKey?: string;
  accessToken?: string | null;
}): ICloudSyncService {
  if (options?.supabaseUrl && options.anonKey) {
    return new SupabaseSyncService({
      supabaseUrl: options.supabaseUrl,
      anonKey: options.anonKey,
      accessToken: options.accessToken,
    });
  }
  return new MockCloudSyncService();
}

export const cloudSyncService: ICloudSyncService = createCloudSyncService({
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
});
