import bcrypt from 'bcryptjs';
import { and, asc, count, desc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { Response, Router } from 'express';
import { ciLike, insertReturning, updateReturning } from '../db/compat.ts';
import { db } from '../db/index.ts';
import {
  adminAuditLogs,
  debsOfficers,
  districtAdmins,
  headteachers,
  marks,
  parents,
  pricingPlans,
  schoolIt,
  schools,
  students,
  subjects,
  teachers,
  users,
} from '../db/schema.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { buildResultComparisonAnalysis } from '../services/analyticsService.ts';
import { parsePositiveInt, requireRole, sendServerError, toUpperName } from './helpers.ts';

export const districtAdminRouter = Router();

interface DistrictAdminContext {
  officer: typeof districtAdmins.$inferSelect;
  district: string;
  province: string | null;
}

async function getDistrictAdminContext(
  req: AuthRequest,
  res: Response
): Promise<DistrictAdminContext | null> {
  if (!requireRole(req, res, 'district_admin')) return null;
  const entityId = req.dbUser?.linkedEntityId;
  if (!entityId) {
    res.status(403).json({ error: 'District System Admin profile is not linked.' });
    return null;
  }

  const [officer] = await db
    .select()
    .from(districtAdmins)
    .where(eq(districtAdmins.id, entityId))
    .limit(1);

  if (!officer || officer.isActive !== 1) {
    res.status(403).json({
      error: 'Your District System Admin account has been deactivated. Contact the Super Admin.',
    });
    return null;
  }

  const district = (officer.district || '').trim();
  if (!district || district.toLowerCase() === 'all districts') {
    res.status(403).json({
      error: 'Each District System Admin must be assigned to a specific district.',
    });
    return null;
  }

  return {
    officer,
    district,
    province: officer.province?.trim() || null,
  };
}

async function getDistrictSchools(district: string, includeDemo = true) {
  const rows = await db
    .select()
    .from(schools)
    .where(and(eq(schools.isDeleted, 0), ciLike(schools.district, district)))
    .orderBy(asc(schools.schoolName));
  return includeDemo ? rows : rows.filter((s) => s.isDemo === 0);
}

async function verifySchoolInDistrict(schoolId: number, district: string) {
  const [row] = await db
    .select()
    .from(schools)
    .where(and(eq(schools.id, schoolId), eq(schools.isDeleted, 0), ciLike(schools.district, district)))
    .limit(1);
  return row ?? null;
}

async function revokeSchoolSessions(schoolId: number) {
  await db
    .update(users)
    .set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null })
    .where(and(eq(users.linkedSchoolId, schoolId), ne(users.linkedRole, 'admin')));
}

async function revokeEntitySessions(role: string, entityId: number) {
  await db
    .update(users)
    .set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null })
    .where(and(eq(users.linkedRole, role), eq(users.linkedEntityId, entityId)));
}

async function logDistrictAdminAction(
  ctx: DistrictAdminContext,
  action: string,
  targetType: string,
  targetId: number | null,
  targetName: string | null,
  details?: string | null
) {
  await db.insert(adminAuditLogs).values({
    adminId: ctx.officer.id,
    adminName: ctx.officer.fullName,
    actorRole: 'district_admin',
    scopeDistrict: ctx.district,
    action,
    targetType,
    targetId,
    targetName,
    details: details ?? null,
  });
}

async function evaluateDistrictCompliance(district: string, targetSchoolId?: number) {
  const schoolRows = targetSchoolId
    ? await db
        .select()
        .from(schools)
        .where(
          and(
            eq(schools.isDeleted, 0),
            ciLike(schools.district, district),
            eq(schools.id, targetSchoolId)
          )
        )
    : await getDistrictSchools(district, true);

  const ids = schoolRows.map((s) => s.id);
  if (ids.length === 0) return [];

  const [allHt, allIt, allTeachers, allStudents, allParents, allSubjects, allMarks] =
    await Promise.all([
      db.select().from(headteachers).where(inArray(headteachers.schoolId, ids)),
      db.select().from(schoolIt).where(inArray(schoolIt.schoolId, ids)),
      db.select().from(teachers).where(inArray(teachers.schoolId, ids)),
      db.select().from(students).where(inArray(students.schoolId, ids)),
      db.select().from(parents).where(inArray(parents.schoolId, ids)),
      db.select().from(subjects).where(inArray(subjects.schoolId, ids)),
      db.select({ id: marks.id, schoolId: marks.schoolId }).from(marks).where(inArray(marks.schoolId, ids)),
    ]);

  return schoolRows.map((s) => {
    const hts = allHt.filter((h) => h.schoolId === s.id);
    const its = allIt.filter((i) => i.schoolId === s.id);
    const ts = allTeachers.filter((t) => t.schoolId === s.id);
    const stus = allStudents.filter((st) => st.schoolId === s.id);
    const pars = allParents.filter((pr) => pr.schoolId === s.id);
    const subs = allSubjects.filter((sb) => sb.schoolId === s.id);
    const mks = allMarks.filter((mk) => mk.schoolId === s.id);

    const pendingResetsCount =
      hts.filter((h) => h.requiresReset === 1 || h.mustChangePassword === 1).length +
      its.filter((i) => i.requiresReset === 1 || i.forcePasswordChange === 1).length +
      ts.filter((t) => t.requiresReset === 1).length +
      pars.filter((p) => p.requiresReset === 1).length;

    const issues: Array<{ severity: 'critical' | 'warning'; area: string; message: string }> = [];

    if (!s.pricingPlanId) {
      issues.push({
        severity: 'warning',
        area: 'Licensing',
        message: 'No active pricing plan assigned',
      });
    }
    if (hts.length === 0) {
      issues.push({
        severity: 'critical',
        area: 'Leadership',
        message: 'No Headteacher account provisioned',
      });
    }
    if (its.length === 0) {
      issues.push({
        severity: 'critical',
        area: 'IT Administration',
        message: 'No Senior or Assistant School IT Officer provisioned',
      });
    }
    if (s.gradeSetupDone !== 1 || subs.length === 0) {
      issues.push({
        severity: stus.length > 0 ? 'critical' : 'warning',
        area: 'Academic Setup',
        message: 'Grade structure or curriculum subjects incomplete',
      });
    }
    if (pendingResetsCount > 0) {
      issues.push({
        severity: 'warning',
        area: 'Account Security',
        message: `${pendingResetsCount} school staff/parent account(s) pending password update`,
      });
    }

    const hasCritical = issues.some((i) => i.severity === 'critical');
    const recommendedStatus: 'compliant' | 'warning' | 'non_compliant' = hasCritical
      ? 'non_compliant'
      : issues.length > 0
      ? 'warning'
      : 'compliant';

    return {
      schoolId: s.id,
      schoolName: s.schoolName,
      schoolCode: s.schoolCode,
      schoolLevel: s.schoolLevel,
      district: s.district,
      isSuspended: s.isSuspended,
      suspensionReason: s.suspensionReason,
      complianceStatus: s.complianceStatus,
      complianceNotes: s.complianceNotes,
      lastCheckedAt: s.lastCheckedAt,
      recommendedStatus,
      headteachersCount: hts.length,
      schoolItCount: its.length,
      teachersCount: ts.length,
      studentsCount: stus.length,
      subjectsCount: subs.length,
      marksCount: mks.length,
      pendingResetsCount,
      gradeSetupDone: s.gradeSetupDone === 1,
      issues,
    };
  });
}

