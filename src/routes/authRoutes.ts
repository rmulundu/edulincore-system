import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { and, desc, eq, gt, or, sql } from 'drizzle-orm';
import { Request, Response, Router } from 'express';
import { ciLike } from '../db/compat.ts';
import { db } from '../db/index.ts';
import {
  adminAuditLogs,
  admins,
  debsOfficers,
  districtAdmins,
  headteachers,
  parents,
  peoOfficers,
  schoolIt,
  schools,
  socialLinks,
  students,
  teachers,
  trustedDevices,
} from '../db/schema.ts';
import { ensureSeeded } from '../db/seed.ts';
import { getOrCreateUser, updateUserPortalLink } from '../db/users.ts';
import { signPortalToken } from '../lib/portalToken.ts';
import {
  AuthRequest,
  optionalAuth,
  requireAuth,
  verifyFirebaseTokenCached,
} from '../middleware/auth.ts';
import { sendServerError, toUpperName } from './helpers.ts';

export const authRouter = Router();

const DEVICE_COOKIE_NAME = 'edl_device_id';
const DEVICE_TTL_MS = 90 * 24 * 60 * 60 * 1000;

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function getDeviceTokenHashFromReq(req: Request): { raw: string; hash: string } | null {
  const cookies = parseCookies(req);
  const raw = cookies[DEVICE_COOKIE_NAME];
  if (!raw || !/^[a-f0-9]{64}$/i.test(raw)) return null;
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

function setDeviceCookie(req: Request, res: Response, rawToken: string): void {
  const forwardedProto = String(req.headers['x-forwarded-proto'] ?? '').toLowerCase();
  const isHttps = req.secure || forwardedProto === 'https' || process.env.VERCEL === '1';
  if (isHttps) {
    res.cookie(DEVICE_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      path: '/',
      maxAge: DEVICE_TTL_MS,
    });
  } else {
    res.cookie(DEVICE_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: DEVICE_TTL_MS,
    });
  }
}

function verifyCookieCsrf(req: Request, res: Response): boolean {
  const xrw = String(req.headers['x-requested-with'] ?? '').trim().toLowerCase();
  if (xrw !== 'edulincore') {
    res.status(403).json({ error: 'Forbidden: Invalid request header.' });
    return false;
  }
  const origin = req.headers.origin;
  const host = req.get('host');
  if (origin && host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host !== host) {
        res.status(403).json({ error: 'Forbidden: Cross-origin device request blocked.' });
        return false;
      }
    } catch {
      res.status(403).json({ error: 'Forbidden: Malformed origin header.' });
      return false;
    }
  }
  return true;
}

interface ResolvedPortalAccount {
  portalSession: {
    role: string;
    schoolId: number | null;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string | null;
    district: string | null;
    province: string | null;
    entityId: number;
    isDemo: boolean;
    isSuspended: boolean;
    suspensionReason: string | null;
    profile: Record<string, unknown>;
  };
  email: string;
  displayName: string;
  identityLabel: string;
  requiresReset: boolean;
}

