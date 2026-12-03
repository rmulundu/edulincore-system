import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { NextFunction, Request, Response } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { db, withDbRetry } from '../db/index.ts';
import {
  admins,
  debsOfficers,
  districtAdmins,
  headteachers,
  parents,
  peoOfficers,
  schoolIt,
  schools,
  students,
  teachers,
} from '../db/schema.ts';
import { getOrCreateUser, updateUserPortalLink } from '../db/users.ts';
import { getAdminAuth } from '../lib/firebase-admin.ts';
import { isPortalToken, verifyPortalToken } from '../lib/portalToken.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    displayName: string | null;
    linkedRole: string | null;
    linkedSchoolId: number | null;
    linkedEntityId: number | null;
  };
}

// Bounded in-memory token verification cache to avoid redundant Firebase verification overhead under 1,000+ concurrent submissions
const TOKEN_CACHE_MAX = 5000;
const tokenCache = new Map<string, { decoded: DecodedIdToken; expiresAtMs: number }>();

export async function verifyFirebaseTokenCached(token: string): Promise<DecodedIdToken> {
  const digest = crypto.createHash('sha256').update(token).digest('hex');
  const now = Date.now();
  const cached = tokenCache.get(digest);
  if (cached && cached.expiresAtMs > now) {
    return cached.decoded;
  }
  if (cached) {
    tokenCache.delete(digest);
  }

  const decoded = await getAdminAuth().verifyIdToken(token);
  const expMs = typeof decoded.exp === 'number' ? decoded.exp * 1000 - 5000 : now + 240000;
  const expiresAtMs = Math.min(now + 240000, expMs);
  if (expiresAtMs > now) {
    if (tokenCache.size >= TOKEN_CACHE_MAX) {
      const oldestKey = tokenCache.keys().next().value;
      if (oldestKey) tokenCache.delete(oldestKey);
    }
    tokenCache.set(digest, { decoded, expiresAtMs });
  }
  return decoded;
}

