import { eq } from 'drizzle-orm';
import { db } from './client';
import { inventoryItems, userProfile, type UserProfile } from './schema';
import { buildInitialSeedData, LOCAL_USER_ID } from './seedData';

export async function ensureDatabaseSeeded(locale: 'en' | 'tr' = 'en'): Promise<UserProfile> {
  const nowIso = new Date().toISOString();
  const { profile, inventory } = buildInitialSeedData(nowIso, locale);

  await db.insert(userProfile).values(profile).onConflictDoNothing();

  for (const item of inventory) {
    await db.insert(inventoryItems).values(item).onConflictDoNothing();
  }

  const rows = await db
    .select()
    .from(userProfile)
    .where(eq(userProfile.id, LOCAL_USER_ID))
    .limit(1);

  const loaded = rows[0];
  if (!loaded) {
    throw new Error('Failed to hydrate local user profile after seeding.');
  }
  return loaded;
}