// 1. District Overview Dashboard
districtAdminRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const [districtSchools, debsList, recentLogs] = await Promise.all([
      getDistrictSchools(ctx.district, true),
      db.select().from(debsOfficers).where(ciLike(debsOfficers.district, ctx.district)),
      db
        .select()
        .from(adminAuditLogs)
        .where(eq(adminAuditLogs.scopeDistrict, ctx.district))
        .orderBy(desc(adminAuditLogs.createdAt))
        .limit(15),
    ]);

    const liveIds = districtSchools.map((s) => s.id);
    const [
      [{ value: teachersCount }],
      [{ value: studentsCount }],
      [{ value: parentsCount }],
      [{ value: headteachersCount }],
      [{ value: schoolItCount }],
      [{ value: htResets }],
      [{ value: itResets }],
      [{ value: tResets }],
      [{ value: pResets }],
    ] = liveIds.length
      ? await Promise.all([
          db.select({ value: count() }).from(teachers).where(inArray(teachers.schoolId, liveIds)),
          db.select({ value: count() }).from(students).where(inArray(students.schoolId, liveIds)),
          db.select({ value: count() }).from(parents).where(inArray(parents.schoolId, liveIds)),
          db.select({ value: count() }).from(headteachers).where(inArray(headteachers.schoolId, liveIds)),
          db.select({ value: count() }).from(schoolIt).where(inArray(schoolIt.schoolId, liveIds)),
          db
            .select({ value: count() })
            .from(headteachers)
            .where(
              and(
                inArray(headteachers.schoolId, liveIds),
                or(eq(headteachers.requiresReset, 1), eq(headteachers.mustChangePassword, 1))
              )
            ),
          db
            .select({ value: count() })
            .from(schoolIt)
            .where(
              and(
                inArray(schoolIt.schoolId, liveIds),
                or(eq(schoolIt.requiresReset, 1), eq(schoolIt.forcePasswordChange, 1))
              )
            ),
          db
            .select({ value: count() })
            .from(teachers)
            .where(and(inArray(teachers.schoolId, liveIds), eq(teachers.requiresReset, 1))),
          db
            .select({ value: count() })
            .from(parents)
            .where(and(inArray(parents.schoolId, liveIds), eq(parents.requiresReset, 1))),
        ])
      : [
          [{ value: 0 }],
          [{ value: 0 }],
          [{ value: 0 }],
          [{ value: 0 }],
          [{ value: 0 }],
          [{ value: 0 }],
          [{ value: 0 }],
          [{ value: 0 }],
          [{ value: 0 }],
        ];

    const debsResets = debsList.filter((d) => d.requiresReset === 1).length;
    const checks = await evaluateDistrictCompliance(ctx.district);

    res.json({
      officer: {
        id: ctx.officer.id,
        fullName: ctx.officer.fullName,
        email: ctx.officer.email,
        district: ctx.district,
        province: ctx.province,
        officeTitle: ctx.officer.officeTitle,
        isDemo: ctx.officer.isDemo === 1,
      },
      stats: {
        totalSchools: districtSchools.length,
        activeSchools: districtSchools.filter((s) => s.isSuspended === 0).length,
        suspendedSchools: districtSchools.filter((s) => s.isSuspended === 1).length,
        nonCompliantSchools: districtSchools.filter((s) => s.complianceStatus === 'non_compliant').length,
        warningSchools: districtSchools.filter((s) => s.complianceStatus === 'warning').length,
        debsCount: debsList.filter((d) => d.isActive === 1).length,
        headteachersCount: Number(headteachersCount),
        schoolItCount: Number(schoolItCount),
        teachersCount: Number(teachersCount),
        studentsCount: Number(studentsCount),
        parentsCount: Number(parentsCount),
        pendingResets:
          Number(htResets) + Number(itResets) + Number(tResets) + Number(pResets) + debsResets,
      },
      readinessSummary: checks.slice(0, 12),
      recentLogs,
    });
  } catch (err) {
    sendServerError(res, 'District admin dashboard failed:', err);
  }
});