async function resolvePortalEntity(
  role: string,
  entityId: number,
  schoolIdHint?: number | null
): Promise<ResolvedPortalAccount | null> {
  let school: typeof schools.$inferSelect | null = null;
  let resolvedSchoolId: number | null = schoolIdHint ?? null;
  let profile: Record<string, unknown> | null = null;
  let email = '';
  let displayName = '';
  let identityLabel = '';
  let requiresReset = false;
  let isDemo = false;

  if (role === 'admin') {
    const [row] = await db.select().from(admins).where(eq(admins.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = row.email;
    requiresReset = row.requiresReset === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      roleLabel: row.roleLabel,
      requiresReset: row.requiresReset,
      setupCompleted: row.setupCompleted,
      isDefaultSeeded: row.isDefaultSeeded,
      hasSecretCode: Boolean(row.secretCodeHash),
    };
  } else if (role === 'peo') {
    const [row] = await db.select().from(peoOfficers).where(eq(peoOfficers.id, entityId)).limit(1);
    if (!row || row.isActive !== 1 || row.province.trim().toLowerCase() === 'all provinces') return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = `${row.province} PEO`;
    requiresReset = row.requiresReset === 1;
    isDemo = row.isDemo === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      officeTitle: row.officeTitle,
      province: row.province,
      requiresReset: row.requiresReset,
    };
  } else if (role === 'debs') {
    const [row] = await db.select().from(debsOfficers).where(eq(debsOfficers.id, entityId)).limit(1);
    if (!row || row.isActive !== 1 || row.district.trim().toLowerCase() === 'all districts') return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = `${row.district} DEBS`;
    requiresReset = row.requiresReset === 1;
    isDemo = row.isDemo === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      officeTitle: row.officeTitle,
      district: row.district,
      province: row.province,
      requiresReset: row.requiresReset,
    };
  } else if (role === 'district_admin') {
    const [row] = await db
      .select()
      .from(districtAdmins)
      .where(eq(districtAdmins.id, entityId))
      .limit(1);
    if (!row || row.isActive !== 1 || row.district.trim().toLowerCase() === 'all districts') return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = `${row.district} District Admin`;
    requiresReset = row.requiresReset === 1;
    isDemo = row.isDemo === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      officeTitle: row.officeTitle,
      district: row.district,
      province: row.province,
      requiresReset: row.requiresReset,
    };
  } else if (role === 'headteacher') {
    const [row] = await db.select().from(headteachers).where(eq(headteachers.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = row.email || `headteacher.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = Boolean(row.requiresReset || row.mustChangePassword);
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      requiresReset: requiresReset ? 1 : 0,
    };
  } else if (role === 'school_it') {
    const [row] = await db.select().from(schoolIt).where(eq(schoolIt.id, entityId)).limit(1);
    if (!row || row.isActive !== 1) return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = row.email || `school_it.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = Boolean(row.requiresReset || row.forcePasswordChange);
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      gender: row.gender,
      roleType: row.roleType || 'primary',
      roleLabel: row.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT',
      requiresReset: requiresReset ? 1 : 0,
    };
  } else if (role === 'teacher') {
    const [row] = await db.select().from(teachers).where(eq(teachers.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = row.email || `teacher.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = row.requiresReset === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      level: row.level,
      requiresReset: row.requiresReset,
    };
  } else if (role === 'parent') {
    const [row] = await db.select().from(parents).where(eq(parents.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = row.schoolId;
    displayName = row.fullName;
    email = row.email || `parent.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = row.requiresReset === 1;
    profile = {
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      relationship: row.relationship,
      requiresReset: row.requiresReset,
    };
  } else if (role === 'student') {
    const [row] = await db.select().from(students).where(eq(students.id, entityId)).limit(1);
    if (!row || row.status === 'removed') return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = `student.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.studentIdNumber;
    requiresReset = false;
    profile = {
      id: row.id,
      fullName: displayName,
      studentIdNumber: row.studentIdNumber,
      gender: row.gender,
      requiresReset: 0,
    };
  } else {
    return null;
  }

  if (!profile) return null;

  if (resolvedSchoolId) {
    const [foundSchool] = await db
      .select()
      .from(schools)
      .where(eq(schools.id, resolvedSchoolId))
      .limit(1);
    school = foundSchool ?? null;
    if (!school || school.isDeleted === 1) return null;
    isDemo = school.isDemo === 1;
  }

  const isSuspended = school?.isSuspended === 1;
  const suspensionReason = isSuspended
    ? school?.suspensionReason?.trim() || 'Administrative suspension'
    : null;

  if (isSuspended) {
    requiresReset = false;
    profile.requiresReset = 0;
  }

  const schoolName =
    role === 'peo'
      ? `${String(profile.province ?? 'Provincial')} Provincial Education Office`
      : role === 'district_admin'
      ? `${String(profile.district ?? 'District')} District System Admin`
      : role === 'debs'
      ? `${String(profile.district ?? 'District')} Education Office`
      : school?.schoolName ?? 'EduLinCore Platform';

  return {
    portalSession: {
      role,
      schoolId: resolvedSchoolId,
      schoolName,
      schoolCode: school?.schoolCode ?? null,
      schoolLevel: school?.schoolLevel ?? null,
      district: (profile.district as string | null | undefined) ?? school?.district ?? null,
      province: (profile.province as string | null | undefined) ?? school?.province ?? null,
      entityId,
      isDemo,
      isSuspended,
      suspensionReason,
      profile,
    },
    email,
    displayName,
    identityLabel,
    requiresReset,
  };
}

async function upsertRememberedDevice(
  req: Request,
  res: Response,
  session: ResolvedPortalAccount['portalSession'],
  identityLabel: string,
  createIfMissing = true
): Promise<void> {
  const existing = getDeviceTokenHashFromReq(req);
  if (!existing && !createIfMissing) return;

  const rawToken = existing?.raw ?? crypto.randomBytes(32).toString('hex');
  const tokenHash = existing?.hash ?? crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + DEVICE_TTL_MS);

  const [existingRow] = await db
    .select({ id: trustedDevices.id })
    .from(trustedDevices)
    .where(
      and(
        eq(trustedDevices.deviceTokenHash, tokenHash),
        eq(trustedDevices.role, session.role),
        eq(trustedDevices.entityId, session.entityId)
      )
    )
    .limit(1);

  if (!existingRow && !createIfMissing) return;

  setDeviceCookie(req, res, rawToken);

  const storedDisplayName =
    session.role === 'parent'
      ? String(session.profile.fullName ?? identityLabel)
      : toUpperName(session.profile.fullName ?? identityLabel);

  if (existingRow) {
    await db
      .update(trustedDevices)
      .set({
        schoolId: session.schoolId,
        displayName: storedDisplayName,
        identityLabel,
        schoolName: session.schoolName,
        schoolCode: session.schoolCode ?? null,
        staySignedIn: 1,
        lastUsedAt: new Date(),
        expiresAt,
      })
      .where(eq(trustedDevices.id, existingRow.id));
  } else {
    await db.insert(trustedDevices).values({
      deviceTokenHash: tokenHash,
      role: session.role,
      schoolId: session.schoolId,
      entityId: session.entityId,
      displayName: storedDisplayName,
      identityLabel,
      schoolName: session.schoolName,
      schoolCode: session.schoolCode ?? null,
      staySignedIn: 1,
      lastUsedAt: new Date(),
      expiresAt,
    });
  }
}

async function issueSessionLinkAndToken(
  req: AuthRequest,
  role: string,
  schoolId: number | null,
  entityId: number,
  email: string,
  displayName: string
): Promise<string> {
  const uid = req.dbUser?.uid ?? `portal:${role}:${entityId}`;
  if (!req.dbUser) {
    await getOrCreateUser(uid, email, displayName);
  }
  await updateUserPortalLink(uid, role, schoolId, entityId);
  return signPortalToken({
    uid,
    role,
    schoolId,
    entityId,
    email,
    displayName,
  });
}

authRouter.get('/session', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const dbUser = req.dbUser!;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.json({ portalSession: null, firebaseUser: dbUser });
    }

    let profile: Record<string, unknown> | null = null;
    let school: typeof schools.$inferSelect | null = null;

    if (dbUser.linkedSchoolId) {
      const [foundSchool] = await db
        .select()
        .from(schools)
        .where(eq(schools.id, dbUser.linkedSchoolId))
        .limit(1);
      school = foundSchool ?? null;

      if (!school || school.isDeleted === 1) {
        await updateUserPortalLink(dbUser.uid, null, null, null);
        return res.json({ portalSession: null, firebaseUser: dbUser });
      }
    }

    if (dbUser.linkedRole === 'admin') {
      const [row] = await db
        .select()
        .from(admins)
        .where(eq(admins.id, dbUser.linkedEntityId))
        .limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          roleLabel: row.roleLabel,
          requiresReset: row.requiresReset,
          setupCompleted: row.setupCompleted,
          isDefaultSeeded: row.isDefaultSeeded,
          hasSecretCode: Boolean(row.secretCodeHash),
        };
      }
    } else if (dbUser.linkedRole === 'peo') {
      const [row] = await db
        .select()
        .from(peoOfficers)
        .where(eq(peoOfficers.id, dbUser.linkedEntityId))
        .limit(1);
      if (row && row.isActive === 1 && row.province.trim().toLowerCase() !== 'all provinces') {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          officeTitle: row.officeTitle,
          province: row.province,
          requiresReset: row.requiresReset,
          isDemo: row.isDemo === 1,
        };
      }
    } else if (dbUser.linkedRole === 'debs') {
      const [row] = await db
        .select()
        .from(debsOfficers)
        .where(eq(debsOfficers.id, dbUser.linkedEntityId))
        .limit(1);
      if (row && row.isActive === 1 && row.district.trim().toLowerCase() !== 'all districts') {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          officeTitle: row.officeTitle,
          district: row.district,
          province: row.province,
          requiresReset: row.requiresReset,
          isDemo: row.isDemo === 1,
        };
      }
    } else if (dbUser.linkedRole === 'district_admin') {
      const [row] = await db
        .select()
        .from(districtAdmins)
        .where(eq(districtAdmins.id, dbUser.linkedEntityId))
        .limit(1);
      if (row && row.isActive === 1 && row.district.trim().toLowerCase() !== 'all districts') {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          officeTitle: row.officeTitle,
          district: row.district,
          province: row.province,
          requiresReset: row.requiresReset,
          isDemo: row.isDemo === 1,
        };
      }
    } else if (dbUser.linkedRole === 'headteacher') {
      const [row] = await db
        .select()
        .from(headteachers)
        .where(eq(headteachers.id, dbUser.linkedEntityId))
        .limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          requiresReset: row.requiresReset || row.mustChangePassword,
        };
      }
    } else if (dbUser.linkedRole === 'school_it') {
      const [row] = await db
        .select()
        .from(schoolIt)
        .where(eq(schoolIt.id, dbUser.linkedEntityId))
        .limit(1);
      if (row && row.isActive === 1) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          gender: row.gender,
          roleType: row.roleType || 'primary',
          roleLabel: row.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT',
          requiresReset: row.requiresReset || row.forcePasswordChange,
        };
      }
    } else if (dbUser.linkedRole === 'teacher') {
      const [row] = await db
        .select()
        .from(teachers)
        .where(eq(teachers.id, dbUser.linkedEntityId))
        .limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          level: row.level,
          requiresReset: row.requiresReset,
        };
      }
    } else if (dbUser.linkedRole === 'parent') {
      const [row] = await db
        .select()
        .from(parents)
        .where(eq(parents.id, dbUser.linkedEntityId))
        .limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: row.fullName,
          email: row.email,
          phoneNumber: row.phoneNumber,
          relationship: row.relationship,
          requiresReset: row.requiresReset,
        };
      }
    } else if (dbUser.linkedRole === 'student') {
      const [row] = await db
        .select()
        .from(students)
        .where(eq(students.id, dbUser.linkedEntityId))
        .limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          studentIdNumber: row.studentIdNumber,
          gender: row.gender,
          requiresReset: 0,
        };
      }
    }

    if (!profile) {
      await updateUserPortalLink(dbUser.uid, null, null, null);
      return res.json({ portalSession: null, firebaseUser: dbUser });
    }

    const isSuspended = school?.isSuspended === 1;
    const suspensionReason = isSuspended
      ? school?.suspensionReason?.trim() || 'Administrative suspension'
      : null;
    const isDemo =
      dbUser.linkedRole === 'debs' ||
      dbUser.linkedRole === 'peo' ||
      dbUser.linkedRole === 'district_admin'
        ? Boolean(profile.isDemo)
        : school?.isDemo === 1;

    return res.json({
      firebaseUser: dbUser,
      portalSession: {
        role: dbUser.linkedRole,
        schoolId: dbUser.linkedSchoolId,
        schoolName:
          dbUser.linkedRole === 'peo'
            ? `${String(profile.province ?? 'Provincial')} Provincial Education Office`
            : dbUser.linkedRole === 'district_admin'
            ? `${String(profile.district ?? 'District')} District System Admin`
            : dbUser.linkedRole === 'debs'
            ? `${String(profile.district ?? 'District')} Education Office`
            : school?.schoolName ?? 'EduLinCore Platform',
        schoolLevel: school?.schoolLevel ?? null,
        schoolCode: school?.schoolCode ?? null,
        district: (profile.district as string | null | undefined) ?? school?.district ?? null,
        province: (profile.province as string | null | undefined) ?? school?.province ?? null,
        entityId: dbUser.linkedEntityId,
        isDemo,
        isSuspended,
        suspensionReason,
        profile,
      },
    });
  } catch (err) {
    sendServerError(res, 'Session hydration failed:', err);
  }
});

authRouter.post('/school-login', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const role = String(req.body?.role ?? '').trim();
    const schoolIdRaw = Number(req.body?.schoolId || 0);
    const schoolCode = String(req.body?.schoolCode ?? '').trim();
    const schoolName = String(req.body?.schoolName ?? '').trim();
    const identity = String(req.body?.identity ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!role || (!schoolIdRaw && !schoolCode && !schoolName) || !identity) {
      return res
        .status(400)
        .json({ error: 'Role, school selection (or Center Code), and identity are required.' });
    }

    let school: typeof schools.$inferSelect | undefined;
    if (schoolIdRaw > 0) {
      const [found] = await db
        .select()
        .from(schools)
        .where(and(eq(schools.id, schoolIdRaw), eq(schools.isDeleted, 0)))
        .limit(1);
      school = found;
    } else if (schoolCode) {
      const [found] = await db
        .select()
        .from(schools)
        .where(
          and(
            eq(schools.isDeleted, 0),
            sql`LOWER(${schools.schoolCode}) = LOWER(${schoolCode})`
          )
        )
        .limit(1);
      school = found;
    } else {
      const matches = await db
        .select()
        .from(schools)
        .where(and(ciLike(schools.schoolName, schoolName), eq(schools.isDeleted, 0)));
      if (matches.length > 1) {
        return res.status(409).json({
          error: `Multiple schools are named "${schoolName}". Please choose your school with its Center Code and District from the list.`,
        });
      }
      school = matches[0];
    }

    if (!school) {
      return res.status(404).json({ error: 'School or Center Code not found in the system.' });
    }

    let entityId: number | null = null;
    let fullName = '';
    let requiresReset = 0;
    let extraProfile: Record<string, unknown> = {};

    if (role === 'headteacher') {
      const [user] = await db
        .select()
        .from(headteachers)
        .where(
          and(
            eq(headteachers.schoolId, school.id),
            or(ciLike(headteachers.email, identity), eq(headteachers.phoneNumber, identity))
          )
        )
        .limit(1);
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Invalid headteacher credentials.' });
      }
      entityId = user.id;
      fullName = toUpperName(user.fullName);
      requiresReset = user.requiresReset || user.mustChangePassword ? 1 : 0;
    } else if (role === 'school_it') {
      const candidates = await db
        .select()
        .from(schoolIt)
        .where(
          and(
            eq(schoolIt.schoolId, school.id),
            or(
              ciLike(schoolIt.email, identity),
              eq(schoolIt.phoneNumber, identity),
              ciLike(schoolIt.fullName, identity)
            )
          )
        );
      let matched: (typeof candidates)[number] | null = null;
      for (const candidate of candidates) {
        if (await bcrypt.compare(password, candidate.passwordHash)) {
          matched = candidate;
          break;
        }
      }
      if (!matched) {
        return res.status(401).json({ error: 'Invalid School IT credentials.' });
      }
      if (matched.isActive !== 1) {
        return res.status(403).json({
          error: 'This School IT account has been deactivated. Contact your School IT Officer or Headteacher.',
        });
      }
      entityId = matched.id;
      fullName = toUpperName(matched.fullName);
      requiresReset = matched.requiresReset || matched.forcePasswordChange ? 1 : 0;
      extraProfile = {
        roleType: matched.roleType || 'primary',
        roleLabel: matched.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT',
      };
    } else if (role === 'teacher') {
      const [user] = await db
        .select()
        .from(teachers)
        .where(
          and(
            eq(teachers.schoolId, school.id),
            or(ciLike(teachers.email, identity), eq(teachers.phoneNumber, identity))
          )
        )
        .limit(1);
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Invalid teacher credentials.' });
      }
      entityId = user.id;
      fullName = toUpperName(user.fullName);
      requiresReset = user.requiresReset ? 1 : 0;
    } else if (role === 'parent') {
      const [user] = await db
        .select()
        .from(parents)
        .where(
          and(
            eq(parents.schoolId, school.id),
            or(ciLike(parents.email, identity), eq(parents.phoneNumber, identity))
          )
        )
        .limit(1);
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Invalid parent/guardian credentials.' });
      }
      entityId = user.id;
      fullName = user.fullName;
      requiresReset = user.requiresReset ? 1 : 0;
    } else if (role === 'student') {
      const [student] = await db
        .select()
        .from(students)
        .where(
          and(
            eq(students.schoolId, school.id),
            or(
              ciLike(students.studentIdNumber, identity),
              ciLike(students.fullName, identity)
            )
          )
        )
        .limit(1);
      if (!student) {
        return res.status(401).json({ error: 'Student record not found in this school.' });
      }
      entityId = student.id;
      fullName = toUpperName(student.fullName);
      requiresReset = 0;
    } else {
      return res.status(400).json({ error: 'Invalid user role selected.' });
    }

    const authToken = await issueSessionLinkAndToken(
      req,
      role,
      school.id,
      entityId,
      `${role}.${entityId}@school-${school.id}.edulincore.local`,
      fullName
    );

    const isSuspended = school.isSuspended === 1;
    const suspensionReason = isSuspended
      ? school.suspensionReason?.trim() || 'Administrative suspension'
      : null;

    const portalSessionObj: ResolvedPortalAccount['portalSession'] = {
      role,
      schoolId: school.id,
      schoolName: school.schoolName,
      schoolCode: school.schoolCode ?? null,
      schoolLevel: school.schoolLevel,
      district: school.district ?? null,
      province: school.province ?? null,
      entityId,
      isDemo: school.isDemo === 1,
      isSuspended,
      suspensionReason,
      profile: {
        id: entityId,
        fullName,
        requiresReset: isSuspended ? 0 : requiresReset,
        ...extraProfile,
      },
    };

    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, identity, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, identity, false);
    }

    return res.json({
      success: true,
      authToken,
      requiresReset: !isSuspended && requiresReset === 1,
      portalSession: portalSessionObj,
    });
  } catch (err) {
    sendServerError(res, 'School login failed:', err);
  }
});

authRouter.post('/admin-login', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const email = String(req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const [adminRow] = await db
      .select()
      .from(admins)
      .where(ciLike(admins.email, email))
      .limit(1);

    if (!adminRow || !(await bcrypt.compare(password, adminRow.passwordHash))) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const adminFullName = toUpperName(adminRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      'admin',
      null,
      adminRow.id,
      adminRow.email,
      adminFullName
    );

    const portalSessionObj: ResolvedPortalAccount['portalSession'] = {
      role: 'admin',
      schoolId: null,
      schoolName: 'EduLinCore Platform',
      schoolCode: null,
      schoolLevel: null,
      district: null,
      province: null,
      entityId: adminRow.id,
      isDemo: false,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: adminRow.id,
        fullName: adminFullName,
        email: adminRow.email,
        phoneNumber: adminRow.phoneNumber,
        roleLabel: adminRow.roleLabel,
        requiresReset: adminRow.requiresReset,
        setupCompleted: adminRow.setupCompleted,
        isDefaultSeeded: adminRow.isDefaultSeeded,
        hasSecretCode: Boolean(adminRow.secretCodeHash),
      },
    };

    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, adminRow.email, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, adminRow.email, false);
    }

    return res.json({
      success: true,
      authToken,
      requiresReset: adminRow.requiresReset === 1,
      portalSession: portalSessionObj,
    });
  } catch (err) {
    sendServerError(res, 'Admin login failed:', err);
  }
});

authRouter.post('/debs-login', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const identity = String(req.body?.identity ?? req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!identity || !password) {
      return res.status(400).json({ error: 'Email or phone number and password are required.' });
    }

    const [debsRow] = await db
      .select()
      .from(debsOfficers)
      .where(or(ciLike(debsOfficers.email, identity), eq(debsOfficers.phoneNumber, identity)))
      .limit(1);

    if (!debsRow || !(await bcrypt.compare(password, debsRow.passwordHash))) {
      return res.status(401).json({ error: 'Invalid District Education Board credentials.' });
    }

    if (debsRow.isActive !== 1) {
      return res.status(403).json({
        error: 'This DEBS officer account has been deactivated. Contact your District System Admin or Super Admin.',
      });
    }

    if (debsRow.district.trim().toLowerCase() === 'all districts') {
      return res.status(403).json({
        error: 'Multi-district logins are disabled. Please sign in with a district-specific DEBS account.',
      });
    }

    const debsFullName = toUpperName(debsRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      'debs',
      null,
      debsRow.id,
      debsRow.email,
      debsFullName
    );

    const portalSessionObj: ResolvedPortalAccount['portalSession'] = {
      role: 'debs',
      schoolId: null,
      schoolName: `${debsRow.district} Education Office`,
      schoolCode: null,
      schoolLevel: null,
      district: debsRow.district,
      province: debsRow.province,
      entityId: debsRow.id,
      isDemo: debsRow.isDemo === 1,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: debsRow.id,
        fullName: debsFullName,
        email: debsRow.email,
        phoneNumber: debsRow.phoneNumber,
        officeTitle: debsRow.officeTitle,
        district: debsRow.district,
        province: debsRow.province,
        requiresReset: debsRow.requiresReset,
      },
    };

    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${debsRow.district} DEBS`, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${debsRow.district} DEBS`, false);
    }

    return res.json({
      success: true,
      authToken,
      requiresReset: debsRow.requiresReset === 1,
      portalSession: portalSessionObj,
    });
  } catch (err) {
    sendServerError(res, 'DEBS login failed:', err);
  }
});

authRouter.post('/peo-login', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const identity = String(req.body?.identity ?? req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!identity || !password) {
      return res.status(400).json({ error: 'Email or phone number and password are required.' });
    }

    const [peoRow] = await db
      .select()
      .from(peoOfficers)
      .where(or(ciLike(peoOfficers.email, identity), eq(peoOfficers.phoneNumber, identity)))
      .limit(1);

    if (!peoRow || !(await bcrypt.compare(password, peoRow.passwordHash))) {
      return res.status(401).json({ error: 'Invalid Provincial Education Office credentials.' });
    }

    if (peoRow.isActive !== 1) {
      return res.status(403).json({
        error: 'This PEO officer account has been deactivated. Contact the Super Admin.',
      });
    }

    if (peoRow.province.trim().toLowerCase() === 'all provinces') {
      return res.status(403).json({
        error: 'Each PEO officer must be scoped to a specific province.',
      });
    }

    const peoFullName = toUpperName(peoRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      'peo',
      null,
      peoRow.id,
      peoRow.email,
      peoFullName
    );

    const portalSessionObj: ResolvedPortalAccount['portalSession'] = {
      role: 'peo',
      schoolId: null,
      schoolName: `${peoRow.province} Provincial Education Office`,
      schoolCode: null,
      schoolLevel: null,
      district: null,
      province: peoRow.province,
      entityId: peoRow.id,
      isDemo: peoRow.isDemo === 1,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: peoRow.id,
        fullName: peoFullName,
        email: peoRow.email,
        phoneNumber: peoRow.phoneNumber,
        officeTitle: peoRow.officeTitle,
        province: peoRow.province,
        requiresReset: peoRow.requiresReset,
      },
    };

    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${peoRow.province} PEO`, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${peoRow.province} PEO`, false);
    }

    return res.json({
      success: true,
      authToken,
      requiresReset: peoRow.requiresReset === 1,
      portalSession: portalSessionObj,
    });
  } catch (err) {
    sendServerError(res, 'PEO login failed:', err);
  }
});

authRouter.post('/district-admin-login', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const identity = String(req.body?.identity ?? req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!identity || !password) {
      return res.status(400).json({ error: 'Email or phone number and password are required.' });
    }

    const [daRow] = await db
      .select()
      .from(districtAdmins)
      .where(or(ciLike(districtAdmins.email, identity), eq(districtAdmins.phoneNumber, identity)))
      .limit(1);

    if (!daRow || !(await bcrypt.compare(password, daRow.passwordHash))) {
      return res.status(401).json({ error: 'Invalid District System Admin credentials.' });
    }

    if (daRow.isActive !== 1) {
      return res.status(403).json({
        error: 'This District System Admin account has been deactivated. Contact the Super Admin.',
      });
    }

    if (daRow.district.trim().toLowerCase() === 'all districts') {
      return res.status(403).json({
        error: 'Each District System Admin must be assigned to a specific district.',
      });
    }

    const daFullName = toUpperName(daRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      'district_admin',
      null,
      daRow.id,
      daRow.email,
      daFullName
    );

    const portalSessionObj: ResolvedPortalAccount['portalSession'] = {
      role: 'district_admin',
      schoolId: null,
      schoolName: `${daRow.district} District System Admin`,
      schoolCode: null,
      schoolLevel: null,
      district: daRow.district,
      province: daRow.province,
      entityId: daRow.id,
      isDemo: daRow.isDemo === 1,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: daRow.id,
        fullName: daFullName,
        email: daRow.email,
        phoneNumber: daRow.phoneNumber,
        officeTitle: daRow.officeTitle,
        district: daRow.district,
        province: daRow.province,
        requiresReset: daRow.requiresReset,
      },
    };

    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(
        req,
        res,
        portalSessionObj,
        `${daRow.district} District Admin`,
        true
      );
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(
        req,
        res,
        portalSessionObj,
        `${daRow.district} District Admin`,
        false
      );
    }

    return res.json({
      success: true,
      authToken,
      requiresReset: daRow.requiresReset === 1,
      portalSession: portalSessionObj,
    });
  } catch (err) {
    sendServerError(res, 'District Admin login failed:', err);
  }
});

// One-click sandbox entry for shareable prospective-client demo links (/demo/*)
authRouter.post('/demo-login', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const role = String(req.body?.role ?? '').trim();
    const variant = String(req.body?.variant ?? 'combined').trim();

    if (role === 'peo') {
      const [peoRow] = await db
        .select()
        .from(peoOfficers)
        .where(and(eq(peoOfficers.isDemo, 1), eq(peoOfficers.isActive, 1)))
        .limit(1);

      if (!peoRow) {
        return res.status(404).json({ error: 'Demo PEO account is not provisioned.' });
      }

      const peoFullName = toUpperName(peoRow.fullName);
      const authToken = await issueSessionLinkAndToken(
        req,
        'peo',
        null,
        peoRow.id,
        peoRow.email,
        peoFullName
      );

      return res.json({
        success: true,
        authToken,
        portalSession: {
          role: 'peo',
          schoolId: null,
          schoolName: `${peoRow.province} Provincial Education Office`,
          schoolLevel: null,
          district: null,
          province: peoRow.province,
          entityId: peoRow.id,
          isDemo: true,
          profile: {
            id: peoRow.id,
            fullName: peoFullName,
            email: peoRow.email,
            phoneNumber: peoRow.phoneNumber,
            officeTitle: peoRow.officeTitle,
            province: peoRow.province,
            requiresReset: 0,
          },
        },
      });
    }

    if (role === 'debs') {
      const [debsRow] = await db
        .select()
        .from(debsOfficers)
        .where(and(eq(debsOfficers.isDemo, 1), eq(debsOfficers.isActive, 1)))
        .limit(1);

      if (!debsRow) {
        return res.status(404).json({ error: 'Demo DEBS account is not provisioned.' });
      }

      const debsFullName = toUpperName(debsRow.fullName);
      const authToken = await issueSessionLinkAndToken(
        req,
        'debs',
        null,
        debsRow.id,
        debsRow.email,
        debsFullName
      );

      return res.json({
        success: true,
        authToken,
        portalSession: {
          role: 'debs',
          schoolId: null,
          schoolName: `${debsRow.district} Education Office`,
          schoolLevel: null,
          district: debsRow.district,
          province: debsRow.province,
          entityId: debsRow.id,
          isDemo: true,
          profile: {
            id: debsRow.id,
            fullName: debsFullName,
            email: debsRow.email,
            phoneNumber: debsRow.phoneNumber,
            officeTitle: debsRow.officeTitle,
            district: debsRow.district,
            province: debsRow.province,
            requiresReset: 0,
          },
        },
      });
    }

    if (role === 'district_admin') {
      const [daRow] = await db
        .select()
        .from(districtAdmins)
        .where(and(eq(districtAdmins.isDemo, 1), eq(districtAdmins.isActive, 1)))
        .limit(1);

      if (!daRow) {
        return res.status(404).json({ error: 'Demo District System Admin account is not provisioned.' });
      }

      const daFullName = toUpperName(daRow.fullName);
      const authToken = await issueSessionLinkAndToken(
        req,
        'district_admin',
        null,
        daRow.id,
        daRow.email,
        daFullName
      );

      return res.json({
        success: true,
        authToken,
        portalSession: {
          role: 'district_admin',
          schoolId: null,
          schoolName: `${daRow.district} District System Admin`,
          schoolLevel: null,
          district: daRow.district,
          province: daRow.province,
          entityId: daRow.id,
          isDemo: true,
          profile: {
            id: daRow.id,
            fullName: daFullName,
            email: daRow.email,
            phoneNumber: daRow.phoneNumber,
            officeTitle: daRow.officeTitle,
            district: daRow.district,
            province: daRow.province,
            requiresReset: 0,
          },
        },
      });
    }

    const demoSchoolCode = variant === 'primary' ? 'DEMO-PRI-02' : 'DEMO-SCH-01';
    const [demoSchool] = await db
      .select()
      .from(schools)
      .where(
        and(
          eq(schools.isDemo, 1),
          eq(schools.isDeleted, 0),
          eq(schools.schoolCode, demoSchoolCode)
        )
      )
      .limit(1);

    const targetSchool =
      demoSchool ??
      (
        await db
          .select()
          .from(schools)
          .where(and(eq(schools.isDemo, 1), eq(schools.isDeleted, 0)))
          .limit(1)
      )[0];

    if (!targetSchool) {
      return res.status(404).json({ error: 'Demo school sandbox is not provisioned.' });
    }

    let entityId: number | null = null;
    let fullName = '';
    let extraProfile: Record<string, unknown> = {};

    if (role === 'headteacher') {
      const [row] = await db
        .select()
        .from(headteachers)
        .where(eq(headteachers.schoolId, targetSchool.id))
        .limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
      }
    } else if (role === 'school_it') {
      const [row] = await db
        .select()
        .from(schoolIt)
        .where(and(eq(schoolIt.schoolId, targetSchool.id), eq(schoolIt.isActive, 1)))
        .limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
        extraProfile = {
          roleType: row.roleType || 'primary',
          roleLabel: row.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT',
        };
      }
    } else if (role === 'teacher') {
      const [row] = await db
        .select()
        .from(teachers)
        .where(eq(teachers.schoolId, targetSchool.id))
        .limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
        extraProfile = { level: row.level };
      }
    } else if (role === 'parent') {
      const [row] = await db
        .select()
        .from(parents)
        .where(eq(parents.schoolId, targetSchool.id))
        .limit(1);
      if (row) {
        entityId = row.id;
        fullName = row.fullName;
        extraProfile = { relationship: row.relationship };
      }
    } else if (role === 'student') {
      const [row] = await db
        .select()
        .from(students)
        .where(eq(students.schoolId, targetSchool.id))
        .limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
        extraProfile = { studentIdNumber: row.studentIdNumber, gender: row.gender };
      }
    } else {
      return res.status(400).json({ error: 'Invalid demo role requested.' });
    }

    if (!entityId) {
      return res.status(404).json({ error: `Demo ${role} account not found.` });
    }

    const authToken = await issueSessionLinkAndToken(
      req,
      role,
      targetSchool.id,
      entityId,
      `demo.${role}.${entityId}@school-${targetSchool.id}.edulincore.local`,
      fullName
    );

    return res.json({
      success: true,
      authToken,
      portalSession: {
        role,
        schoolId: targetSchool.id,
        schoolName: targetSchool.schoolName,
        schoolCode: targetSchool.schoolCode ?? null,
        schoolLevel: targetSchool.schoolLevel,
        district: targetSchool.district,
        province: targetSchool.province,
        entityId,
        isDemo: true,
        isSuspended: false,
        suspensionReason: null,
        profile: {
          id: entityId,
          fullName,
          requiresReset: 0,
          ...extraProfile,
        },
      },
    });
  } catch (err) {
    sendServerError(res, 'Demo login failed:', err);
  }
});

authRouter.post('/force-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const newPassword = String(req.body?.newPassword ?? '');
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 6 characters.' });
    }
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.status(400).json({ error: 'No active account session found.' });
    }
    if (dbUser.linkedSchoolId) {
      const [school] = await db
        .select({
          isSuspended: schools.isSuspended,
          isDeleted: schools.isDeleted,
          isDemo: schools.isDemo,
        })
        .from(schools)
        .where(eq(schools.id, dbUser.linkedSchoolId))
        .limit(1);
      if (!school || school.isDeleted === 1 || school.isSuspended === 1) {
        return res.status(403).json({
          error: 'Account access is currently suspended. Contact the support team.',
        });
      }
      if (school.isDemo === 1) {
        return res.status(403).json({
          error:
            'This is a Demo version. Password changes are disabled — to request the full version, please contact the Super Admin (admin@edulincore.com).',
        });
      }
    } else if (dbUser.linkedRole === 'debs') {
      const [debsRow] = await db
        .select({ isDemo: debsOfficers.isDemo })
        .from(debsOfficers)
        .where(eq(debsOfficers.id, dbUser.linkedEntityId))
        .limit(1);
      if (debsRow?.isDemo === 1) {
        return res.status(403).json({
          error:
            'This is a Demo version. Password changes are disabled — to request the full version, please contact the Super Admin (admin@edulincore.com).',
        });
      }
    } else if (dbUser.linkedRole === 'peo') {
      const [peoRow] = await db
        .select({ isDemo: peoOfficers.isDemo })
        .from(peoOfficers)
        .where(eq(peoOfficers.id, dbUser.linkedEntityId))
        .limit(1);
      if (peoRow?.isDemo === 1) {
        return res.status(403).json({
          error:
            'This is a Demo version. Password changes are disabled — to request the full version, please contact the Super Admin (admin@edulincore.com).',
        });
      }
    } else if (dbUser.linkedRole === 'district_admin') {
      const [daRow] = await db
        .select({ isDemo: districtAdmins.isDemo })
        .from(districtAdmins)
        .where(eq(districtAdmins.id, dbUser.linkedEntityId))
        .limit(1);
      if (daRow?.isDemo === 1) {
        return res.status(403).json({
          error:
            'This is a Demo version. Password changes are disabled — to request the full version, please contact the Super Admin (admin@edulincore.com).',
        });
      }
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    if (dbUser.linkedRole === 'headteacher') {
      await db
        .update(headteachers)
        .set({ passwordHash: hashed, requiresReset: 0, mustChangePassword: 0 })
        .where(eq(headteachers.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === 'school_it') {
      await db
        .update(schoolIt)
        .set({ passwordHash: hashed, requiresReset: 0, forcePasswordChange: 0 })
        .where(eq(schoolIt.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === 'teacher') {
      await db
        .update(teachers)
        .set({ passwordHash: hashed, requiresReset: 0 })
        .where(eq(teachers.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === 'parent') {
      await db
        .update(parents)
        .set({ passwordHash: hashed, requiresReset: 0 })
        .where(eq(parents.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === 'debs') {
      await db
        .update(debsOfficers)
        .set({ passwordHash: hashed, requiresReset: 0 })
        .where(eq(debsOfficers.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === 'peo') {
      await db
        .update(peoOfficers)
        .set({ passwordHash: hashed, requiresReset: 0 })
        .where(eq(peoOfficers.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === 'district_admin') {
      await db
        .update(districtAdmins)
        .set({ passwordHash: hashed, requiresReset: 0 })
        .where(eq(districtAdmins.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === 'admin') {
      await db
        .update(admins)
        .set({ passwordHash: hashed, requiresReset: 0 })
        .where(eq(admins.id, dbUser.linkedEntityId));
    } else {
      return res.status(400).json({ error: 'Password updates are not applicable for students.' });
    }

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    sendServerError(res, 'Force password update failed:', err);
  }
});

authRouter.post('/forgot-password', async (req: AuthRequest, res) => {
  try {
    const role = String(req.body?.role ?? '').trim();
    const schoolIdRaw = Number(req.body?.schoolId || 0);
    const schoolCode = String(req.body?.schoolCode ?? '').trim();
    const schoolName = String(req.body?.schoolName ?? '').trim();
    const identity = String(req.body?.identity ?? '').trim();

    if (!role || !identity) {
      return res.status(400).json({ error: 'Role and identity are required.' });
    }

    if (
      ['headteacher', 'school_it', 'teacher', 'parent'].includes(role) &&
      (schoolIdRaw > 0 || schoolCode || schoolName)
    ) {
      let school: typeof schools.$inferSelect | undefined;
      if (schoolIdRaw > 0) {
        const [found] = await db
          .select()
          .from(schools)
          .where(and(eq(schools.id, schoolIdRaw), eq(schools.isDeleted, 0)))
          .limit(1);
        school = found;
      } else if (schoolCode) {
        const [found] = await db
          .select()
          .from(schools)
          .where(and(eq(schools.isDeleted, 0), sql`LOWER(${schools.schoolCode}) = LOWER(${schoolCode})`))
          .limit(1);
        school = found;
      } else {
        const matches = await db
          .select()
          .from(schools)
          .where(and(ciLike(schools.schoolName, schoolName), eq(schools.isDeleted, 0)));
        if (matches.length === 1) school = matches[0];
      }
      if (school && school.isDemo !== 1) {
        if (role === 'headteacher') {
          await db
            .update(headteachers)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(headteachers.schoolId, school.id),
                or(ciLike(headteachers.email, identity), eq(headteachers.phoneNumber, identity))
              )
            );
        } else if (role === 'school_it') {
          await db
            .update(schoolIt)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(schoolIt.schoolId, school.id),
                or(ciLike(schoolIt.email, identity), eq(schoolIt.phoneNumber, identity))
              )
            );
        } else if (role === 'teacher') {
          await db
            .update(teachers)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(teachers.schoolId, school.id),
                or(ciLike(teachers.email, identity), eq(teachers.phoneNumber, identity))
              )
            );
        } else if (role === 'parent') {
          await db
            .update(parents)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(parents.schoolId, school.id),
                or(ciLike(parents.email, identity), eq(parents.phoneNumber, identity))
              )
            );
        }
      }
    }

    res.json({
      success: true,
      message:
        'If a matching school account exists, it has been flagged for password reset. Contact your School IT Officer or System Support (0977323918).',
    });
  } catch (err) {
    sendServerError(res, 'Forgot password failed:', err);
  }
});

authRouter.post('/portal-logout', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const device = getDeviceTokenHashFromReq(req);
    if (device && dbUser.linkedRole && dbUser.linkedEntityId) {
      await db
        .update(trustedDevices)
        .set({ staySignedIn: 0 })
        .where(
          and(
            eq(trustedDevices.deviceTokenHash, device.hash),
            eq(trustedDevices.role, dbUser.linkedRole),
            eq(trustedDevices.entityId, dbUser.linkedEntityId)
          )
        );
    }
    await updateUserPortalLink(dbUser.uid, null, null, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Portal logout failed:', err);
  }
});

// Facebook-style "Remember this device" endpoints (HttpOnly cookie-backed)
authRouter.get('/remembered-devices', async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const device = getDeviceTokenHashFromReq(req);
    if (!device) {
      return res.json({ devices: [] });
    }

    const rows = await db
      .select()
      .from(trustedDevices)
      .where(and(eq(trustedDevices.deviceTokenHash, device.hash), gt(trustedDevices.expiresAt, new Date())))
      .orderBy(desc(trustedDevices.lastUsedAt));

    const validDevices = [];
    for (const row of rows) {
      const resolved = await resolvePortalEntity(row.role, row.entityId, row.schoolId);
      if (!resolved) {
        await db.delete(trustedDevices).where(eq(trustedDevices.id, row.id));
        continue;
      }
      validDevices.push({
        id: row.id,
        role: row.role,
        schoolId: resolved.portalSession.schoolId,
        entityId: row.entityId,
        displayName: resolved.displayName,
        identityLabel: row.identityLabel || resolved.identityLabel,
        schoolName: resolved.portalSession.schoolName,
        schoolCode: resolved.portalSession.schoolCode,
        staySignedIn: row.staySignedIn,
        lastUsedAt: row.lastUsedAt,
        isSuspended: resolved.portalSession.isSuspended,
      });
    }

    res.json({ devices: validDevices });
  } catch (err) {
    sendServerError(res, 'Load remembered devices failed:', err);
  }
});

authRouter.get('/auto-login', async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const device = getDeviceTokenHashFromReq(req);
    if (!device) {
      return res.json({ authToken: null, portalSession: null });
    }

    const rows = await db
      .select()
      .from(trustedDevices)
      .where(
        and(
          eq(trustedDevices.deviceTokenHash, device.hash),
          eq(trustedDevices.staySignedIn, 1),
          gt(trustedDevices.expiresAt, new Date())
        )
      )
      .orderBy(desc(trustedDevices.lastUsedAt))
      .limit(3);

    for (const row of rows) {
      const resolved = await resolvePortalEntity(row.role, row.entityId, row.schoolId);
      if (!resolved) {
        await db.delete(trustedDevices).where(eq(trustedDevices.id, row.id));
        continue;
      }
      await db
        .update(trustedDevices)
        .set({
          lastUsedAt: new Date(),
          expiresAt: new Date(Date.now() + DEVICE_TTL_MS),
        })
        .where(eq(trustedDevices.id, row.id));

      const authToken = await issueSessionLinkAndToken(
        req,
        resolved.portalSession.role,
        resolved.portalSession.schoolId,
        resolved.portalSession.entityId,
        resolved.email,
        resolved.displayName
      );

      return res.json({
        authToken,
        requiresReset: resolved.requiresReset,
        portalSession: resolved.portalSession,
      });
    }

    return res.json({ authToken: null, portalSession: null });
  } catch (err) {
    sendServerError(res, 'Auto-login check failed:', err);
  }
});

authRouter.post('/device-login', optionalAuth, async (req: AuthRequest, res) => {
  if (!verifyCookieCsrf(req, res)) return;
  try {
    await ensureSeeded();
    const device = getDeviceTokenHashFromReq(req);
    if (!device) {
      return res.status(401).json({ error: 'This device is not registered for 1-tap login yet.' });
    }

    const deviceRecordId = Number(req.body?.deviceRecordId || 0);
    if (!Number.isInteger(deviceRecordId) || deviceRecordId <= 0) {
      return res.status(400).json({ error: 'Invalid saved device account ID.' });
    }

    const [row] = await db
      .select()
      .from(trustedDevices)
      .where(
        and(
          eq(trustedDevices.id, deviceRecordId),
          eq(trustedDevices.deviceTokenHash, device.hash),
          gt(trustedDevices.expiresAt, new Date())
        )
      )
      .limit(1);

    if (!row) {
      return res.status(404).json({ error: 'Saved device session has expired or been removed.' });
    }

    const resolved = await resolvePortalEntity(row.role, row.entityId, row.schoolId);
    if (!resolved) {
      await db.delete(trustedDevices).where(eq(trustedDevices.id, row.id));
      return res.status(403).json({ error: 'This account is no longer active in EduLinCore.' });
    }

    await db
      .update(trustedDevices)
      .set({
        staySignedIn: 1,
        displayName: resolved.displayName,
        schoolName: resolved.portalSession.schoolName,
        schoolCode: resolved.portalSession.schoolCode ?? null,
        lastUsedAt: new Date(),
        expiresAt: new Date(Date.now() + DEVICE_TTL_MS),
      })
      .where(eq(trustedDevices.id, row.id));

    setDeviceCookie(req, res, device.raw);

    const authToken = await issueSessionLinkAndToken(
      req,
      resolved.portalSession.role,
      resolved.portalSession.schoolId,
      resolved.portalSession.entityId,
      resolved.email,
      resolved.displayName
    );

    return res.json({
      success: true,
      authToken,
      requiresReset: resolved.requiresReset,
      portalSession: resolved.portalSession,
    });
  } catch (err) {
    sendServerError(res, 'Device 1-tap login failed:', err);
  }
});

authRouter.post('/remember-current-device', requireAuth, async (req: AuthRequest, res) => {
  if (!verifyCookieCsrf(req, res)) return;
  try {
    const dbUser = req.dbUser!;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.status(400).json({ error: 'No active portal session to remember.' });
    }
    const resolved = await resolvePortalEntity(
      dbUser.linkedRole,
      dbUser.linkedEntityId,
      dbUser.linkedSchoolId
    );
    if (!resolved) {
      return res.status(403).json({ error: 'Account is inactive or removed.' });
    }
    await upsertRememberedDevice(req, res, resolved.portalSession, resolved.identityLabel, true);
    res.json({ success: true, message: 'This device is now remembered for passwordless return sign-in.' });
  } catch (err) {
    sendServerError(res, 'Remember current device failed:', err);
  }
});

authRouter.delete('/remembered-devices/:id', async (req: AuthRequest, res) => {
  if (!verifyCookieCsrf(req, res)) return;
  try {
    const device = getDeviceTokenHashFromReq(req);
    const id = Number(req.params.id || 0);
    if (!device || !Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid device removal request.' });
    }
    await db
      .delete(trustedDevices)
      .where(and(eq(trustedDevices.id, id), eq(trustedDevices.deviceTokenHash, device.hash)));
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Forget device failed:', err);
  }
});

// Social Login (Firebase Google Sign-In) & Account Linking
authRouter.post('/social-login', async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const googleIdToken = String(req.body?.googleIdToken ?? '').trim();
    const preferredRole = String(req.body?.preferredRole ?? '').trim();
    const selectedAccount = req.body?.selectedAccount as
      | { role?: string; entityId?: number; schoolId?: number | null }
      | undefined;

    if (!googleIdToken) {
      return res.status(401).json({ error: 'Google verification token is required.' });
    }

    let decoded;
    try {
      decoded = await verifyFirebaseTokenCached(googleIdToken);
    } catch {
      return res.status(401).json({ error: 'Google sign-in token expired or invalid. Please try again.' });
    }

    const googleUid = decoded.uid;
    const googleEmail = decoded.email?.trim().toLowerCase() ?? '';
    const emailVerified = Boolean(decoded.email_verified && googleEmail);

    const candidatesMap = new Map<string, ResolvedPortalAccount>();

    const existingLinks = await db
      .select()
      .from(socialLinks)
      .where(eq(socialLinks.firebaseUid, googleUid));

    for (const link of existingLinks) {
      const resolved = await resolvePortalEntity(link.role, link.entityId, link.schoolId);
      if (resolved) {
        candidatesMap.set(`${link.role}:${link.entityId}`, resolved);
      } else {
        await db.delete(socialLinks).where(eq(socialLinks.id, link.id));
      }
    }

    if (emailVerified) {
      const [
        matchedAdmins,
        matchedPeos,
        matchedDistrictAdmins,
        matchedDebs,
        matchedHeads,
        matchedIt,
        matchedTeachers,
        matchedParents,
      ] = await Promise.all([
        db.select({ id: admins.id }).from(admins).where(ciLike(admins.email, googleEmail)),
        db
          .select({ id: peoOfficers.id })
          .from(peoOfficers)
          .where(and(ciLike(peoOfficers.email, googleEmail), eq(peoOfficers.isActive, 1))),
        db
          .select({ id: districtAdmins.id })
          .from(districtAdmins)
          .where(and(ciLike(districtAdmins.email, googleEmail), eq(districtAdmins.isActive, 1))),
        db
          .select({ id: debsOfficers.id })
          .from(debsOfficers)
          .where(and(ciLike(debsOfficers.email, googleEmail), eq(debsOfficers.isActive, 1))),
        db
          .select({ id: headteachers.id, schoolId: headteachers.schoolId })
          .from(headteachers)
          .where(ciLike(headteachers.email, googleEmail)),
        db
          .select({ id: schoolIt.id, schoolId: schoolIt.schoolId })
          .from(schoolIt)
          .where(and(ciLike(schoolIt.email, googleEmail), eq(schoolIt.isActive, 1))),
        db
          .select({ id: teachers.id, schoolId: teachers.schoolId })
          .from(teachers)
          .where(ciLike(teachers.email, googleEmail)),
        db
          .select({ id: parents.id, schoolId: parents.schoolId })
          .from(parents)
          .where(ciLike(parents.email, googleEmail)),
      ]);

      const rawPairs: Array<{ role: string; id: number; schoolId: number | null }> = [
        ...matchedAdmins.map((r) => ({ role: 'admin', id: r.id, schoolId: null })),
        ...matchedPeos.map((r) => ({ role: 'peo', id: r.id, schoolId: null })),
        ...matchedDistrictAdmins.map((r) => ({ role: 'district_admin', id: r.id, schoolId: null })),
        ...matchedDebs.map((r) => ({ role: 'debs', id: r.id, schoolId: null })),
        ...matchedHeads.map((r) => ({ role: 'headteacher', id: r.id, schoolId: r.schoolId })),
        ...matchedIt.map((r) => ({ role: 'school_it', id: r.id, schoolId: r.schoolId })),
        ...matchedTeachers.map((r) => ({ role: 'teacher', id: r.id, schoolId: r.schoolId })),
        ...matchedParents.map((r) => ({ role: 'parent', id: r.id, schoolId: r.schoolId })),
      ];

      for (const pair of rawPairs) {
        const key = `${pair.role}:${pair.id}`;
        if (candidatesMap.has(key)) continue;
        const resolved = await resolvePortalEntity(pair.role, pair.id, pair.schoolId);
        if (resolved) {
          candidatesMap.set(key, resolved);
        }
      }
    }

    const allMatches = Array.from(candidatesMap.values());
    if (allMatches.length === 0) {
      return res.status(404).json({
        error:
          'No EduLinCore account is linked to this Google account yet. Sign in once with your portal credentials, then click "Link Google Account" in Account & Device Security.',
        code: 'SOCIAL_ACCOUNT_NOT_LINKED',
        googleEmail: decoded.email ?? null,
      });
    }

    let chosen: ResolvedPortalAccount | undefined;
    if (selectedAccount?.role && selectedAccount?.entityId) {
      chosen = candidatesMap.get(`${selectedAccount.role}:${selectedAccount.entityId}`);
      if (!chosen) {
        return res.status(403).json({ error: 'Selected account is not authorized for this Google login.' });
      }
    } else if (allMatches.length === 1) {
      chosen = allMatches[0];
    } else if (preferredRole) {
      const roleFiltered =
        preferredRole === 'school'
          ? allMatches.filter((m) =>
              ['headteacher', 'school_it', 'teacher', 'parent'].includes(m.portalSession.role)
            )
          : allMatches.filter((m) => m.portalSession.role === preferredRole);
      if (roleFiltered.length === 1) {
        chosen = roleFiltered[0];
      }
    }

    if (!chosen) {
      return res.json({
        requiresSelection: true,
        googleEmail: decoded.email ?? null,
        matches: allMatches.map((m) => ({
          role: m.portalSession.role,
          schoolId: m.portalSession.schoolId,
          entityId: m.portalSession.entityId,
          displayName: m.displayName,
          identityLabel: m.identityLabel,
          schoolName: m.portalSession.schoolName,
          schoolCode: m.portalSession.schoolCode,
        })),
      });
    }

    // Persist social link if matched via verified email
    const [existingLink] = await db
      .select({ id: socialLinks.id })
      .from(socialLinks)
      .where(
        and(
          eq(socialLinks.firebaseUid, googleUid),
          eq(socialLinks.role, chosen.portalSession.role),
          eq(socialLinks.entityId, chosen.portalSession.entityId)
        )
      )
      .limit(1);

    if (!existingLink && googleEmail) {
      await db.insert(socialLinks).values({
        firebaseUid: googleUid,
        provider: 'google',
        email: googleEmail,
        displayName:
          chosen.portalSession.role === 'parent'
            ? decoded.name || chosen.displayName
            : toUpperName(decoded.name || chosen.displayName),
        role: chosen.portalSession.role,
        schoolId: chosen.portalSession.schoolId,
        entityId: chosen.portalSession.entityId,
      });
    }

    const authToken = await issueSessionLinkAndToken(
      req,
      chosen.portalSession.role,
      chosen.portalSession.schoolId,
      chosen.portalSession.entityId,
      chosen.email,
      chosen.displayName
    );

    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, chosen.portalSession, chosen.identityLabel, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, chosen.portalSession, chosen.identityLabel, false);
    }

    return res.json({
      success: true,
      authToken,
      requiresReset: chosen.requiresReset,
      portalSession: chosen.portalSession,
    });
  } catch (err) {
    sendServerError(res, 'Social login failed:', err);
  }
});

authRouter.get('/social-links', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.json({ links: [] });
    }
    const links = await db
      .select({
        id: socialLinks.id,
        email: socialLinks.email,
        displayName: socialLinks.displayName,
        provider: socialLinks.provider,
        createdAt: socialLinks.createdAt,
      })
      .from(socialLinks)
      .where(
        and(
          eq(socialLinks.role, dbUser.linkedRole),
          eq(socialLinks.entityId, dbUser.linkedEntityId)
        )
      )
      .orderBy(desc(socialLinks.createdAt));
    res.json({ links });
  } catch (err) {
    sendServerError(res, 'Load social links failed:', err);
  }
});

authRouter.post('/social-link', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.status(400).json({ error: 'Sign into an EduLinCore portal before linking Google.' });
    }
    const googleIdToken = String(req.body?.googleIdToken ?? '').trim();
    if (!googleIdToken) {
      return res.status(400).json({ error: 'Google token is required to link your account.' });
    }
    let decoded;
    try {
      decoded = await verifyFirebaseTokenCached(googleIdToken);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired Google token.' });
    }

    const email = (decoded.email ?? '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Google account must provide a valid email address.' });
    }

    const [already] = await db
      .select({ id: socialLinks.id })
      .from(socialLinks)
      .where(
        and(
          eq(socialLinks.firebaseUid, decoded.uid),
          eq(socialLinks.role, dbUser.linkedRole),
          eq(socialLinks.entityId, dbUser.linkedEntityId)
        )
      )
      .limit(1);

    if (!already) {
      await db.insert(socialLinks).values({
        firebaseUid: decoded.uid,
        provider: 'google',
        email,
        displayName:
          dbUser.linkedRole === 'parent'
            ? decoded.name || dbUser.displayName || email
            : toUpperName(decoded.name || dbUser.displayName || email),
        role: dbUser.linkedRole,
        schoolId: dbUser.linkedSchoolId,
        entityId: dbUser.linkedEntityId,
      });
    }

    const links = await db
      .select({
        id: socialLinks.id,
        email: socialLinks.email,
        displayName: socialLinks.displayName,
        provider: socialLinks.provider,
        createdAt: socialLinks.createdAt,
      })
      .from(socialLinks)
      .where(
        and(
          eq(socialLinks.role, dbUser.linkedRole),
          eq(socialLinks.entityId, dbUser.linkedEntityId)
        )
      )
      .orderBy(desc(socialLinks.createdAt));

    res.json({ success: true, links });
  } catch (err) {
    sendServerError(res, 'Link Google account failed:', err);
  }
});

authRouter.delete('/social-links/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const id = Number(req.params.id || 0);
    if (!dbUser.linkedRole || !dbUser.linkedEntityId || !Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid social link removal request.' });
    }
    await db
      .delete(socialLinks)
      .where(
        and(
          eq(socialLinks.id, id),
          eq(socialLinks.role, dbUser.linkedRole),
          eq(socialLinks.entityId, dbUser.linkedEntityId)
        )
      );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Remove Google link failed:', err);
  }
});

// Super Admin 4-digit secret proof code password recovery (with 5-attempt lockout)
authRouter.post('/admin-secret-reset', async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const email = String(req.body?.email ?? '').trim();
    const secretCode = String(req.body?.secretCode ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '');

    if (!email || !/^\d{4,12}$/.test(secretCode) || newPassword.length < 6) {
      return res.status(400).json({
        error:
          'Admin email, numeric secret code (at least 4 digits), and a new password (min 6 characters) are required.',
      });
    }

    const [adminRow] = await db
      .select()
      .from(admins)
      .where(ciLike(admins.email, email))
      .limit(1);

    if (!adminRow) {
      return res.status(401).json({ error: 'Invalid Super Admin email or secret code.' });
    }

    if (adminRow.secretLockedUntil && adminRow.secretLockedUntil > new Date()) {
      const minsLeft = Math.max(
        1,
        Math.ceil((adminRow.secretLockedUntil.getTime() - Date.now()) / 60000)
      );
      return res.status(429).json({
        error: `Too many incorrect secret code attempts. Please wait ${minsLeft} minute(s) before trying again.`,
      });
    }

    if (!adminRow.secretCodeHash) {
      return res.status(400).json({
        error:
          'A 4-digit secret code has not been configured for this Super Admin account yet. Complete First-Time Setup after signing in.',
      });
    }

    const matches = await bcrypt.compare(secretCode, adminRow.secretCodeHash);
    if (!matches) {
      const nextAttempts = (adminRow.secretVerifyAttempts ?? 0) + 1;
      if (nextAttempts >= 5) {
        await db
          .update(admins)
          .set({
            secretVerifyAttempts: 0,
            secretLockedUntil: new Date(Date.now() + 15 * 60 * 1000),
          })
          .where(eq(admins.id, adminRow.id));
        return res.status(429).json({
          error: 'Too many failed secret code attempts. Secret recovery locked for 15 minutes.',
        });
      }
      await db
        .update(admins)
        .set({ secretVerifyAttempts: nextAttempts })
        .where(eq(admins.id, adminRow.id));
      return res.status(401).json({
        error: `Incorrect secret proof code. ${5 - nextAttempts} attempt(s) remaining before temporary lockout.`,
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db
      .update(admins)
      .set({
        passwordHash: newHash,
        requiresReset: 0,
        secretVerifyAttempts: 0,
        secretLockedUntil: null,
      })
      .where(eq(admins.id, adminRow.id));

    await db.insert(adminAuditLogs).values({
      adminId: adminRow.id,
      adminName: adminRow.fullName,
      actorRole: 'admin',
      action: 'Super Admin Secret Code Password Recovery',
      targetType: 'admin',
      targetId: adminRow.id,
      targetName: adminRow.fullName,
      details: `Recovered password for ${adminRow.email} via 4-digit secret proof code`,
    });

    res.json({
      success: true,
      message: 'Super Admin password updated successfully using your secret proof code.',
    });
  } catch (err) {
    sendServerError(res, 'Admin secret code recovery failed:', err);
  }
});
