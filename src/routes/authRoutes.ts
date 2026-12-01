import bcrypt from 'bcryptjs';
import { and, eq, ilike, or } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/index.ts';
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
import { ensureSeeded } from '../db/seed.ts';
import { getOrCreateUser, updateUserPortalLink } from '../db/users.ts';
import { signPortalToken } from '../lib/portalToken.ts';
import { AuthRequest, optionalAuth, requireAuth } from '../middleware/auth.ts';
import { sendServerError } from './helpers.ts';

export const authRouter = Router();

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
          fullName: row.fullName,
          email: row.email,
          roleLabel: row.roleLabel,
          requiresReset: row.requiresReset,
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
          fullName: row.fullName,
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
          fullName: row.fullName,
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
          fullName: row.fullName,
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
          fullName: row.fullName,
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
          fullName: row.fullName,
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
          fullName: row.fullName,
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
          fullName: row.fullName,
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
    const schoolName = String(req.body?.schoolName ?? '').trim();
    const identity = String(req.body?.identity ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!role || !schoolName || !identity) {
      return res
        .status(400)
        .json({ error: 'Role, school name, and identity are required.' });
    }

    const [school] = await db
      .select()
      .from(schools)
      .where(and(ilike(schools.schoolName, schoolName), eq(schools.isDeleted, 0)))
      .limit(1);

    if (!school) {
      return res.status(404).json({ error: 'School name not found in the system.' });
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
            or(ilike(headteachers.email, identity), eq(headteachers.phoneNumber, identity))
          )
        )
        .limit(1);
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Invalid headteacher credentials.' });
      }
      entityId = user.id;
      fullName = user.fullName;
      requiresReset = user.requiresReset || user.mustChangePassword ? 1 : 0;
    } else if (role === 'school_it') {
      const candidates = await db
        .select()
        .from(schoolIt)
        .where(
          and(
            eq(schoolIt.schoolId, school.id),
            or(
              ilike(schoolIt.email, identity),
              eq(schoolIt.phoneNumber, identity),
              ilike(schoolIt.fullName, identity)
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
      fullName = matched.fullName;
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
            or(ilike(teachers.email, identity), eq(teachers.phoneNumber, identity))
          )
        )
        .limit(1);
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Invalid teacher credentials.' });
      }
      entityId = user.id;
      fullName = user.fullName;
      requiresReset = user.requiresReset ? 1 : 0;
    } else if (role === 'parent') {
      const [user] = await db
        .select()
        .from(parents)
        .where(
          and(
            eq(parents.schoolId, school.id),
            or(ilike(parents.email, identity), eq(parents.phoneNumber, identity))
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
              ilike(students.studentIdNumber, identity),
              ilike(students.fullName, identity)
            )
          )
        )
        .limit(1);
      if (!student) {
        return res.status(401).json({ error: 'Student record not found in this school.' });
      }
      entityId = student.id;
      fullName = student.fullName;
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

    return res.json({
      success: true,
      authToken,
      requiresReset: !isSuspended && requiresReset === 1,
      portalSession: {
        role,
        schoolId: school.id,
        schoolName: school.schoolName,
        schoolLevel: school.schoolLevel,
        district: school.district,
        province: school.province,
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
      },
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
      .where(ilike(admins.email, email))
      .limit(1);

    if (!adminRow || !(await bcrypt.compare(password, adminRow.passwordHash))) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const authToken = await issueSessionLinkAndToken(
      req,
      'admin',
      null,
      adminRow.id,
      adminRow.email,
      adminRow.fullName
    );

    return res.json({
      success: true,
      authToken,
      requiresReset: adminRow.requiresReset === 1,
      portalSession: {
        role: 'admin',
        schoolId: null,
        schoolName: 'EduLinCore Platform',
        schoolLevel: null,
        entityId: adminRow.id,
        profile: {
          id: adminRow.id,
          fullName: adminRow.fullName,
          email: adminRow.email,
          roleLabel: adminRow.roleLabel,
          requiresReset: adminRow.requiresReset,
        },
      },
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
      .where(or(ilike(debsOfficers.email, identity), eq(debsOfficers.phoneNumber, identity)))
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

    const authToken = await issueSessionLinkAndToken(
      req,
      'debs',
      null,
      debsRow.id,
      debsRow.email,
      debsRow.fullName
    );

    return res.json({
      success: true,
      authToken,
      requiresReset: debsRow.requiresReset === 1,
      portalSession: {
        role: 'debs',
        schoolId: null,
        schoolName: `${debsRow.district} Education Office`,
        schoolLevel: null,
        district: debsRow.district,
        province: debsRow.province,
        entityId: debsRow.id,
        isDemo: debsRow.isDemo === 1,
        profile: {
          id: debsRow.id,
          fullName: debsRow.fullName,
          email: debsRow.email,
          phoneNumber: debsRow.phoneNumber,
          officeTitle: debsRow.officeTitle,
          district: debsRow.district,
          province: debsRow.province,
          requiresReset: debsRow.requiresReset,
        },
      },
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
      .where(or(ilike(peoOfficers.email, identity), eq(peoOfficers.phoneNumber, identity)))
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

    const authToken = await issueSessionLinkAndToken(
      req,
      'peo',
      null,
      peoRow.id,
      peoRow.email,
      peoRow.fullName
    );

    return res.json({
      success: true,
      authToken,
      requiresReset: peoRow.requiresReset === 1,
      portalSession: {
        role: 'peo',
        schoolId: null,
        schoolName: `${peoRow.province} Provincial Education Office`,
        schoolLevel: null,
        district: null,
        province: peoRow.province,
        entityId: peoRow.id,
        isDemo: peoRow.isDemo === 1,
        profile: {
          id: peoRow.id,
          fullName: peoRow.fullName,
          email: peoRow.email,
          phoneNumber: peoRow.phoneNumber,
          officeTitle: peoRow.officeTitle,
          province: peoRow.province,
          requiresReset: peoRow.requiresReset,
        },
      },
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
      .where(or(ilike(districtAdmins.email, identity), eq(districtAdmins.phoneNumber, identity)))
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

    const authToken = await issueSessionLinkAndToken(
      req,
      'district_admin',
      null,
      daRow.id,
      daRow.email,
      daRow.fullName
    );

    return res.json({
      success: true,
      authToken,
      requiresReset: daRow.requiresReset === 1,
      portalSession: {
        role: 'district_admin',
        schoolId: null,
        schoolName: `${daRow.district} District System Admin`,
        schoolLevel: null,
        district: daRow.district,
        province: daRow.province,
        entityId: daRow.id,
        isDemo: daRow.isDemo === 1,
        profile: {
          id: daRow.id,
          fullName: daRow.fullName,
          email: daRow.email,
          phoneNumber: daRow.phoneNumber,
          officeTitle: daRow.officeTitle,
          district: daRow.district,
          province: daRow.province,
          requiresReset: daRow.requiresReset,
        },
      },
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

      const authToken = await issueSessionLinkAndToken(
        req,
        'peo',
        null,
        peoRow.id,
        peoRow.email,
        peoRow.fullName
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
            fullName: peoRow.fullName,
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

      const authToken = await issueSessionLinkAndToken(
        req,
        'debs',
        null,
        debsRow.id,
        debsRow.email,
        debsRow.fullName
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
            fullName: debsRow.fullName,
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

      const authToken = await issueSessionLinkAndToken(
        req,
        'district_admin',
        null,
        daRow.id,
        daRow.email,
        daRow.fullName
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
            fullName: daRow.fullName,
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
        fullName = row.fullName;
      }
    } else if (role === 'school_it') {
      const [row] = await db
        .select()
        .from(schoolIt)
        .where(and(eq(schoolIt.schoolId, targetSchool.id), eq(schoolIt.isActive, 1)))
        .limit(1);
      if (row) {
        entityId = row.id;
        fullName = row.fullName;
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
        fullName = row.fullName;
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
        fullName = row.fullName;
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
    const schoolName = String(req.body?.schoolName ?? '').trim();
    const identity = String(req.body?.identity ?? '').trim();

    if (!role || !identity) {
      return res.status(400).json({ error: 'Role and identity are required.' });
    }

    if (['headteacher', 'school_it', 'teacher', 'parent'].includes(role) && schoolName) {
      const [school] = await db
        .select()
        .from(schools)
        .where(ilike(schools.schoolName, schoolName))
        .limit(1);
      if (school && school.isDemo !== 1) {
        if (role === 'headteacher') {
          await db
            .update(headteachers)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(headteachers.schoolId, school.id),
                or(ilike(headteachers.email, identity), eq(headteachers.phoneNumber, identity))
              )
            );
        } else if (role === 'school_it') {
          await db
            .update(schoolIt)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(schoolIt.schoolId, school.id),
                or(ilike(schoolIt.email, identity), eq(schoolIt.phoneNumber, identity))
              )
            );
        } else if (role === 'teacher') {
          await db
            .update(teachers)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(teachers.schoolId, school.id),
                or(ilike(teachers.email, identity), eq(teachers.phoneNumber, identity))
              )
            );
        } else if (role === 'parent') {
          await db
            .update(parents)
            .set({ requiresReset: 1 })
            .where(
              and(
                eq(parents.schoolId, school.id),
                or(ilike(parents.email, identity), eq(parents.phoneNumber, identity))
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
    await updateUserPortalLink(req.dbUser!.uid, null, null, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Portal logout failed:', err);
  }
});