// 2. District Schools Registry (Create, Edit, Suspend, Activate — strictly in officer.district)
districtAdminRouter.get('/schools', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const [plans, districtSchools] = await Promise.all([
      db.select().from(pricingPlans).where(eq(pricingPlans.isActive, 1)).orderBy(asc(pricingPlans.sortOrder)),
      getDistrictSchools(ctx.district, true),
    ]);

    const ids = districtSchools.map((s) => s.id);
    const [allHt, allIt, allTeachers, allStudents] = ids.length
      ? await Promise.all([
          db.select({ id: headteachers.id, schoolId: headteachers.schoolId }).from(headteachers).where(inArray(headteachers.schoolId, ids)),
          db.select({ id: schoolIt.id, schoolId: schoolIt.schoolId }).from(schoolIt).where(inArray(schoolIt.schoolId, ids)),
          db.select({ id: teachers.id, schoolId: teachers.schoolId }).from(teachers).where(inArray(teachers.schoolId, ids)),
          db.select({ id: students.id, schoolId: students.schoolId }).from(students).where(inArray(students.schoolId, ids)),
        ])
      : [[], [], [], []];

    const planMap = new Map(plans.map((p) => [p.id, p]));

    res.json({
      district: ctx.district,
      province: ctx.province,
      schools: districtSchools.map((s) => ({
        ...s,
        pricingPlan: s.pricingPlanId ? planMap.get(s.pricingPlanId) ?? null : null,
        headteachersCount: allHt.filter((h) => h.schoolId === s.id).length,
        schoolItCount: allIt.filter((i) => i.schoolId === s.id).length,
        teachersCount: allTeachers.filter((t) => t.schoolId === s.id).length,
        studentsCount: allStudents.filter((st) => st.schoolId === s.id).length,
      })),
      pricingPlans: plans,
    });
  } catch (err) {
    sendServerError(res, 'District admin schools fetch failed:', err);
  }
});

districtAdminRouter.post('/schools', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const schoolName = String(req.body?.schoolName ?? '').trim();
    const schoolCode = String(req.body?.schoolCode ?? '').trim().toUpperCase();
    const schoolLevel = String(req.body?.schoolLevel ?? 'secondary').trim();
    const pricingPlanId = parsePositiveInt(req.body?.pricingPlanId);
    const complianceNotes = String(req.body?.complianceNotes ?? '').trim() || null;

    if (!schoolName || !schoolCode || !pricingPlanId) {
      return res
        .status(400)
        .json({ error: 'School name, school center code, and pricing plan are required.' });
    }
    if (!['primary', 'secondary', 'both', 'combined'].includes(schoolLevel)) {
      return res.status(400).json({ error: 'Invalid school level.' });
    }

    const [dupCode] = await db
      .select({ id: schools.id, schoolName: schools.schoolName, district: schools.district })
      .from(schools)
      .where(and(eq(schools.isDeleted, 0), sql`LOWER(${schools.schoolCode}) = LOWER(${schoolCode})`))
      .limit(1);
    if (dupCode) {
      return res.status(409).json({
        error: `School Center Code "${schoolCode}" is already registered to ${dupCode.schoolName} (${dupCode.district || 'Unknown District'}).`,
      });
    }

    const [plan] = await db
      .select({ id: pricingPlans.id })
      .from(pricingPlans)
      .where(and(eq(pricingPlans.id, pricingPlanId), eq(pricingPlans.isActive, 1)))
      .limit(1);
    if (!plan) {
      return res.status(400).json({ error: 'Selected pricing plan is not active.' });
    }

    const [created] = await insertReturning(db, schools, {
      schoolName,
      schoolCode,
      schoolLevel,
      pricingPlanId,
      district: ctx.district,
      province: ctx.province,
      complianceStatus: 'compliant',
      complianceNotes,
      isDemo: ctx.officer.isDemo === 1 ? 1 : 0,
    });

    await logDistrictAdminAction(
      ctx,
      'Create District School',
      'school',
      created.id,
      created.schoolName,
      `Code: ${schoolCode}, Level: ${schoolLevel}, District: ${ctx.district}`
    );

    res.status(201).json({ school: created });
  } catch (err) {
    sendServerError(res, 'District admin create school failed:', err);
  }
});

districtAdminRouter.put('/schools/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });

    const existing = await verifySchoolInDistrict(id, ctx.district);
    if (!existing) {
      return res.status(404).json({ error: 'School not found in your assigned district.' });
    }

    const schoolName = String(req.body?.schoolName ?? '').trim();
    const schoolCode = String(req.body?.schoolCode ?? '').trim().toUpperCase();
    const schoolLevel = String(req.body?.schoolLevel ?? existing.schoolLevel).trim();
    const pricingPlanId = parsePositiveInt(req.body?.pricingPlanId) ?? existing.pricingPlanId;
    const complianceStatus = String(req.body?.complianceStatus ?? '').trim();
    const complianceNotes = String(req.body?.complianceNotes ?? '').trim() || null;

    if (!schoolName || !schoolCode) {
      return res.status(400).json({ error: 'School name and school center code are required.' });
    }
    if (!['primary', 'secondary', 'both', 'combined'].includes(schoolLevel)) {
      return res.status(400).json({ error: 'Invalid school level.' });
    }

    const [dupCode] = await db
      .select({ id: schools.id, schoolName: schools.schoolName, district: schools.district })
      .from(schools)
      .where(
        and(
          eq(schools.isDeleted, 0),
          ne(schools.id, id),
          sql`LOWER(${schools.schoolCode}) = LOWER(${schoolCode})`
        )
      )
      .limit(1);
    if (dupCode) {
      return res.status(409).json({
        error: `School Center Code "${schoolCode}" is already assigned to ${dupCode.schoolName} (${dupCode.district || 'Unknown District'}).`,
      });
    }

    const [updated] = await updateReturning(
      db,
      schools,
      {
        schoolName,
        schoolCode,
        schoolLevel,
        pricingPlanId,
        district: ctx.district,
        province: ctx.province || existing.province,
        complianceStatus: ['compliant', 'warning', 'non_compliant'].includes(complianceStatus)
          ? complianceStatus
          : existing.complianceStatus,
        complianceNotes,
      },
      eq(schools.id, id)
    );

    await logDistrictAdminAction(
      ctx,
      'Update District School',
      'school',
      updated.id,
      updated.schoolName,
      `Code: ${schoolCode}, Level: ${updated.schoolLevel}, Status: ${updated.complianceStatus}`
    );

    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, 'District admin update school failed:', err);
  }
});

