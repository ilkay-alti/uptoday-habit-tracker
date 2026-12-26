export const FREE_HABIT_LIMIT = 3;
export const EXTRA_SLOT_PASS_ITEM_ID = 'extra_habit_slot_7d';

export interface ProStatusInput {
  isPro: boolean;
  proExpiresAt: string | null;
}

export interface InventoryPassLike {
  itemId: string;
  itemType: 'palette' | 'frame' | 'sound' | 'pass' | 'consumable';
  expiresAt: string | null;
}

export function hasProAccess(
  status: ProStatusInput,
  nowIso: string = new Date().toISOString()
): boolean {
  if (!status.isPro) {
    return false;
  }
  if (status.proExpiresAt === null) {
    return true;
  }
  return Date.parse(status.proExpiresAt) > Date.parse(nowIso);
}

export function hasActiveExtraSlotPass(
  inventory: readonly InventoryPassLike[],
  nowIso: string = new Date().toISOString()
): boolean {
  const nowMs = Date.parse(nowIso);
  return inventory.some(
    (item) =>
      item.itemType === 'pass' &&
      item.itemId === EXTRA_SLOT_PASS_ITEM_ID &&
      item.expiresAt !== null &&
      Date.parse(item.expiresAt) > nowMs
  );
}

export function getMaxActiveHabits(input: {
  isPro: boolean;
  proExpiresAt: string | null;
  inventory: readonly InventoryPassLike[];
  nowIso?: string;
}): number {
  const nowIso = input.nowIso ?? new Date().toISOString();
  if (hasProAccess({ isPro: input.isPro, proExpiresAt: input.proExpiresAt }, nowIso)) {
    return Number.POSITIVE_INFINITY;
  }
  return hasActiveExtraSlotPass(input.inventory, nowIso)
    ? FREE_HABIT_LIMIT + 1
    : FREE_HABIT_LIMIT;
}

export function canCreateHabit(input: {
  activeHabitCount: number;
  maxHabits: number;
}): boolean {
  return input.activeHabitCount < input.maxHabits;
}

export function isItemUnlocked(input: {
  itemId: string;
  itemType: 'palette' | 'frame' | 'sound' | 'pass' | 'consumable';
  proIncluded: boolean;
  isPro: boolean;
  ownedKeys: ReadonlySet<string>;
}): boolean {
  if (input.isPro && input.proIncluded) {
    return true;
  }
  return input.ownedKeys.has(`${input.itemType}:${input.itemId}`);
}