async function checkLinkedEntityStatus(
  linkedRole: string,
  linkedEntityId: number
): Promise<{ exists: boolean; mustReset: boolean }> {
  if (linkedRole === 'admin') {
    const [row] = await db
      .select({ id: admins.id, requiresReset: admins.requiresReset })
      .from(admins)
      .where(eq(admins.id, linkedEntityId))
      .limit(1);
    return { exists: Boolean(row), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === 'debs') {
    const [row] = await db
      .select({
        id: debsOfficers.id,
        isActive: debsOfficers.isActive,
        requiresReset: debsOfficers.requiresReset,
      })
      .from(debsOfficers)
      .where(eq(debsOfficers.id, linkedEntityId))
      .limit(1);
    return { exists: Boolean(row && row.isActive === 1), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === 'peo') {
    const [row] = await db
      .select({
        id: peoOfficers.id,
        isActive: peoOfficers.isActive,
        requiresReset: peoOfficers.requiresReset,
      })
      .from(peoOfficers)
      .where(eq(peoOfficers.id, linkedEntityId))
      .limit(1);
    return { exists: Boolean(row && row.isActive === 1), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === 'district_admin') {
    const [row] = await db
      .select({
        id: districtAdmins.id,
        isActive: districtAdmins.isActive,
        requiresReset: districtAdmins.requiresReset,
      })
      .from(districtAdmins)
      .where(eq(districtAdmins.id, linkedEntityId))
      .limit(1);
    return { exists: Boolean(row && row.isActive === 1), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === 'headteacher') {
    const [row] = await db
      .select({
        id: headteachers.id,
        requiresReset: headteachers.requiresReset,
        mustChangePassword: headteachers.mustChangePassword,
      })
      .from(headteachers)
      .where(eq(headteachers.id, linkedEntityId))
      .limit(1);
    return {
      exists: Boolean(row),
      mustReset: Boolean(row && (row.requiresReset === 1 || row.mustChangePassword === 1)),
    };
  }
  if (linkedRole === 'school_it') {
    const [row] = await db
      .select({
        id: schoolIt.id,
        isActive: schoolIt.isActive,
        requiresReset: schoolIt.requiresReset,
        forcePasswordChange: schoolIt.forcePasswordChange,
      })
      .from(schoolIt)
      .where(eq(schoolIt.id, linkedEntityId))
      .limit(1);
    return {
      exists: Boolean(row && row.isActive === 1),
      mustReset: Boolean(row && (row.requiresReset === 1 || row.forcePasswordChange === 1)),
    };
  }
  if (linkedRole === 'teacher') {
    const [row] = await db
      .select({ id: teachers.id, requiresReset: teachers.requiresReset })
      .from(teachers)
      .where(eq(teachers.id, linkedEntityId))
      .limit(1);
    return { exists: Boolean(row), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === 'parent') {
    const [row] = await db
      .select({ id: parents.id, requiresReset: parents.requiresReset })
      .from(parents)
      .where(eq(parents.id, linkedEntityId))
      .limit(1);
    return { exists: Boolean(row), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === 'student') {
    const [row] = await db
      .select({ id: students.id, status: students.status })
      .from(students)
      .where(eq(students.id, linkedEntityId))
      .limit(1);
    return { exists: Boolean(row && row.status !== 'removed'), mustReset: false };
  }
  return { exists: false, mustReset: false };
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.split('Bearer ')[1];
  try {
    if (isPortalToken(token)) {
      const payload = await verifyPortalToken(token);
      req.dbUser = await getOrCreateUser(payload.uid, payload.email, payload.displayName);
    } else {
      const decodedToken = await verifyFirebaseTokenCached(token);
      req.user = decodedToken;
      req.dbUser = await getOrCreateUser(
        decodedToken.uid,
        decodedToken.email || `${decodedToken.uid}@edulincore.local`,
        decodedToken.name || null
      );
    }
  } catch {
    // Ignore invalid/expired optional token on credential login endpoints
  }
  return next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  let uid: string;
  let email: string;
  let displayName: string | null = null;
  let portalPayload: Awaited<ReturnType<typeof verifyPortalToken>> | null = null;

  try {
    if (isPortalToken(token)) {
      portalPayload = await verifyPortalToken(token);
      uid = portalPayload.uid;
      email = portalPayload.email;
      displayName = portalPayload.displayName;
    } else {
      const decodedToken = await verifyFirebaseTokenCached(token);
      req.user = decodedToken;
      uid = decodedToken.uid;
      email = decodedToken.email || `${decodedToken.uid}@edulincore.local`;
      displayName = decodedToken.name || null;
    }
  } catch (error) {
    console.error('Error verifying authentication token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }

  try {
    const dbUser = await getOrCreateUser(uid, email, displayName);
    if (
      portalPayload &&
      (dbUser.linkedRole !== portalPayload.role ||
        dbUser.linkedEntityId !== portalPayload.entityId ||
        dbUser.linkedSchoolId !== portalPayload.schoolId)
    ) {
      return res.status(401).json({ error: 'Unauthorized: Session expired or signed out.' });
    }
    req.dbUser = dbUser;

    // Enforce all system-wide commands (school suspension/removal, account deletion, forced resets)
    if (!req.originalUrl.startsWith('/api/auth/') && dbUser.linkedRole && dbUser.linkedEntityId) {
      const checkSchool =
        dbUser.linkedRole !== 'admin' &&
        dbUser.linkedRole !== 'debs' &&
        dbUser.linkedRole !== 'peo' &&
        dbUser.linkedRole !== 'district_admin' &&
        dbUser.linkedSchoolId;

      const [schoolRows, entityStatus] = await withDbRetry(() =>
        Promise.all([
          checkSchool
            ? db
                .select({
                  id: schools.id,
                  isDeleted: schools.isDeleted,
                  isSuspended: schools.isSuspended,
                  suspensionReason: schools.suspensionReason,
                })
                .from(schools)
                .where(eq(schools.id, dbUser.linkedSchoolId!))
                .limit(1)
            : Promise.resolve(null),
          checkLinkedEntityStatus(dbUser.linkedRole!, dbUser.linkedEntityId!),
        ])
      );

      if (schoolRows !== null) {
        const school = schoolRows[0];
        if (!school || school.isDeleted === 1) {
          await updateUserPortalLink(dbUser.uid, null, null, null);
          return res.status(403).json({
            error: 'This institution has been removed from EduLinCore. Access revoked.',
            code: 'SCHOOL_REMOVED',
          });
        }

        if (school.isSuspended === 1) {
          const reason = school.suspensionReason?.trim() || 'Administrative suspension';
          return res.status(403).json({
            error: `Your account has been suspended due to ${reason}, therefore you cannot continue. Please contact the support team.`,
            code: 'SCHOOL_SUSPENDED',
            suspensionReason: reason,
          });
        }
      }

      if (!entityStatus.exists) {
        await updateUserPortalLink(dbUser.uid, null, null, null);
        return res.status(403).json({
          error: 'Your account was removed or deactivated by an administrator.',
          code: 'ACCOUNT_REVOKED',
        });
      }

      if (entityStatus.mustReset) {
        return res.status(403).json({
          error: 'An administrator requires you to set a new password before continuing.',
          code: 'PASSWORD_RESET_REQUIRED',
        });
      }
    }

    next();
  } catch (error) {
    console.error('Auth context error (transient/DB):', error);
    return res.status(503).json({
      error: 'Service temporarily busy. Please try again in a moment.',
      code: 'SERVICE_BUSY',
    });
  }
};