districtAdminRouter.post('/schools/:id/suspend', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });

    const existing = await verifySchoolInDistrict(id, ctx.district);
    if (!existing) {
      return res.status(404).json({ error: 'School not found in your assigned district.' });
    }

    const reason =
      String(req.body?.reason ?? '').trim() ||
      `Administrative suspension by ${ctx.district} District System Admin`;

    const [updated] = await updateReturning(
      db,
      schools,
      {
        isSuspended: 1,
        suspensionReason: reason,
        suspendedAt: new Date(),
        complianceStatus: 'non_compliant',
        complianceNotes: reason,
      },
      eq(schools.id, id)
    );

    await revokeSchoolSessions(id);
    await logDistrictAdminAction(ctx, 'Suspend School', 'school', id, updated.schoolName, reason);

    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, 'District admin suspend school failed:', err);
  }
});

districtAdminRouter.post('/schools/:id/activate', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });

    const existing = await verifySchoolInDistrict(id, ctx.district);
    if (!existing) {
      return res.status(404).json({ error: 'School not found in your assigned district.' });
    }

    const [updated] = await updateReturning(
      db,
      schools,
      {
        isSuspended: 0,
        suspensionReason: null,
        suspendedAt: null,
        complianceStatus: 'compliant',
        complianceNotes: `Cleared by ${ctx.district} District System Admin`,
      },
      eq(schools.id, id)
    );

    await logDistrictAdminAction(
      ctx,
      'Activate School',
      'school',
      id,
      updated.schoolName,
      'Suspension lifted within district'
    );

    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, 'District admin activate school failed:', err);
  }
});

// 3. District Readiness & Compliance Checks
districtAdminRouter.get('/compliance', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const checks = await evaluateDistrictCompliance(ctx.district);
    res.json({ district: ctx.district, checks });
  } catch (err) {
    sendServerError(res, 'District compliance check fetch failed:', err);
  }
});

districtAdminRouter.post('/compliance/run', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    let targetSchoolId: number | undefined;
    if (req.body?.schoolId !== undefined && req.body?.schoolId !== null && req.body?.schoolId !== '') {
      const parsedId = parsePositiveInt(req.body.schoolId);
      if (!parsedId) return res.status(400).json({ error: 'Invalid school ID provided.' });
      const inDist = await verifySchoolInDistrict(parsedId, ctx.district);
      if (!inDist) {
        return res.status(404).json({ error: 'School not found in your assigned district.' });
      }
      targetSchoolId = parsedId;
    }

    const checks = await evaluateDistrictCompliance(ctx.district, targetSchoolId);
    const now = new Date();

    for (const c of checks) {
      const notes =
        c.issues.length > 0
          ? c.issues.map((i) => `${i.area}: ${i.message}`).join('; ')
          : 'All district readiness checks passed';
      await db
        .update(schools)
        .set({
          complianceStatus: c.recommendedStatus,
          complianceNotes: notes,
          lastCheckedAt: now,
        })
        .where(eq(schools.id, c.schoolId));
    }

    await logDistrictAdminAction(
      ctx,
      'Run District Readiness Check',
      'compliance',
      targetSchoolId ?? null,
      targetSchoolId ? checks[0]?.schoolName ?? 'Single School' : `${ctx.district} Schools`,
      `Checked ${checks.length} district institution(s).`
    );

    const updatedChecks = await evaluateDistrictCompliance(ctx.district, targetSchoolId);
    res.json({ district: ctx.district, checks: updatedChecks });
  } catch (err) {
    sendServerError(res, 'District compliance check failed:', err);
  }
});

// 4. District Leadership Accounts (DEBS Officers, Headteachers, Senior & Assistant IT)
districtAdminRouter.get('/leadership', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const [districtSchools, debsList] = await Promise.all([
      getDistrictSchools(ctx.district, true),
      db
        .select()
        .from(debsOfficers)
        .where(ciLike(debsOfficers.district, ctx.district))
        .orderBy(asc(debsOfficers.fullName)),
    ]);

    const schoolMap = new Map(districtSchools.map((s) => [s.id, s.schoolName]));
    const liveIds = districtSchools.map((s) => s.id);

    const [htRows, itRows] = liveIds.length
      ? await Promise.all([
          db
            .select()
            .from(headteachers)
            .where(inArray(headteachers.schoolId, liveIds))
            .orderBy(asc(headteachers.fullName)),
          db
            .select()
            .from(schoolIt)
            .where(inArray(schoolIt.schoolId, liveIds))
            .orderBy(asc(schoolIt.fullName)),
        ])
      : [[], []];

    res.json({
      district: ctx.district,
      province: ctx.province,
      schools: districtSchools.map((s) => ({ id: s.id, schoolName: s.schoolName })),
      debsOfficers: debsList.map((o) => ({
        id: o.id,
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        district: o.district,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive,
      })),
      headteachers: htRows.map((h) => ({
        id: h.id,
        schoolId: h.schoolId,
        schoolName: schoolMap.get(h.schoolId) ?? 'Unknown',
        fullName: toUpperName(h.fullName),
        email: h.email,
        phoneNumber: h.phoneNumber,
        gender: h.gender,
        requiresReset: h.requiresReset,
        mustChangePassword: h.mustChangePassword,
      })),
      schoolItOfficers: itRows.map((o) => ({
        id: o.id,
        schoolId: o.schoolId,
        schoolName: schoolMap.get(o.schoolId) ?? 'Unknown',
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        gender: o.gender,
        roleType: o.roleType || 'primary',
        roleLabel: o.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT',
        forcePasswordChange: o.forcePasswordChange,
        requiresReset: o.requiresReset,
      })),
    });
  } catch (err) {
    sendServerError(res, 'District admin leadership fetch failed:', err);
  }
});

