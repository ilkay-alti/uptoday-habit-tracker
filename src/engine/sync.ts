export type SyncEntityType = 'profile' | 'habit' | 'habit_log' | 'daily_task' | 'streak_shield';

export interface SyncOutboxItem {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  operation: 'upsert' | 'delete';
  payloadJson: string;
  createdAt: string;
}

export function deduplicateOutbox(items: readonly SyncOutboxItem[]): SyncOutboxItem[] {
  const ordered = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const latestByMutableKey = new Map<string, SyncOutboxItem>();
  const appendOnlyLogs: SyncOutboxItem[] = [];

  for (const item of ordered) {
    if (item.entityType === 'habit_log' || item.entityType === 'streak_shield') {
      appendOnlyLogs.push(item);
      continue;
    }
    latestByMutableKey.set(`${item.entityType}:${item.entityId}`, item);
  }

  return [...latestByMutableKey.values(), ...appendOnlyLogs].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
}

export function mergeRemoteLogs<T extends { id: string }>(
  localLogs: readonly T[],
  remoteLogs: readonly T[]
): T[] {
  const byId = new Map<string, T>();
  for (const log of localLogs) {
    byId.set(log.id, log);
  }
  for (const log of remoteLogs) {
    if (!byId.has(log.id)) {
      byId.set(log.id, log);
    }
  }
  return [...byId.values()];
}

export interface SyncableProfileState {
  totalXp: number;
  globalLevel: number;
  coins: number;
  isPro: boolean;
  locale: 'en' | 'tr';
  activeSoundPack: string;
  updatedAt: string;
}

export function mergeRemoteProfile(
  local: SyncableProfileState,
  remote: SyncableProfileState
): SyncableProfileState {
  const localIsNewer = Date.parse(local.updatedAt) >= Date.parse(remote.updatedAt);
  const newest = localIsNewer ? local : remote;

  return {
    totalXp: Math.max(local.totalXp, remote.totalXp),
    globalLevel: Math.max(local.globalLevel, remote.globalLevel),
    coins: Math.max(local.coins, remote.coins),
    isPro: local.isPro || remote.isPro,
    locale: newest.locale,
    activeSoundPack: newest.activeSoundPack,
    updatedAt: newest.updatedAt,
  };
}
