import { eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { syncOutbox, userProfile } from '@/db/schema';
import { LOCAL_USER_ID } from '@/db/seedData';
import { hasProAccess } from '@/engine/entitlements';
import type { SyncEntityType } from '@/engine/sync';
import { cloudSyncService } from '@/services/sync';
import { useAppStore } from '@/store/useAppStore';
import { getUserProfileRow } from './habitsRepo';
import { generateId } from './id';

export async function enqueueSyncMutation(input: {
  entityType: SyncEntityType;
  entityId: string;
  operation: 'upsert' | 'delete';
  payload: unknown;
}): Promise<void> {
  await db.insert(syncOutbox).values({
    id: generateId(),
    entityType: input.entityType,
    entityId: input.entityId,
    operation: input.operation,
    payloadJson: JSON.stringify(input.payload),
    syncedAt: null,
    createdAt: new Date().toISOString(),
  });
}

export async function getCloudSyncStatus(): Promise<{
  pendingCount: number;
  lastSyncedAt: string | null;
}> {
  const [profile, pendingRows] = await Promise.all([
    getUserProfileRow(),
    db.select({ id: syncOutbox.id }).from(syncOutbox).where(isNull(syncOutbox.syncedAt)),
  ]);
  return {
    pendingCount: pendingRows.length,
    lastSyncedAt: profile.lastSyncedAt,
  };
}

export async function runCloudSyncNow(): Promise<{
  ok: boolean;
  pushedCount: number;
  reason?: 'pro_required' | 'network_error';
}> {
  const profile = await getUserProfileRow();
  if (!hasProAccess({ isPro: profile.isPro, proExpiresAt: profile.proExpiresAt })) {
    return { ok: false, pushedCount: 0, reason: 'pro_required' };
  }

  const pending = await db
    .select()
    .from(syncOutbox)
    .where(isNull(syncOutbox.syncedAt));

  const res = await cloudSyncService.pushOutbox(pending);
  if (!res.ok) {
    return { ok: false, pushedCount: 0, reason: 'network_error' };
  }

  if (pending.length > 0) {
    await db
      .update(syncOutbox)
      .set({ syncedAt: res.syncedAtIso })
      .where(
        inArray(
          syncOutbox.id,
          pending.map((row) => row.id)
        )
      );
  }

  await db
    .update(userProfile)
    .set({ lastSyncedAt: res.syncedAtIso, updatedAt: res.syncedAtIso })
    .where(eq(userProfile.id, LOCAL_USER_ID));

  useAppStore.getState().bumpDataRevision();
  return { ok: true, pushedCount: res.pushedCount };
}