// DEBS Officer CRUD scoped to officer.district
districtAdminRouter.post('/debs-officers', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const fullName = toUpperName(req.body?.fullName ?? '');
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const officeTitle =
      String(req.body?.officeTitle ?? 'District Education Board Secretary').trim();
    const password = String(req.body?.password ?? '').trim() || '123456';
    const requiresReset = req.body?.requiresReset ? 1 : 0;

    if (!fullName || !email || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Name, email, and password (min 6 chars) are required.' });
    }

    const [dupDebs] = await db
      .select({ id: debsOfficers.id })
      .from(debsOfficers)
      .where(ciLike(debsOfficers.email, email))
      .limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: 'A DEBS officer with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await insertReturning(db, debsOfficers, {
      fullName,
      email,
      phoneNumber,
      district: ctx.district,
      province: ctx.province,
      officeTitle,
      passwordHash,
      requiresReset,
      isActive: 1,
      isDemo: ctx.officer.isDemo === 1 ? 1 : 0,
    });

    await logDistrictAdminAction(
      ctx,
      'Create DEBS Officer',
      'debs',
      created.id,
      created.fullName,
      `${ctx.district} District · ${email}`
    );

    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, 'District admin create DEBS failed:', err);
  }
});

districtAdminRouter.put('/debs-officers/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid DEBS officer ID.' });

    const [existing] = await db
      .select()
      .from(debsOfficers)
      .where(and(eq(debsOfficers.id, id), ciLike(debsOfficers.district, ctx.district)))
      .limit(1);
    if (!existing) {
      return res.status(404).json({ error: 'DEBS officer not found in your assigned district.' });
    }

    const fullName = toUpperName(req.body?.fullName ?? '');
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const officeTitle =
      String(req.body?.officeTitle ?? existing.officeTitle).trim();
    const password = String(req.body?.password ?? '').trim();
    const isActive =
      req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : existing.isActive;
    const requiresReset =
      req.body?.requiresReset !== undefined
        ? req.body.requiresReset
          ? 1
          : 0
        : existing.requiresReset;

    if (!fullName || !email) {
      return res.status(400).json({ error: 'Full name and email are required.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const [dupDebs] = await db
      .select({ id: debsOfficers.id })
      .from(debsOfficers)
      .where(and(ciLike(debsOfficers.email, email), ne(debsOfficers.id, id)))
      .limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: 'Another DEBS officer with this email already exists.' });
    }

    const updateSet: Partial<typeof debsOfficers.$inferInsert> = {
      fullName,
      email,
      phoneNumber,
      district: ctx.district,
      province: ctx.province || existing.province,
      officeTitle,
      isActive,
      requiresReset,
    };
    if (password) updateSet.passwordHash = await bcrypt.hash(password, 10);

    const [updated] = await updateReturning(db, debsOfficers, updateSet, eq(debsOfficers.id, id));

    if (isActive === 0) {
      await revokeEntitySessions('debs', id);
    }

    await logDistrictAdminAction(
      ctx,
      'Update DEBS Officer',
      'debs',
      id,
      updated.fullName,
      `${ctx.district} District`
    );

    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, 'District admin update DEBS failed:', err);
  }
});

districtAdminRouter.post(
  '/debs-officers/:id/reset-password',
  requireAuth,
  async (req: AuthRequest, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;

    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid DEBS officer ID.' });

      const hash = await bcrypt.hash('123456', 10);
      const [updated] = await updateReturning(
        db,
        debsOfficers,
        { passwordHash: hash, requiresReset: 1 },
        and(eq(debsOfficers.id, id), ciLike(debsOfficers.district, ctx.district))
      );
      if (!updated) {
        return res.status(404).json({ error: 'DEBS officer not found in your assigned district.' });
      }

      await logDistrictAdminAction(ctx, 'Reset DEBS Password', 'debs', id, updated.fullName, null);
      res.json({ success: true, message: 'DEBS password reset to temporary code 123456.' });
    } catch (err) {
      sendServerError(res, 'District admin reset DEBS password failed:', err);
    }
  }
);

districtAdminRouter.delete('/debs-officers/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid DEBS officer ID.' });

    const [existing] = await db
      .select()
      .from(debsOfficers)
      .where(and(eq(debsOfficers.id, id), ciLike(debsOfficers.district, ctx.district)))
      .limit(1);
    if (!existing) {
      return res.status(404).json({ error: 'DEBS officer not found in your assigned district.' });
    }

    await revokeEntitySessions('debs', id);
    await db.delete(debsOfficers).where(eq(debsOfficers.id, id));
    await logDistrictAdminAction(ctx, 'Delete DEBS Officer', 'debs', id, existing.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'District admin delete DEBS failed:', err);
  }
});

// Headteachers CRUD scoped to schools in officer.district
districtAdminRouter.post('/headteachers', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? '');
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const password = String(req.body?.password ?? '').trim() || '123456';
    const requiresReset = req.body?.requiresReset ? 1 : 0;

    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'School, full name, phone number, and password (min 6 chars) required.' });
    }

    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: 'Selected school is not in your assigned district.' });
    }

    const [dup] = await db
      .select({ id: headteachers.id })
      .from(headteachers)
      .where(
        and(
          eq(headteachers.schoolId, schoolId),
          email
            ? or(eq(headteachers.phoneNumber, phoneNumber), ciLike(headteachers.email, email))
            : eq(headteachers.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'A headteacher with this phone number or email already exists at this school.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [created] = await insertReturning(db, headteachers, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      passwordHash: hash,
      requiresReset,
      mustChangePassword: requiresReset,
    });

    await logDistrictAdminAction(
      ctx,
      'Create Headteacher',
      'headteacher',
      created.id,
      created.fullName,
      `${targetSchool.schoolName} · ${phoneNumber}`
    );

    res.status(201).json({ headteacher: created });
  } catch (err) {
    sendServerError(res, 'District admin create headteacher failed:', err);
  }
});

