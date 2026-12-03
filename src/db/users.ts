import { eq } from 'drizzle-orm';
import { updateReturning, upsertUserByUid } from './compat.ts';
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

      return await upsertUserByUid(db, users, uid, email, normalizedDisplay);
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
      const result = await updateReturning(
        db,
        users,
        {
          linkedRole,
          linkedSchoolId,
          linkedEntityId,
        },
        eq(users.uid, uid)
      );

      return result[0] ?? null;
    });
  } catch (error) {
    console.error('Database query failed in updateUserPortalLink:', error);
    throw new Error('Unable to update portal session.', { cause: error });
  }
}
