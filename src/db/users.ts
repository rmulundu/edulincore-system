import { eq } from 'drizzle-orm';
import { db, withDbRetry } from './index.ts';
import { SYSTEM_SESSION_KEY_UID } from '../lib/portalToken.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null
) {
  if (!uid || uid === SYSTEM_SESSION_KEY_UID) {
    throw new Error('Invalid user identifier.');
  }
  try {
    return await withDbRetry(async () => {
      // Read-first avoids unnecessary row write locks on every concurrent request
      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.uid, uid))
        .limit(1);

      const normalizedDisplay = displayName ?? null;
      if (existing) {
        const emailChanged = existing.email !== email;
        const nameChanged = Boolean(normalizedDisplay && existing.displayName !== normalizedDisplay);
        if (!emailChanged && !nameChanged) {
          return existing;
        }
      }

      const result = await db
        .insert(users)
        .values({
          uid,
          email,
          displayName: normalizedDisplay,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email,
            ...(normalizedDisplay ? { displayName: normalizedDisplay } : {}),
          },
        })
        .returning();

      return result[0];
    });
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Unable to synchronize user account.', { cause: error });
  }
}

export async function updateUserPortalLink(
  uid: string,
  linkedRole: string | null,
  linkedSchoolId: number | null,
  linkedEntityId: number | null
) {
  try {
    return await withDbRetry(async () => {
      const result = await db
        .update(users)
        .set({
          linkedRole,
          linkedSchoolId,
          linkedEntityId,
        })
        .where(eq(users.uid, uid))
        .returning();

      return result[0] ?? null;
    });
  } catch (error) {
    console.error('Database query failed in updateUserPortalLink:', error);
    throw new Error('Unable to update portal session.', { cause: error });
  }
}