districtAdminRouter.put('/headteachers/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid headteacher ID.' });

    const [existing] = await db.select().from(headteachers).where(eq(headteachers.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Headteacher not found.' });

    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: 'This headteacher belongs to another district.' });
    }

    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? '');
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const password = String(req.body?.password ?? '').trim();
    const requiresReset =
      req.body?.requiresReset !== undefined ? (req.body.requiresReset ? 1 : 0) : undefined;

    if (!schoolId || !fullName || !phoneNumber) {
      return res.status(400).json({ error: 'School, full name, and phone number are required.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: 'Selected school is not in your assigned district.' });
    }

    const [dup] = await db
      .select({ id: headteachers.id })
      .from(headteachers)
      .where(
        and(
          eq(headteachers.schoolId, schoolId),
          ne(headteachers.id, id),
          email
            ? or(eq(headteachers.phoneNumber, phoneNumber), ciLike(headteachers.email, email))
            : eq(headteachers.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res.status(409).json({
        error: 'Another headteacher with this phone number or email already exists at this school.',
      });
    }

    const updateSet: Partial<typeof headteachers.$inferInsert> = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
    };
    if (password) updateSet.passwordHash = await bcrypt.hash(password, 10);
    if (requiresReset !== undefined) {
      updateSet.requiresReset = requiresReset;
      updateSet.mustChangePassword = requiresReset;
    }

    const [updated] = await updateReturning(db, headteachers, updateSet, eq(headteachers.id, id));

    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions('headteacher', id);
    }

    await logDistrictAdminAction(
      ctx,
      'Update Headteacher',
      'headteacher',
      id,
      updated.fullName,
      `${targetSchool.schoolName} · ${phoneNumber}`
    );

    res.json({ headteacher: updated });
  } catch (err) {
    sendServerError(res, 'District admin update headteacher failed:', err);
  }
});

districtAdminRouter.post(
  '/headteachers/:id/reset-password',
  requireAuth,
  async (req: AuthRequest, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;

    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid headteacher ID.' });

      const [existing] = await db
        .select()
        .from(headteachers)
        .where(eq(headteachers.id, id))
        .limit(1);
      if (!existing) return res.status(404).json({ error: 'Headteacher not found.' });

      const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
      if (!existingSchool) {
        return res.status(403).json({ error: 'This headteacher belongs to another district.' });
      }

      const hash = await bcrypt.hash('123456', 10);
      await db
        .update(headteachers)
        .set({ passwordHash: hash, requiresReset: 1, mustChangePassword: 1 })
        .where(eq(headteachers.id, id));

      await logDistrictAdminAction(
        ctx,
        'Reset Headteacher Password',
        'headteacher',
        id,
        existing.fullName,
        existingSchool.schoolName
      );
      res.json({ success: true, message: 'Password reset to temporary code 123456.' });
    } catch (err) {
      sendServerError(res, 'District admin reset headteacher password failed:', err);
    }
  }
);

districtAdminRouter.delete('/headteachers/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid headteacher ID.' });

    const [existing] = await db
      .select()
      .from(headteachers)
      .where(eq(headteachers.id, id))
      .limit(1);
    if (!existing) return res.status(404).json({ error: 'Headteacher not found.' });

    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: 'This headteacher belongs to another district.' });
    }

    await revokeEntitySessions('headteacher', id);
    await db.delete(headteachers).where(eq(headteachers.id, id));
    await logDistrictAdminAction(
      ctx,
      'Delete Headteacher',
      'headteacher',
      id,
      existing.fullName,
      existingSchool.schoolName
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'District admin delete headteacher failed:', err);
  }
});

// School IT (Senior School IT & Assistant IT) CRUD scoped to schools in officer.district
districtAdminRouter.post('/school-it', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? '');
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const roleType = String(req.body?.roleType ?? 'primary').trim() === 'assistant' ? 'assistant' : 'primary';
    const password = String(req.body?.password ?? '').trim() || '123456';
    const forcePasswordChange = req.body?.forcePasswordChange ? 1 : 0;

    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'School, name, phone, and password (min 6 chars) are required.' });
    }

    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: 'Selected school is not in your assigned district.' });
    }

    const [dup] = await db
      .select({ id: schoolIt.id })
      .from(schoolIt)
      .where(
        and(
          eq(schoolIt.schoolId, schoolId),
          email
            ? or(eq(schoolIt.phoneNumber, phoneNumber), ciLike(schoolIt.email, email))
            : eq(schoolIt.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'A School IT Officer with this phone number or email already exists at this school.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [created] = await insertReturning(db, schoolIt, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      roleType,
      passwordHash: hash,
      forcePasswordChange,
      requiresReset: forcePasswordChange,
    });

    await logDistrictAdminAction(
      ctx,
      'Create School IT Officer',
      'school_it',
      created.id,
      created.fullName,
      `${targetSchool.schoolName} · ${roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT'}`
    );

    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, 'District admin create School IT failed:', err);
  }
});

districtAdminRouter.put('/school-it/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid School IT Officer ID.' });

    const [existing] = await db.select().from(schoolIt).where(eq(schoolIt.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'School IT Officer not found.' });

    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: 'This School IT Officer belongs to another district.' });
    }

    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? '');
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const roleType =
      req.body?.roleType !== undefined
        ? String(req.body.roleType).trim() === 'assistant'
          ? 'assistant'
          : 'primary'
        : undefined;
    const password = String(req.body?.password ?? '').trim();
    const forcePasswordChange =
      req.body?.forcePasswordChange !== undefined
        ? req.body.forcePasswordChange
          ? 1
          : 0
        : undefined;

    if (!schoolId || !fullName || !phoneNumber) {
      return res.status(400).json({ error: 'School, full name, and phone number are required.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: 'Selected school is not in your assigned district.' });
    }

    const [dup] = await db
      .select({ id: schoolIt.id })
      .from(schoolIt)
      .where(
        and(
          eq(schoolIt.schoolId, schoolId),
          ne(schoolIt.id, id),
          email
            ? or(eq(schoolIt.phoneNumber, phoneNumber), ciLike(schoolIt.email, email))
            : eq(schoolIt.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res.status(409).json({
        error: 'Another School IT Officer with this phone number or email already exists at this school.',
      });
    }

    const updateSet: Partial<typeof schoolIt.$inferInsert> = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
    };
    if (roleType !== undefined) updateSet.roleType = roleType;
    if (password) updateSet.passwordHash = await bcrypt.hash(password, 10);
    if (forcePasswordChange !== undefined) {
      updateSet.forcePasswordChange = forcePasswordChange;
      updateSet.requiresReset = forcePasswordChange;
    }

    const [updated] = await updateReturning(db, schoolIt, updateSet, eq(schoolIt.id, id));

    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions('school_it', id);
    }

    await logDistrictAdminAction(
      ctx,
      'Update School IT Officer',
      'school_it',
      id,
      updated.fullName,
      targetSchool.schoolName
    );

    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, 'District admin update School IT failed:', err);
  }
});

districtAdminRouter.post(
  '/school-it/:id/reset-password',
  requireAuth,
  async (req: AuthRequest, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;

    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid School IT Officer ID.' });

      const [existing] = await db.select().from(schoolIt).where(eq(schoolIt.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'School IT Officer not found.' });

      const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
      if (!existingSchool) {
        return res.status(403).json({ error: 'This School IT Officer belongs to another district.' });
      }

      const hash = await bcrypt.hash('123456', 10);
      await db
        .update(schoolIt)
        .set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 })
        .where(eq(schoolIt.id, id));

      await logDistrictAdminAction(
        ctx,
        'Reset School IT Password',
        'school_it',
        id,
        existing.fullName,
        existingSchool.schoolName
      );
      res.json({ success: true, message: 'Password reset to temporary code 123456.' });
    } catch (err) {
      sendServerError(res, 'District admin reset School IT password failed:', err);
    }
  }
);

districtAdminRouter.delete('/school-it/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid School IT Officer ID.' });

    const [existing] = await db.select().from(schoolIt).where(eq(schoolIt.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'School IT Officer not found.' });

    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: 'This School IT Officer belongs to another district.' });
    }

    await revokeEntitySessions('school_it', id);
    await db.delete(schoolIt).where(eq(schoolIt.id, id));
    await logDistrictAdminAction(
      ctx,
      'Delete School IT Officer',
      'school_it',
      id,
      existing.fullName,
      existingSchool.schoolName
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'District admin delete School IT failed:', err);
  }
});

// 5. District Directory, Pending Password Resets & District Audit Log
districtAdminRouter.get('/directory', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const districtSchools = await getDistrictSchools(ctx.district, true);
    const schoolMap = new Map(districtSchools.map((s) => [s.id, s.schoolName]));
    const liveIds = districtSchools.map((s) => s.id);

    const [allTeachers, allStudents, allParents, allHt, allIt, debsList, logs] = await Promise.all([
      liveIds.length
        ? db.select().from(teachers).where(inArray(teachers.schoolId, liveIds)).orderBy(asc(teachers.fullName))
        : Promise.resolve([]),
      liveIds.length
        ? db.select().from(students).where(inArray(students.schoolId, liveIds)).orderBy(asc(students.fullName))
        : Promise.resolve([]),
      liveIds.length
        ? db.select().from(parents).where(inArray(parents.schoolId, liveIds)).orderBy(asc(parents.fullName))
        : Promise.resolve([]),
      liveIds.length
        ? db.select().from(headteachers).where(inArray(headteachers.schoolId, liveIds)).orderBy(asc(headteachers.fullName))
        : Promise.resolve([]),
      liveIds.length
        ? db.select().from(schoolIt).where(inArray(schoolIt.schoolId, liveIds)).orderBy(asc(schoolIt.fullName))
        : Promise.resolve([]),
      db.select().from(debsOfficers).where(ciLike(debsOfficers.district, ctx.district)),
      db
        .select()
        .from(adminAuditLogs)
        .where(eq(adminAuditLogs.scopeDistrict, ctx.district))
        .orderBy(desc(adminAuditLogs.createdAt))
        .limit(100),
    ]);

    const pendingResets = [
      ...debsList
        .filter((d) => d.requiresReset === 1)
        .map((d) => ({
          role: 'debs',
          id: d.id,
          fullName: toUpperName(d.fullName),
          identity: d.email,
          schoolName: `${ctx.district} DEBS Office`,
        })),
      ...allHt
        .filter((h) => h.requiresReset === 1 || h.mustChangePassword === 1)
        .map((h) => ({
          role: 'headteacher',
          id: h.id,
          fullName: toUpperName(h.fullName),
          identity: h.email || h.phoneNumber,
          schoolName: schoolMap.get(h.schoolId) ?? 'Unknown',
        })),
      ...allIt
        .filter((o) => o.requiresReset === 1 || o.forcePasswordChange === 1)
        .map((o) => ({
          role: 'school_it',
          id: o.id,
          fullName: toUpperName(o.fullName),
          identity: o.email || o.phoneNumber,
          schoolName: schoolMap.get(o.schoolId) ?? 'Unknown',
        })),
      ...allTeachers
        .filter((t) => t.requiresReset === 1)
        .map((t) => ({
          role: 'teacher',
          id: t.id,
          fullName: toUpperName(t.fullName),
          identity: t.email || t.phoneNumber,
          schoolName: schoolMap.get(t.schoolId) ?? 'Unknown',
        })),
      ...allParents
        .filter((p) => p.requiresReset === 1)
        .map((p) => ({
          role: 'parent',
          id: p.id,
          fullName: p.fullName,
          identity: p.email || p.phoneNumber,
          schoolName: schoolMap.get(p.schoolId) ?? 'Unknown',
        })),
    ];

    res.json({
      district: ctx.district,
      teachers: allTeachers.map((t) => ({
        id: t.id,
        schoolId: t.schoolId,
        fullName: toUpperName(t.fullName),
        email: t.email,
        phoneNumber: t.phoneNumber,
        gender: t.gender,
        level: t.level,
        requiresReset: t.requiresReset,
        schoolName: schoolMap.get(t.schoolId) ?? 'Unknown',
      })),
      students: allStudents.map((s) => ({
        id: s.id,
        schoolId: s.schoolId,
        studentIdNumber: s.studentIdNumber,
        fullName: toUpperName(s.fullName),
        gender: s.gender,
        status: s.status,
        schoolName: schoolMap.get(s.schoolId) ?? 'Unknown',
      })),
      parents: allParents.map((p) => ({
        id: p.id,
        schoolId: p.schoolId,
        fullName: p.fullName,
        phoneNumber: p.phoneNumber,
        email: p.email,
        relationship: p.relationship,
        requiresReset: p.requiresReset,
        schoolName: schoolMap.get(p.schoolId) ?? 'Unknown',
      })),
      pendingResets,
      auditLogs: logs,
    });
  } catch (err) {
    sendServerError(res, 'District admin directory fetch failed:', err);
  }
});

districtAdminRouter.post(
  '/users/:role/:id/reset-password',
  requireAuth,
  async (req: AuthRequest, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;

    try {
      const role = String(req.params.role);
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid user ID.' });

      const districtSchools = await getDistrictSchools(ctx.district, true);
      const schoolIds = new Set(districtSchools.map((s) => s.id));
      const hash = await bcrypt.hash('123456', 10);
      let targetName = `User #${id}`;

      if (role === 'debs') {
        const [u] = await updateReturning(
          db,
          debsOfficers,
          { passwordHash: hash, requiresReset: 1 },
          and(eq(debsOfficers.id, id), ciLike(debsOfficers.district, ctx.district))
        );
        if (!u) return res.status(404).json({ error: 'DEBS officer not found in your district.' });
        targetName = u.fullName;
      } else if (role === 'headteacher') {
        const [existing] = await db.select().from(headteachers).where(eq(headteachers.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: 'Headteacher not found in your district.' });
        }
        await db
          .update(headteachers)
          .set({ passwordHash: hash, requiresReset: 1, mustChangePassword: 1 })
          .where(eq(headteachers.id, id));
        targetName = existing.fullName;
      } else if (role === 'school_it') {
        const [existing] = await db.select().from(schoolIt).where(eq(schoolIt.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: 'School IT Officer not found in your district.' });
        }
        await db
          .update(schoolIt)
          .set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 })
          .where(eq(schoolIt.id, id));
        targetName = existing.fullName;
      } else if (role === 'teacher') {
        const [existing] = await db.select().from(teachers).where(eq(teachers.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: 'Teacher not found in your district.' });
        }
        await db.update(teachers).set({ passwordHash: hash, requiresReset: 1 }).where(eq(teachers.id, id));
        targetName = existing.fullName;
      } else if (role === 'parent') {
        const [existing] = await db.select().from(parents).where(eq(parents.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: 'Parent not found in your district.' });
        }
        await db.update(parents).set({ passwordHash: hash, requiresReset: 1 }).where(eq(parents.id, id));
        targetName = existing.fullName;
      } else {
        return res.status(400).json({ error: 'Unsupported role for district password reset.' });
      }

      await logDistrictAdminAction(
        ctx,
        'District Password Reset',
        role,
        id,
        targetName,
        'Temporary password set to 123456'
      );
      res.json({ success: true, message: `${targetName} password reset to 123456.` });
    } catch (err) {
      sendServerError(res, 'District admin password reset failed:', err);
    }
  }
);

districtAdminRouter.delete('/users/:role/:id', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid user ID.' });

    const districtSchools = await getDistrictSchools(ctx.district, true);
    const schoolIds = new Set(districtSchools.map((s) => s.id));
    let targetName = `User #${id}`;

    if (role === 'teacher') {
      const [existing] = await db.select().from(teachers).where(eq(teachers.id, id)).limit(1);
      if (!existing || !schoolIds.has(existing.schoolId)) {
        return res.status(404).json({ error: 'Teacher not found in your district.' });
      }
      await revokeEntitySessions('teacher', id);
      await db.delete(teachers).where(eq(teachers.id, id));
      targetName = existing.fullName;
    } else if (role === 'parent') {
      const [existing] = await db.select().from(parents).where(eq(parents.id, id)).limit(1);
      if (!existing || !schoolIds.has(existing.schoolId)) {
        return res.status(404).json({ error: 'Parent not found in your district.' });
      }
      await revokeEntitySessions('parent', id);
      await db.delete(parents).where(eq(parents.id, id));
      targetName = existing.fullName;
    } else if (role === 'student') {
      const [existing] = await db.select().from(students).where(eq(students.id, id)).limit(1);
      if (!existing || !schoolIds.has(existing.schoolId)) {
        return res.status(404).json({ error: 'Student not found in your district.' });
      }
      await revokeEntitySessions('student', id);
      await db.delete(students).where(eq(students.id, id));
      targetName = existing.fullName;
    } else {
      return res.status(400).json({ error: 'Unsupported user role for removal.' });
    }

    await logDistrictAdminAction(ctx, 'Remove District Account', role, id, targetName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'District admin delete user failed:', err);
  }
});

// 6. District Result Comparison Analysis (2025-2026 & Term-by-Gender)
districtAdminRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;

  try {
    const districtSchools = await getDistrictSchools(ctx.district, true);
    const schoolOptions = districtSchools.map((s) => ({ id: s.id, schoolName: s.schoolName }));

    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const validSchoolId =
      selectedSchoolId && schoolOptions.some((s) => s.id === selectedSchoolId)
        ? selectedSchoolId
        : null;

    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId
        ? schoolOptions.find((s) => s.id === validSchoolId)?.schoolName || `${ctx.district} District`
        : `${ctx.district} District Schools`,
      schoolIds: schoolOptions.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear: String(req.query.academicYear ?? '').trim() || undefined,
      gradeLevel: String(req.query.gradeLevel ?? '').trim() || undefined,
      assessmentType: String(req.query.assessmentType ?? 'Consolidated').trim(),
      schoolOptions,
    });

    res.json(comparison);
  } catch (err) {
    sendServerError(res, 'District admin result comparison failed:', err);
  }
});
