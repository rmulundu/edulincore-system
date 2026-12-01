import bcrypt from 'bcryptjs';
import { and, asc, count, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/index.ts';
import {
  adminAuditLogs,
  admins,
  debsOfficers,
  demoVersionRequests,
  districtAdmins,
  headteachers,
  marks,
  parents,
  peoOfficers,
  pricingPlans,
  schoolIt,
  schoolPayments,
  schoolPaymentSubmissions,
  schools,
  students,
  subjects,
  teachers,
  users,
} from '../db/schema.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { buildResultComparisonAnalysis } from '../services/analyticsService.ts';
import { parsePositiveInt, requireRole, sendServerError } from './helpers.ts';

export const adminRouter = Router();

async function getAdminActorName(req: AuthRequest): Promise<{ id: number | null; name: string }> {
  const entityId = req.dbUser?.linkedEntityId ?? null;
  if (entityId) {
    const [row] = await db
      .select({ id: admins.id, fullName: admins.fullName })
      .from(admins)
      .where(eq(admins.id, entityId))
      .limit(1);
    if (row) return { id: row.id, name: row.fullName };
  }
  return { id: entityId, name: req.dbUser?.displayName || req.dbUser?.email || 'Super Admin' };
}

async function logAdminAction(
  req: AuthRequest,
  action: string,
  targetType: string,
  targetId: number | null,
  targetName: string | null,
  details?: string | null
) {
  const actor = await getAdminActorName(req);
  await db.insert(adminAuditLogs).values({
    adminId: actor.id,
    adminName: actor.name,
    actorRole: 'admin',
    action,
    targetType,
    targetId,
    targetName,
    details: details ?? null,
  });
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

interface ComplianceCheckResult {
  schoolId: number;
  schoolName: string;
  schoolCode: string | null;
  schoolLevel: string;
  district: string | null;
  isSuspended: number;
  suspensionReason: string | null;
  complianceStatus: string;
  complianceNotes: string | null;
  lastCheckedAt: Date | null;
  recommendedStatus: 'compliant' | 'warning' | 'non_compliant';
  outstandingBalance: number;
  pendingSubmissions: number;
  headteachersCount: number;
  schoolItCount: number;
  teachersCount: number;
  studentsCount: number;
  subjectsCount: number;
  marksCount: number;
  pendingResetsCount: number;
  gradeSetupDone: boolean;
  issues: Array<{ severity: 'critical' | 'warning'; area: string; message: string }>;
}

async function evaluateSchoolsCompliance(targetSchoolId?: number): Promise<ComplianceCheckResult[]> {
  const schoolQuery = targetSchoolId
    ? db
        .select()
        .from(schools)
        .where(and(eq(schools.isDeleted, 0), eq(schools.id, targetSchoolId)))
    : db.select().from(schools).where(eq(schools.isDeleted, 0)).orderBy(asc(schools.schoolName));

  const [
    schoolRows,
    allPayments,
    allSubs,
    allHt,
    allIt,
    allTeachers,
    allStudents,
    allParents,
    allSubjects,
    allMarks,
  ] = await Promise.all([
    schoolQuery,
    db.select().from(schoolPayments),
    db.select().from(schoolPaymentSubmissions),
    db.select().from(headteachers),
    db.select().from(schoolIt),
    db.select().from(teachers),
    db.select().from(students),
    db.select().from(parents),
    db.select().from(subjects),
    db.select({ id: marks.id, schoolId: marks.schoolId }).from(marks),
  ]);

  return schoolRows.map((s) => {
    const sp = allPayments.filter((p) => p.schoolId === s.id);
    const totalDue = sp.reduce((acc, p) => acc + Number(p.amountDue || 0), 0);
    const totalPaid = sp.reduce((acc, p) => acc + Number(p.amountPaid || 0), 0);
    const outstandingBalance = Math.max(0, totalDue - totalPaid);
    const pendingSubmissions = allSubs.filter(
      (sub) => sub.schoolId === s.id && sub.verificationStatus === 'pending'
    ).length;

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

    if (outstandingBalance > 0) {
      issues.push({
        severity: 'critical',
        area: 'Billing',
        message: `Outstanding platform balance of ZMW ${outstandingBalance.toLocaleString()}`,
      });
    }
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
        message: 'No School IT Officer account provisioned',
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
        area: 'Security',
        message: `${pendingResetsCount} staff/parent account(s) pending password reset`,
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
      outstandingBalance,
      pendingSubmissions,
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

adminRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const [
      allSchools,
      allPayments,
      allSubmissions,
      recentLogs,
      [{ value: adminsCount }],
      [{ value: districtAdminsCount }],
      [{ value: peoCount }],
      [{ value: debsCount }],
    ] = await Promise.all([
      db.select().from(schools).orderBy(asc(schools.schoolName)),
      db.select().from(schoolPayments),
      db.select().from(schoolPaymentSubmissions).orderBy(desc(schoolPaymentSubmissions.submittedAt)),
      db.select().from(adminAuditLogs).orderBy(desc(adminAuditLogs.createdAt)).limit(15),
      db.select({ value: count() }).from(admins),
      db.select({ value: count() }).from(districtAdmins),
      db.select({ value: count() }).from(peoOfficers),
      db.select({ value: count() }).from(debsOfficers),
    ]);

    const liveSchools = allSchools.filter((s) => s.isDeleted === 0);
    const liveSchoolIds = liveSchools.map((s) => s.id);
    const liveSchoolIdSet = new Set(liveSchoolIds);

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
    ] = liveSchoolIds.length
      ? await Promise.all([
          db.select({ value: count() }).from(teachers).where(inArray(teachers.schoolId, liveSchoolIds)),
          db.select({ value: count() }).from(students).where(inArray(students.schoolId, liveSchoolIds)),
          db.select({ value: count() }).from(parents).where(inArray(parents.schoolId, liveSchoolIds)),
          db
            .select({ value: count() })
            .from(headteachers)
            .where(inArray(headteachers.schoolId, liveSchoolIds)),
          db.select({ value: count() }).from(schoolIt).where(inArray(schoolIt.schoolId, liveSchoolIds)),
          db
            .select({ value: count() })
            .from(headteachers)
            .where(
              and(
                inArray(headteachers.schoolId, liveSchoolIds),
                or(eq(headteachers.requiresReset, 1), eq(headteachers.mustChangePassword, 1))
              )
            ),
          db
            .select({ value: count() })
            .from(schoolIt)
            .where(
              and(
                inArray(schoolIt.schoolId, liveSchoolIds),
                or(eq(schoolIt.requiresReset, 1), eq(schoolIt.forcePasswordChange, 1))
              )
            ),
          db
            .select({ value: count() })
            .from(teachers)
            .where(and(inArray(teachers.schoolId, liveSchoolIds), eq(teachers.requiresReset, 1))),
          db
            .select({ value: count() })
            .from(parents)
            .where(and(inArray(parents.schoolId, liveSchoolIds), eq(parents.requiresReset, 1))),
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

    const activeSchools = liveSchools.filter((s) => s.isSuspended === 0).length;
    const suspendedSchools = liveSchools.filter((s) => s.isSuspended === 1).length;
    const removedSchools = allSchools.filter((s) => s.isDeleted === 1).length;
    const nonCompliantSchools = liveSchools.filter(
      (s) => s.complianceStatus === 'non_compliant'
    ).length;
    const warningSchools = liveSchools.filter((s) => s.complianceStatus === 'warning').length;

    const livePayments = allPayments.filter((p) => liveSchoolIdSet.has(p.schoolId));
    const totalDue = livePayments.reduce((acc, p) => acc + Number(p.amountDue || 0), 0);
    const totalPaid = livePayments.reduce((acc, p) => acc + Number(p.amountPaid || 0), 0);
    const pendingSubmissions = allSubmissions.filter(
      (s) => s.verificationStatus === 'pending' && liveSchoolIdSet.has(s.schoolId)
    );

    const schoolMap = new Map(allSchools.map((s) => [s.id, s.schoolName]));
    const enrichedSubmissions = allSubmissions.slice(0, 20).map((sub) => ({
      ...sub,
      schoolName: schoolMap.get(sub.schoolId) ?? 'Unknown School',
    }));

    res.json({
      stats: {
        activeSchools,
        suspendedSchools,
        removedSchools,
        nonCompliantSchools,
        warningSchools,
        totalSchools: liveSchools.length,
        totalDue,
        totalPaid,
        outstandingBalance: Math.max(0, totalDue - totalPaid),
        pendingSubmissionsCount: pendingSubmissions.length,
        teachersCount: Number(teachersCount),
        studentsCount: Number(studentsCount),
        parentsCount: Number(parentsCount),
        headteachersCount: Number(headteachersCount),
        schoolItCount: Number(schoolItCount),
        adminsCount: Number(adminsCount),
        districtAdminsCount: Number(districtAdminsCount),
        peoCount: Number(peoCount),
        debsCount: Number(debsCount),
        pendingResets: Number(htResets) + Number(itResets) + Number(tResets) + Number(pResets),
      },
      submissions: enrichedSubmissions,
      recentLogs,
    });
  } catch (err) {
    sendServerError(res, 'Admin dashboard failed:', err);
  }
});

adminRouter.get('/schools', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const [plans, allSchools, paymentRows, submissionRows, allHt, allIt, allTeachers, allStudents] =
      await Promise.all([
        db.select().from(pricingPlans).orderBy(asc(pricingPlans.sortOrder)),
        db.select().from(schools).orderBy(asc(schools.schoolName)),
        db.select().from(schoolPayments).orderBy(desc(schoolPayments.id)),
        db.select().from(schoolPaymentSubmissions),
        db.select({ id: headteachers.id, schoolId: headteachers.schoolId }).from(headteachers),
        db.select({ id: schoolIt.id, schoolId: schoolIt.schoolId }).from(schoolIt),
        db.select({ id: teachers.id, schoolId: teachers.schoolId }).from(teachers),
        db.select({ id: students.id, schoolId: students.schoolId }).from(students),
      ]);

    const planMap = new Map(plans.map((p) => [p.id, p]));

    const enrichSchool = (s: typeof allSchools[number]) => {
      const sp = paymentRows.filter((p) => p.schoolId === s.id);
      const subs = submissionRows.filter(
        (sub) => sub.schoolId === s.id && sub.verificationStatus === 'pending'
      );
      return {
        ...s,
        pricingPlan: s.pricingPlanId ? planMap.get(s.pricingPlanId) ?? null : null,
        amountDue: sp.reduce((sum, p) => sum + Number(p.amountDue || 0), 0),
        amountPaid: sp.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0),
        paymentCount: sp.length,
        pendingSubmissions: subs.length,
        headteachersCount: allHt.filter((h) => h.schoolId === s.id).length,
        schoolItCount: allIt.filter((i) => i.schoolId === s.id).length,
        teachersCount: allTeachers.filter((t) => t.schoolId === s.id).length,
        studentsCount: allStudents.filter((st) => st.schoolId === s.id).length,
      };
    };

    const enrichedActive = allSchools.filter((s) => s.isDeleted === 0).map(enrichSchool);
    const archivedSchools = allSchools.filter((s) => s.isDeleted === 1).map(enrichSchool);

    res.json({
      schools: enrichedActive,
      archivedSchools,
      pricingPlans: plans,
      payments: paymentRows,
    });
  } catch (err) {
    sendServerError(res, 'Admin schools fetch failed:', err);
  }
});

adminRouter.post('/schools', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolName = String(req.body?.schoolName ?? '').trim();
    const schoolCode = String(req.body?.schoolCode ?? '').trim() || null;
    const schoolLevel = String(req.body?.schoolLevel ?? 'secondary').trim();
    const pricingPlanId = Number(req.body?.pricingPlanId || 0);
    const district = String(req.body?.district ?? '').trim() || null;
    const province = String(req.body?.province ?? '').trim() || null;
    const complianceStatus = String(req.body?.complianceStatus ?? 'compliant').trim();
    const complianceNotes = String(req.body?.complianceNotes ?? '').trim() || null;

    if (!schoolName || !pricingPlanId) {
      return res.status(400).json({ error: 'School name and pricing plan are required.' });
    }
    if (!['primary', 'secondary', 'both', 'combined'].includes(schoolLevel)) {
      return res.status(400).json({ error: 'Invalid school level.' });
    }

    const [created] = await db
      .insert(schools)
      .values({
        schoolName,
        schoolCode,
        schoolLevel,
        pricingPlanId,
        district,
        province,
        complianceStatus: ['compliant', 'warning', 'non_compliant'].includes(complianceStatus)
          ? complianceStatus
          : 'compliant',
        complianceNotes,
      })
      .returning();

    await logAdminAction(
      req,
      'Create School',
      'school',
      created.id,
      created.schoolName,
      `Level: ${schoolLevel}, District: ${district || 'N/A'}`
    );

    res.status(201).json({ school: created });
  } catch (err) {
    sendServerError(res, 'Create school failed:', err);
  }
});

adminRouter.put('/schools/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });
    const schoolName = String(req.body?.schoolName ?? '').trim();
    const schoolCode = String(req.body?.schoolCode ?? '').trim() || null;
    const schoolLevel = String(req.body?.schoolLevel ?? 'secondary').trim();
    const pricingPlanId = Number(req.body?.pricingPlanId || 0);
    const district = String(req.body?.district ?? '').trim() || null;
    const province = String(req.body?.province ?? '').trim() || null;
    const complianceStatus = String(req.body?.complianceStatus ?? '').trim();
    const complianceNotes = String(req.body?.complianceNotes ?? '').trim() || null;

    if (!schoolName) {
      return res.status(400).json({ error: 'School name is required.' });
    }

    const [existing] = await db
      .select()
      .from(schools)
      .where(and(eq(schools.id, id), eq(schools.isDeleted, 0)))
      .limit(1);
    if (!existing) {
      return res.status(404).json({ error: 'School not found.' });
    }

    const [updated] = await db
      .update(schools)
      .set({
        schoolName,
        schoolCode,
        schoolLevel,
        pricingPlanId: pricingPlanId || null,
        district,
        province,
        complianceStatus: ['compliant', 'warning', 'non_compliant'].includes(complianceStatus)
          ? complianceStatus
          : existing.complianceStatus,
        complianceNotes,
      })
      .where(eq(schools.id, id))
      .returning();

    await logAdminAction(
      req,
      'Update School',
      'school',
      updated.id,
      updated.schoolName,
      `Updated details (Level: ${updated.schoolLevel}, Compliance: ${updated.complianceStatus})`
    );

    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, 'Update school failed:', err);
  }
});

adminRouter.post('/schools/:id/suspend', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });
    const reason =
      String(req.body?.reason ?? '').trim() || 'Non-compliance / Administrative suspension';
    const [updated] = await db
      .update(schools)
      .set({
        isSuspended: 1,
        suspensionReason: reason,
        suspendedAt: new Date(),
        complianceStatus: 'non_compliant',
        complianceNotes: reason,
      })
      .where(eq(schools.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'School not found.' });

    await revokeSchoolSessions(id);
    await logAdminAction(req, 'Suspend School', 'school', id, updated.schoolName, reason);

    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, 'Suspend school failed:', err);
  }
});

adminRouter.post('/schools/:id/activate', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });
    const [updated] = await db
      .update(schools)
      .set({
        isSuspended: 0,
        suspensionReason: null,
        suspendedAt: null,
        complianceStatus: 'compliant',
        complianceNotes: 'Cleared by Super Admin',
      })
      .where(eq(schools.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'School not found.' });

    await logAdminAction(
      req,
      'Activate School',
      'school',
      id,
      updated.schoolName,
      'Suspension lifted & marked compliant'
    );

    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, 'Activate school failed:', err);
  }
});

adminRouter.post('/schools/:id/restore', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });
    const [updated] = await db
      .update(schools)
      .set({
        isDeleted: 0,
        isSuspended: 0,
        suspensionReason: null,
        suspendedAt: null,
      })
      .where(eq(schools.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'School not found.' });

    await logAdminAction(
      req,
      'Restore School',
      'school',
      id,
      updated.schoolName,
      'Restored from archive to active registry'
    );

    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, 'Restore school failed:', err);
  }
});

adminRouter.delete('/schools/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid school ID.' });
    const mode = String(req.query.mode ?? req.body?.mode ?? 'remove').trim();
    const [existing] = await db.select().from(schools).where(eq(schools.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'School not found.' });

    await revokeSchoolSessions(id);

    if (mode === 'permanent') {
      await db.delete(schools).where(eq(schools.id, id));
      await logAdminAction(
        req,
        'Permanently Delete School',
        'school',
        id,
        existing.schoolName,
        'Hard-deleted school and cascaded all records'
      );
      return res.json({ success: true, mode: 'permanent' });
    }

    await db
      .update(schools)
      .set({
        isDeleted: 1,
        isSuspended: 0,
        complianceStatus: 'non_compliant',
        complianceNotes: existing.complianceNotes || 'Removed from active registry',
      })
      .where(eq(schools.id, id));

    await logAdminAction(
      req,
      'Remove School',
      'school',
      id,
      existing.schoolName,
      'Moved to removed/archived institutions and revoked access'
    );

    res.json({ success: true, mode: 'remove' });
  } catch (err) {
    sendServerError(res, 'Remove/Delete school failed:', err);
  }
});

// Compliance & System Checks
adminRouter.get('/compliance', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const checks = await evaluateSchoolsCompliance();
    res.json({ checks });
  } catch (err) {
    sendServerError(res, 'Compliance audit fetch failed:', err);
  }
});

adminRouter.post('/compliance/run', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    let targetSchoolId: number | undefined;
    if (req.body?.schoolId !== undefined && req.body?.schoolId !== null && req.body?.schoolId !== '') {
      const parsedId = parsePositiveInt(req.body.schoolId);
      if (!parsedId) {
        return res.status(400).json({ error: 'Invalid school ID provided.' });
      }
      targetSchoolId = parsedId;
    }
    const autoSuspendNonCompliant = Boolean(req.body?.autoSuspendNonCompliant);
    const checks = await evaluateSchoolsCompliance(targetSchoolId);
    const now = new Date();

    let suspendedCount = 0;
    for (const c of checks) {
      const notes =
        c.issues.length > 0
          ? c.issues.map((i) => `${i.area}: ${i.message}`).join('; ')
          : 'All compliance checks passed';

      const shouldSuspend =
        autoSuspendNonCompliant && c.recommendedStatus === 'non_compliant' && c.isSuspended === 0;

      await db
        .update(schools)
        .set({
          complianceStatus: c.recommendedStatus,
          complianceNotes: notes,
          lastCheckedAt: now,
          ...(shouldSuspend
            ? {
                isSuspended: 1,
                suspensionReason: `Automated compliance suspension: ${notes}`,
                suspendedAt: now,
              }
            : {}),
        })
        .where(eq(schools.id, c.schoolId));

      if (shouldSuspend) {
        await revokeSchoolSessions(c.schoolId);
        suspendedCount++;
      }
    }

    await logAdminAction(
      req,
      autoSuspendNonCompliant ? 'Run Compliance Check & Enforce' : 'Run Compliance Check',
      'compliance',
      targetSchoolId ?? null,
      targetSchoolId ? checks[0]?.schoolName ?? 'Single School' : 'All Active Schools',
      `Checked ${checks.length} institution(s). Auto-suspended: ${suspendedCount}.`
    );

    const updatedChecks = await evaluateSchoolsCompliance(targetSchoolId);
    res.json({ checks: updatedChecks, suspendedCount });
  } catch (err) {
    sendServerError(res, 'Run compliance check failed:', err);
  }
});

adminRouter.post('/compliance/enforce', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolIds = Array.isArray(req.body?.schoolIds)
      ? req.body.schoolIds.map((x: unknown) => Number(x)).filter((n: number) => n > 0)
      : [];
    const command = String(req.body?.command ?? '').trim();
    const reason =
      String(req.body?.reason ?? '').trim() || 'Non-compliant institution enforcement';

    if (schoolIds.length === 0 || !['suspend', 'remove', 'delete', 'clear'].includes(command)) {
      return res.status(400).json({ error: 'Valid schoolIds and enforcement command required.' });
    }

    const targets = await db.select().from(schools).where(inArray(schools.id, schoolIds));
    for (const s of targets) {
      if (command === 'suspend') {
        await db
          .update(schools)
          .set({
            isSuspended: 1,
            suspensionReason: reason,
            suspendedAt: new Date(),
            complianceStatus: 'non_compliant',
            complianceNotes: reason,
          })
          .where(eq(schools.id, s.id));
        await revokeSchoolSessions(s.id);
      } else if (command === 'remove') {
        await revokeSchoolSessions(s.id);
        await db
          .update(schools)
          .set({
            isDeleted: 1,
            isSuspended: 0,
            complianceStatus: 'non_compliant',
            complianceNotes: reason,
          })
          .where(eq(schools.id, s.id));
      } else if (command === 'delete') {
        await revokeSchoolSessions(s.id);
        await db.delete(schools).where(eq(schools.id, s.id));
      } else if (command === 'clear') {
        await db
          .update(schools)
          .set({
            isSuspended: 0,
            suspensionReason: null,
            suspendedAt: null,
            complianceStatus: 'compliant',
            complianceNotes: 'Cleared by Super Admin',
          })
          .where(eq(schools.id, s.id));
      }

      await logAdminAction(
        req,
        `Compliance Enforce (${command.toUpperCase()})`,
        'school',
        s.id,
        s.schoolName,
        reason
      );
    }

    res.json({ success: true, affected: targets.length });
  } catch (err) {
    sendServerError(res, 'Compliance enforcement failed:', err);
  }
});

// Pricing Plans CRUD
adminRouter.post('/pricing-plans', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const planName = String(req.body?.planName ?? '').trim();
    const planCode = String(req.body?.planCode ?? '').trim().toUpperCase();
    const price = Number(req.body?.price ?? 0);
    const billingPeriod = String(req.body?.billingPeriod ?? 'term').trim();
    const description = String(req.body?.description ?? '').trim() || null;

    if (!planName || !planCode || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ error: 'Plan name, code, and valid price are required.' });
    }
    const [created] = await db
      .insert(pricingPlans)
      .values({ planName, planCode, price, billingPeriod, description })
      .returning();
    await logAdminAction(req, 'Create Pricing Plan', 'plan', created.id, created.planName, `ZMW ${price}`);
    res.status(201).json({ plan: created });
  } catch (err) {
    sendServerError(res, 'Create pricing plan failed:', err);
  }
});

adminRouter.put('/pricing-plans/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid pricing plan ID.' });
    const planName = String(req.body?.planName ?? '').trim();
    const planCode = String(req.body?.planCode ?? '').trim().toUpperCase();
    const price = Number(req.body?.price ?? 0);
    const billingPeriod = String(req.body?.billingPeriod ?? 'term').trim();
    const description = String(req.body?.description ?? '').trim() || null;
    const isActive = req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : 1;

    if (!planName || !planCode || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ error: 'Plan name, code, and valid price are required.' });
    }

    const [updated] = await db
      .update(pricingPlans)
      .set({ planName, planCode, price, billingPeriod, description, isActive })
      .where(eq(pricingPlans.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Pricing plan not found.' });

    await logAdminAction(
      req,
      'Update Pricing Plan',
      'plan',
      updated.id,
      updated.planName,
      `ZMW ${price} / ${billingPeriod}, Active: ${isActive === 1 ? 'Yes' : 'No'}`
    );

    res.json({ plan: updated });
  } catch (err) {
    sendServerError(res, 'Update pricing plan failed:', err);
  }
});

adminRouter.delete('/pricing-plans/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid pricing plan ID.' });
    const [{ value: inUse }] = await db
      .select({ value: count() })
      .from(schools)
      .where(eq(schools.pricingPlanId, id));
    if (Number(inUse) > 0) {
      return res
        .status(400)
        .json({ error: 'Cannot delete plan assigned to existing schools. Deactivate it instead.' });
    }
    const [deleted] = await db.delete(pricingPlans).where(eq(pricingPlans.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Pricing plan not found.' });
    await logAdminAction(req, 'Delete Pricing Plan', 'plan', id, deleted.planName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete pricing plan failed:', err);
  }
});

// Invoices / School Payments CRUD
adminRouter.post('/payments', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const billingPeriod = String(req.body?.billingPeriod ?? '').trim();
    const academicYear = String(req.body?.academicYear ?? '').trim();
    const termName = String(req.body?.termName ?? '').trim() || null;
    const amountDue = Number(req.body?.amountDue ?? 0);
    const amountPaid = Number(req.body?.amountPaid ?? 0);
    const paymentStatus = String(req.body?.paymentStatus ?? 'pending').trim();
    const paymentMethod = String(req.body?.paymentMethod ?? '').trim() || null;
    const paymentReference = String(req.body?.paymentReference ?? '').trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? '').trim() || null;
    const notes = String(req.body?.notes ?? '').trim() || null;

    if (!Number.isFinite(amountDue) || amountDue < 0 || !Number.isFinite(amountPaid) || amountPaid < 0) {
      return res.status(400).json({ error: 'Valid non-negative invoice amounts are required.' });
    }
    if (!['pending', 'partial', 'paid'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }

    if (!Number.isFinite(amountDue) || amountDue < 0 || !Number.isFinite(amountPaid) || amountPaid < 0) {
      return res.status(400).json({ error: 'Valid non-negative invoice amounts are required.' });
    }
    if (!['pending', 'partial', 'paid'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }

    if (
      !schoolId ||
      !billingPeriod ||
      !academicYear ||
      !Number.isFinite(amountDue) ||
      amountDue < 0 ||
      !Number.isFinite(amountPaid) ||
      amountPaid < 0
    ) {
      return res.status(400).json({
        error: 'Valid school, billing period, academic year, and non-negative amounts are required.',
      });
    }
    if (!['pending', 'partial', 'paid'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }
    const [targetSchool] = await db
      .select({ id: schools.id })
      .from(schools)
      .where(and(eq(schools.id, schoolId), eq(schools.isDeleted, 0)))
      .limit(1);
    if (!targetSchool) {
      return res.status(404).json({ error: 'Selected school was not found.' });
    }

    const [created] = await db
      .insert(schoolPayments)
      .values({
        schoolId,
        billingPeriod,
        academicYear,
        termName,
        amountDue,
        amountPaid,
        paymentStatus,
        paymentDate,
        paymentMethod,
        paymentReference,
        notes,
      })
      .returning();

    await logAdminAction(
      req,
      'Create School Invoice',
      'payment',
      created.id,
      `${billingPeriod} (${academicYear})`,
      `School #${schoolId} · Due: ZMW ${amountDue}, Paid: ZMW ${amountPaid}`
    );

    res.status(201).json({ payment: created });
  } catch (err) {
    sendServerError(res, 'Record payment failed:', err);
  }
});

adminRouter.put('/payments/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid invoice ID.' });
    const amountDue = Number(req.body?.amountDue ?? 0);
    const amountPaid = Number(req.body?.amountPaid ?? 0);
    const paymentStatus = String(req.body?.paymentStatus ?? 'pending').trim();
    const paymentMethod = String(req.body?.paymentMethod ?? '').trim() || null;
    const paymentReference = String(req.body?.paymentReference ?? '').trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? '').trim() || null;
    const notes = String(req.body?.notes ?? '').trim() || null;

    const [updated] = await db
      .update(schoolPayments)
      .set({
        amountDue,
        amountPaid,
        paymentStatus,
        paymentMethod,
        paymentReference,
        paymentDate,
        notes,
        updatedAt: new Date(),
      })
      .where(eq(schoolPayments.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Invoice record not found.' });

    await logAdminAction(
      req,
      'Update Invoice',
      'payment',
      id,
      `${updated.billingPeriod} (${updated.academicYear})`,
      `Status: ${paymentStatus}, Paid: ZMW ${amountPaid}/${amountDue}`
    );
    res.json({ payment: updated });
  } catch (err) {
    sendServerError(res, 'Update invoice failed:', err);
  }
});

adminRouter.delete('/payments/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid invoice ID.' });
    const [deleted] = await db
      .delete(schoolPayments)
      .where(eq(schoolPayments.id, id))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Invoice record not found.' });
    await logAdminAction(
      req,
      'Delete Invoice',
      'payment',
      id,
      `${deleted.billingPeriod} (${deleted.academicYear})`,
      null
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete invoice failed:', err);
  }
});

adminRouter.post('/payment-submissions/:id/verify', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid submission ID.' });
    const status = String(req.body?.status ?? '').trim();
    const notes = String(req.body?.notes ?? '').trim() || null;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid verification status.' });
    }

    const [sub] = await db
      .select()
      .from(schoolPaymentSubmissions)
      .where(eq(schoolPaymentSubmissions.id, id))
      .limit(1);
    if (!sub) return res.status(404).json({ error: 'Submission not found.' });

    await db
      .update(schoolPaymentSubmissions)
      .set({ verificationStatus: status, verificationNotes: notes })
      .where(eq(schoolPaymentSubmissions.id, id));

    if (status === 'approved' && sub.schoolPaymentId) {
      const [invoice] = await db
        .select()
        .from(schoolPayments)
        .where(eq(schoolPayments.id, sub.schoolPaymentId))
        .limit(1);
      if (invoice) {
        const newPaid = Number(invoice.amountPaid || 0) + Number(sub.amount || 0);
        const newStatus = newPaid >= Number(invoice.amountDue || 0) ? 'paid' : 'partial';
        await db
          .update(schoolPayments)
          .set({
            amountPaid: newPaid,
            paymentStatus: newStatus,
            paymentDate: sub.paymentDate || new Date().toISOString().slice(0, 10),
            paymentReference: sub.transactionReference,
            updatedAt: new Date(),
          })
          .where(eq(schoolPayments.id, invoice.id));
      }
    }

    await logAdminAction(
      req,
      `Verify Payment (${status.toUpperCase()})`,
      'payment',
      id,
      sub.transactionReference,
      `Amount: ZMW ${sub.amount}`
    );

    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Verify submission failed:', err);
  }
});

// Headteachers Administration (List, Create, Edit, Reset Password, Delete)
adminRouter.get('/headteachers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolRows = await db
      .select()
      .from(schools)
      .where(eq(schools.isDeleted, 0))
      .orderBy(asc(schools.schoolName));
    const schoolMap = new Map(schoolRows.map((s) => [s.id, s.schoolName]));
    const liveIds = schoolRows.map((s) => s.id);
    const rows = liveIds.length
      ? await db
          .select()
          .from(headteachers)
          .where(inArray(headteachers.schoolId, liveIds))
          .orderBy(asc(headteachers.fullName))
      : [];
    res.json({
      headteachers: rows.map((h) => ({
        id: h.id,
        schoolId: h.schoolId,
        schoolName: schoolMap.get(h.schoolId) ?? 'Unknown',
        fullName: h.fullName,
        email: h.email,
        phoneNumber: h.phoneNumber,
        gender: h.gender,
        requiresReset: h.requiresReset,
        mustChangePassword: h.mustChangePassword,
        createdAt: h.createdAt,
      })),
      schools: schoolRows,
    });
  } catch (err) {
    sendServerError(res, 'Admin headteachers fetch failed:', err);
  }
});

adminRouter.post('/headteachers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolId = Number(req.body?.schoolId);
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const rawPassword = req.body?.password !== undefined ? String(req.body.password).trim() : '';
    const password = rawPassword || '123456';
    const requiresReset = req.body?.requiresReset ? 1 : 0;

    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'School, full name, phone number, and password (min 6 chars) required.' });
    }
    const [targetSchool] = await db
      .select({ id: schools.id })
      .from(schools)
      .where(and(eq(schools.id, schoolId), eq(schools.isDeleted, 0)))
      .limit(1);
    if (!targetSchool) return res.status(404).json({ error: 'Selected school was not found.' });

    const [dup] = await db
      .select({ id: headteachers.id })
      .from(headteachers)
      .where(
        and(
          eq(headteachers.schoolId, schoolId),
          email
            ? or(eq(headteachers.phoneNumber, phoneNumber), ilike(headteachers.email, email))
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
    const [created] = await db
      .insert(headteachers)
      .values({
        schoolId,
        fullName,
        email,
        phoneNumber,
        gender,
        passwordHash: hash,
        requiresReset,
        mustChangePassword: requiresReset,
      })
      .returning();

    await logAdminAction(
      req,
      'Create Headteacher',
      'headteacher',
      created.id,
      created.fullName,
      `School #${schoolId} · ${phoneNumber}`
    );

    res.status(201).json({ headteacher: created });
  } catch (err) {
    sendServerError(res, 'Create headteacher failed:', err);
  }
});

adminRouter.put('/headteachers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid headteacher ID.' });
    const schoolId = Number(req.body?.schoolId);
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const password = String(req.body?.password ?? '').trim();
    const requiresReset = req.body?.requiresReset !== undefined ? (req.body.requiresReset ? 1 : 0) : undefined;

    if (!schoolId || !fullName || !phoneNumber) {
      return res.status(400).json({ error: 'School, full name, and phone number are required.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const [existing] = await db
      .select()
      .from(headteachers)
      .where(eq(headteachers.id, id))
      .limit(1);
    if (!existing) return res.status(404).json({ error: 'Headteacher not found.' });

    const [targetSchool] = await db
      .select({ id: schools.id })
      .from(schools)
      .where(and(eq(schools.id, schoolId), eq(schools.isDeleted, 0)))
      .limit(1);
    if (!targetSchool) return res.status(404).json({ error: 'Selected school was not found.' });

    const [dup] = await db
      .select({ id: headteachers.id })
      .from(headteachers)
      .where(
        and(
          eq(headteachers.schoolId, schoolId),
          ne(headteachers.id, id),
          email
            ? or(eq(headteachers.phoneNumber, phoneNumber), ilike(headteachers.email, email))
            : eq(headteachers.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'Another headteacher with this phone number or email already exists at this school.' });
    }

    const updateSet: Partial<typeof headteachers.$inferInsert> = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
    };
    if (password) {
      updateSet.passwordHash = await bcrypt.hash(password, 10);
    }
    if (requiresReset !== undefined) {
      updateSet.requiresReset = requiresReset;
      updateSet.mustChangePassword = requiresReset;
    }

    const [updated] = await db
      .update(headteachers)
      .set(updateSet)
      .where(eq(headteachers.id, id))
      .returning();

    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions('headteacher', id);
    }

    await logAdminAction(
      req,
      'Update Headteacher',
      'headteacher',
      id,
      updated.fullName,
      `School #${schoolId} · ${phoneNumber}`
    );

    res.json({ headteacher: updated });
  } catch (err) {
    sendServerError(res, 'Update headteacher failed:', err);
  }
});

adminRouter.post('/headteachers/:id/reset-password', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid headteacher ID.' });
    const hash = await bcrypt.hash('123456', 10);
    const [updated] = await db
      .update(headteachers)
      .set({ passwordHash: hash, requiresReset: 1, mustChangePassword: 1 })
      .where(eq(headteachers.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Headteacher not found.' });
    await logAdminAction(req, 'Reset Headteacher Password', 'headteacher', id, updated.fullName, null);
    res.json({ success: true, message: 'Password reset to temporary code 123456.' });
  } catch (err) {
    sendServerError(res, 'Reset headteacher password failed:', err);
  }
});

adminRouter.delete('/headteachers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid headteacher ID.' });
    await revokeEntitySessions('headteacher', id);
    const [deleted] = await db
      .delete(headteachers)
      .where(eq(headteachers.id, id))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Headteacher not found.' });
    await logAdminAction(req, 'Delete Headteacher', 'headteacher', id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete headteacher failed:', err);
  }
});

// School IT Officers Administration (List, Create, Edit, Reset Password, Delete)
adminRouter.get('/school-it', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolRows = await db
      .select()
      .from(schools)
      .where(eq(schools.isDeleted, 0))
      .orderBy(asc(schools.schoolName));
    const schoolMap = new Map(schoolRows.map((s) => [s.id, s.schoolName]));
    const liveIds = schoolRows.map((s) => s.id);
    const rows = liveIds.length
      ? await db
          .select()
          .from(schoolIt)
          .where(inArray(schoolIt.schoolId, liveIds))
          .orderBy(asc(schoolIt.fullName))
      : [];
    res.json({
      officers: rows.map((o) => ({
        id: o.id,
        schoolId: o.schoolId,
        schoolName: schoolMap.get(o.schoolId) ?? 'Unknown',
        fullName: o.fullName,
        email: o.email,
        phoneNumber: o.phoneNumber,
        gender: o.gender,
        roleType: o.roleType || 'primary',
        roleLabel: o.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT',
        forcePasswordChange: o.forcePasswordChange,
        requiresReset: o.requiresReset,
        createdAt: o.createdAt,
      })),
      schools: schoolRows,
    });
  } catch (err) {
    sendServerError(res, 'Admin school-it fetch failed:', err);
  }
});

adminRouter.post('/school-it', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolId = Number(req.body?.schoolId);
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const roleType = String(req.body?.roleType ?? 'primary').trim() === 'assistant' ? 'assistant' : 'primary';
    const password = String(req.body?.password ?? '').trim();
    const forcePasswordChange = req.body?.forcePasswordChange ? 1 : 0;

    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'School, name, phone, and password (min 6 chars) are required.' });
    }
    const [targetSchool] = await db
      .select({ id: schools.id })
      .from(schools)
      .where(and(eq(schools.id, schoolId), eq(schools.isDeleted, 0)))
      .limit(1);
    if (!targetSchool) return res.status(404).json({ error: 'Selected school was not found.' });

    const [dup] = await db
      .select({ id: schoolIt.id })
      .from(schoolIt)
      .where(
        and(
          eq(schoolIt.schoolId, schoolId),
          email
            ? or(eq(schoolIt.phoneNumber, phoneNumber), ilike(schoolIt.email, email))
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
    const [created] = await db
      .insert(schoolIt)
      .values({
        schoolId,
        fullName,
        email,
        phoneNumber,
        gender,
        roleType,
        passwordHash: hash,
        forcePasswordChange,
        requiresReset: forcePasswordChange,
      })
      .returning();

    await logAdminAction(
      req,
      'Create School IT Officer',
      'school_it',
      created.id,
      created.fullName,
      `School #${schoolId} · ${phoneNumber}`
    );

    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, 'Create School IT failed:', err);
  }
});

adminRouter.put('/school-it/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid School IT Officer ID.' });
    const schoolId = Number(req.body?.schoolId);
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const roleType = req.body?.roleType !== undefined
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

    const [existing] = await db.select().from(schoolIt).where(eq(schoolIt.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'School IT Officer not found.' });

    const [targetSchool] = await db
      .select({ id: schools.id })
      .from(schools)
      .where(and(eq(schools.id, schoolId), eq(schools.isDeleted, 0)))
      .limit(1);
    if (!targetSchool) return res.status(404).json({ error: 'Selected school was not found.' });

    const [dup] = await db
      .select({ id: schoolIt.id })
      .from(schoolIt)
      .where(
        and(
          eq(schoolIt.schoolId, schoolId),
          ne(schoolIt.id, id),
          email
            ? or(eq(schoolIt.phoneNumber, phoneNumber), ilike(schoolIt.email, email))
            : eq(schoolIt.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'Another School IT Officer with this phone number or email already exists at this school.' });
    }

    const updateSet: Partial<typeof schoolIt.$inferInsert> = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
    };
    if (roleType !== undefined) {
      updateSet.roleType = roleType;
    }
    if (password) {
      updateSet.passwordHash = await bcrypt.hash(password, 10);
    }
    if (forcePasswordChange !== undefined) {
      updateSet.forcePasswordChange = forcePasswordChange;
      updateSet.requiresReset = forcePasswordChange;
    }

    const [updated] = await db
      .update(schoolIt)
      .set(updateSet)
      .where(eq(schoolIt.id, id))
      .returning();

    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions('school_it', id);
    }

    await logAdminAction(
      req,
      'Update School IT Officer',
      'school_it',
      id,
      updated.fullName,
      `School #${schoolId} · ${phoneNumber}`
    );

    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, 'Update School IT failed:', err);
  }
});

adminRouter.post('/school-it/:id/reset-password', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid School IT Officer ID.' });
    const hash = await bcrypt.hash('123456', 10);
    const [updated] = await db
      .update(schoolIt)
      .set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 })
      .where(eq(schoolIt.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'School IT Officer not found.' });
    await logAdminAction(req, 'Reset School IT Password', 'school_it', id, updated.fullName, null);
    res.json({ success: true, message: 'Password reset to temporary code 123456.' });
  } catch (err) {
    sendServerError(res, 'Reset School IT password failed:', err);
  }
});

adminRouter.delete('/school-it/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid School IT Officer ID.' });
    await revokeEntitySessions('school_it', id);
    const [deleted] = await db.delete(schoolIt).where(eq(schoolIt.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'School IT Officer not found.' });
    await logAdminAction(req, 'Delete School IT Officer', 'school_it', id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete School IT failed:', err);
  }
});

// Directory, Pending Resets, Cross-Portal User Controls, Administrators & Audit Logs
adminRouter.get('/directory', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const schoolRows = await db.select().from(schools).where(eq(schools.isDeleted, 0));
    const schoolMap = new Map(schoolRows.map((s) => [s.id, s.schoolName]));
    const liveIds = schoolRows.map((s) => s.id);
    const [allTeachers, allStudents, allParents, allAdmins, allHt, allIt, logs] =
      await Promise.all([
        liveIds.length
          ? db
              .select()
              .from(teachers)
              .where(inArray(teachers.schoolId, liveIds))
              .orderBy(asc(teachers.fullName))
          : Promise.resolve([]),
        liveIds.length
          ? db
              .select()
              .from(students)
              .where(inArray(students.schoolId, liveIds))
              .orderBy(asc(students.fullName))
          : Promise.resolve([]),
        liveIds.length
          ? db
              .select()
              .from(parents)
              .where(inArray(parents.schoolId, liveIds))
              .orderBy(asc(parents.fullName))
          : Promise.resolve([]),
        db.select().from(admins).orderBy(asc(admins.fullName)),
        liveIds.length
          ? db
              .select()
              .from(headteachers)
              .where(inArray(headteachers.schoolId, liveIds))
              .orderBy(asc(headteachers.fullName))
          : Promise.resolve([]),
        liveIds.length
          ? db
              .select()
              .from(schoolIt)
              .where(inArray(schoolIt.schoolId, liveIds))
              .orderBy(asc(schoolIt.fullName))
          : Promise.resolve([]),
        db.select().from(adminAuditLogs).orderBy(desc(adminAuditLogs.createdAt)).limit(100),
      ]);

    const pendingResets = [
      ...allHt
        .filter((h) => h.requiresReset === 1 || h.mustChangePassword === 1)
        .map((h) => ({
          role: 'headteacher',
          id: h.id,
          fullName: h.fullName,
          identity: h.email || h.phoneNumber,
          schoolName: schoolMap.get(h.schoolId) ?? 'Unknown',
        })),
      ...allIt
        .filter((o) => o.requiresReset === 1 || o.forcePasswordChange === 1)
        .map((o) => ({
          role: 'school_it',
          id: o.id,
          fullName: o.fullName,
          identity: o.email || o.phoneNumber,
          schoolName: schoolMap.get(o.schoolId) ?? 'Unknown',
        })),
      ...allTeachers
        .filter((t) => t.requiresReset === 1)
        .map((t) => ({
          role: 'teacher',
          id: t.id,
          fullName: t.fullName,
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
      teachers: allTeachers.map((t) => ({
        id: t.id,
        schoolId: t.schoolId,
        fullName: t.fullName,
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
        fullName: s.fullName,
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
      admins: allAdmins.map((a) => ({
        id: a.id,
        fullName: a.fullName,
        email: a.email,
        phoneNumber: a.phoneNumber,
        roleLabel: a.roleLabel,
        requiresReset: a.requiresReset,
        createdAt: a.createdAt,
      })),
      pendingResets,
      auditLogs: logs,
    });
  } catch (err) {
    sendServerError(res, 'Admin directory fetch failed:', err);
  }
});

adminRouter.post('/administrators', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const roleLabel = String(req.body?.roleLabel ?? 'Super Admin').trim();
    const password = String(req.body?.password ?? '').trim();
    if (!fullName || !email || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Name, email, and password (min 6 chars) required.' });
    }
    const [existingAdmin] = await db
      .select({ id: admins.id })
      .from(admins)
      .where(ilike(admins.email, email))
      .limit(1);
    if (existingAdmin) {
      return res.status(409).json({ error: 'A Super Admin with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db
      .insert(admins)
      .values({ fullName, email, phoneNumber, roleLabel, passwordHash })
      .returning();
    await logAdminAction(req, 'Create Super Admin', 'admin', created.id, created.fullName, email);
    res.status(201).json({
      admin: {
        id: created.id,
        fullName: created.fullName,
        email: created.email,
        roleLabel: created.roleLabel,
      },
    });
  } catch (err) {
    sendServerError(res, 'Create admin failed:', err);
  }
});

adminRouter.put('/administrators/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid Super Admin ID.' });
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const roleLabel = String(req.body?.roleLabel ?? 'Super Admin').trim();
    const password = String(req.body?.password ?? '').trim();

    if (!fullName || !email) {
      return res.status(400).json({ error: 'Full name and email are required.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const [dupAdmin] = await db
      .select({ id: admins.id })
      .from(admins)
      .where(and(ilike(admins.email, email), ne(admins.id, id)))
      .limit(1);
    if (dupAdmin) {
      return res.status(409).json({ error: 'Another administrator with this email already exists.' });
    }

    const updateSet: Partial<typeof admins.$inferInsert> = {
      fullName,
      email,
      phoneNumber,
      roleLabel,
    };
    if (password) {
      updateSet.passwordHash = await bcrypt.hash(password, 10);
    }

    const [updated] = await db
      .update(admins)
      .set(updateSet)
      .where(eq(admins.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Administrator not found.' });

    await logAdminAction(req, 'Update Administrator', 'admin', id, updated.fullName, email);
    res.json({
      admin: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        phoneNumber: updated.phoneNumber,
        roleLabel: updated.roleLabel,
      },
    });
  } catch (err) {
    sendServerError(res, 'Update admin failed:', err);
  }
});

adminRouter.delete('/administrators/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid administrator ID.' });
    if (req.dbUser?.linkedEntityId === id) {
      return res.status(400).json({ error: 'You cannot delete your own active administrator account.' });
    }
    const [{ value: totalAdmins }] = await db.select({ value: count() }).from(admins);
    if (Number(totalAdmins) <= 1) {
      return res.status(400).json({ error: 'At least one system administrator must remain.' });
    }
    await revokeEntitySessions('admin', id);
    const [deleted] = await db.delete(admins).where(eq(admins.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Administrator not found.' });
    await logAdminAction(req, 'Delete Administrator', 'admin', id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete admin failed:', err);
  }
});

adminRouter.post('/users/:role/:id/reset-password', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid user ID.' });
    const hash = await bcrypt.hash('123456', 10);
    let targetName = `User #${id}`;

    if (role === 'headteacher') {
      const [u] = await db
        .update(headteachers)
        .set({ passwordHash: hash, requiresReset: 1, mustChangePassword: 1 })
        .where(eq(headteachers.id, id))
        .returning();
      if (!u) return res.status(404).json({ error: 'Headteacher not found.' });
      targetName = u.fullName;
    } else if (role === 'school_it') {
      const [u] = await db
        .update(schoolIt)
        .set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 })
        .where(eq(schoolIt.id, id))
        .returning();
      if (!u) return res.status(404).json({ error: 'School IT Officer not found.' });
      targetName = u.fullName;
    } else if (role === 'teacher') {
      const [u] = await db
        .update(teachers)
        .set({ passwordHash: hash, requiresReset: 1 })
        .where(eq(teachers.id, id))
        .returning();
      if (!u) return res.status(404).json({ error: 'Teacher not found.' });
      targetName = u.fullName;
    } else if (role === 'parent') {
      const [u] = await db
        .update(parents)
        .set({ passwordHash: hash, requiresReset: 1 })
        .where(eq(parents.id, id))
        .returning();
      if (!u) return res.status(404).json({ error: 'Parent not found.' });
      targetName = u.fullName;
    } else {
      return res.status(400).json({ error: 'Unsupported role for password reset.' });
    }

    await logAdminAction(
      req,
      'Admin Password Reset',
      role,
      id,
      targetName,
      'Temporary password set to 123456'
    );
    res.json({ success: true, message: `${targetName} password reset to 123456.` });
  } catch (err) {
    sendServerError(res, 'Admin password reset failed:', err);
  }
});

adminRouter.delete('/users/:role/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid user ID.' });
    let targetName = `User #${id}`;

    await revokeEntitySessions(role, id);
    if (role === 'teacher') {
      const [u] = await db.delete(teachers).where(eq(teachers.id, id)).returning();
      if (!u) return res.status(404).json({ error: 'Teacher not found.' });
      targetName = u.fullName;
    } else if (role === 'parent') {
      const [u] = await db.delete(parents).where(eq(parents.id, id)).returning();
      if (!u) return res.status(404).json({ error: 'Parent not found.' });
      targetName = u.fullName;
    } else if (role === 'student') {
      const [u] = await db.delete(students).where(eq(students.id, id)).returning();
      if (!u) return res.status(404).json({ error: 'Student not found.' });
      targetName = u.fullName;
    } else {
      return res.status(400).json({ error: 'Unsupported user role for removal.' });
    }

    await logAdminAction(req, 'Remove Account', role, id, targetName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Admin delete user failed:', err);
  }
});

// DEBS Officers Management (District Education Board)
adminRouter.get('/debs-officers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const [officers, allSchools] = await Promise.all([
      db.select().from(debsOfficers).orderBy(asc(debsOfficers.district), asc(debsOfficers.fullName)),
      db.select({ district: schools.district }).from(schools).where(eq(schools.isDeleted, 0)),
    ]);
    const districts = Array.from(
      new Set(allSchools.map((s) => s.district).filter((d): d is string => Boolean(d && d.trim())))
    ).sort();

    res.json({
      officers: officers.map((o) => ({
        id: o.id,
        fullName: o.fullName,
        email: o.email,
        phoneNumber: o.phoneNumber,
        district: o.district,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive,
        createdAt: o.createdAt,
      })),
      districts,
    });
  } catch (err) {
    sendServerError(res, 'Admin DEBS officers fetch failed:', err);
  }
});

adminRouter.post('/debs-officers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const district = String(req.body?.district ?? '').trim();
    const province = String(req.body?.province ?? '').trim() || null;
    const officeTitle =
      String(req.body?.officeTitle ?? 'District Education Board Secretary').trim();
    const password = String(req.body?.password ?? '').trim();
    const requiresReset = req.body?.requiresReset ? 1 : 0;

    if (!fullName || !email || !district || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Name, email, assigned district, and password (min 6 chars) are required.' });
    }
    if (district.toLowerCase() === 'all districts') {
      return res
        .status(400)
        .json({ error: 'Each DEBS officer must be assigned to a specific district.' });
    }

    const [dupDebs] = await db
      .select({ id: debsOfficers.id })
      .from(debsOfficers)
      .where(ilike(debsOfficers.email, email))
      .limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: 'A DEBS officer with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db
      .insert(debsOfficers)
      .values({
        fullName,
        email,
        phoneNumber,
        district,
        province,
        officeTitle,
        passwordHash,
        requiresReset,
        isActive: 1,
      })
      .returning();

    await logAdminAction(
      req,
      'Create DEBS Officer',
      'debs',
      created.id,
      created.fullName,
      `${district} District · ${email}`
    );

    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, 'Create DEBS officer failed:', err);
  }
});

adminRouter.put('/debs-officers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid DEBS officer ID.' });
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const district = String(req.body?.district ?? '').trim();
    const province = String(req.body?.province ?? '').trim() || null;
    const officeTitle =
      String(req.body?.officeTitle ?? 'District Education Board Secretary').trim();
    const password = String(req.body?.password ?? '').trim();
    const isActive =
      req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : undefined;
    const requiresReset =
      req.body?.requiresReset !== undefined ? (req.body.requiresReset ? 1 : 0) : undefined;

    if (!fullName || !email || !district) {
      return res.status(400).json({ error: 'Full name, email, and district are required.' });
    }
    if (district.toLowerCase() === 'all districts') {
      return res
        .status(400)
        .json({ error: 'Each DEBS officer must be assigned to a specific district.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const [dupDebs] = await db
      .select({ id: debsOfficers.id })
      .from(debsOfficers)
      .where(and(ilike(debsOfficers.email, email), ne(debsOfficers.id, id)))
      .limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: 'Another DEBS officer with this email already exists.' });
    }

    const updateSet: Partial<typeof debsOfficers.$inferInsert> = {
      fullName,
      email,
      phoneNumber,
      district,
      province,
      officeTitle,
    };
    if (password) updateSet.passwordHash = await bcrypt.hash(password, 10);
    if (isActive !== undefined) updateSet.isActive = isActive;
    if (requiresReset !== undefined) updateSet.requiresReset = requiresReset;

    const [updated] = await db
      .update(debsOfficers)
      .set(updateSet)
      .where(eq(debsOfficers.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'DEBS officer not found.' });

    if (isActive === 0) {
      await revokeEntitySessions('debs', id);
    }

    await logAdminAction(
      req,
      'Update DEBS Officer',
      'debs',
      id,
      updated.fullName,
      `${district} District`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, 'Update DEBS officer failed:', err);
  }
});

adminRouter.post('/debs-officers/:id/reset-password', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid DEBS officer ID.' });
    const hash = await bcrypt.hash('123456', 10);
    const [updated] = await db
      .update(debsOfficers)
      .set({ passwordHash: hash, requiresReset: 1 })
      .where(eq(debsOfficers.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'DEBS officer not found.' });
    await logAdminAction(req, 'Reset DEBS Password', 'debs', id, updated.fullName, null);
    res.json({ success: true, message: 'DEBS password reset to temporary code 123456.' });
  } catch (err) {
    sendServerError(res, 'Reset DEBS password failed:', err);
  }
});

adminRouter.delete('/debs-officers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid DEBS officer ID.' });
    await revokeEntitySessions('debs', id);
    const [deleted] = await db.delete(debsOfficers).where(eq(debsOfficers.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'DEBS officer not found.' });
    await logAdminAction(req, 'Delete DEBS Officer', 'debs', id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete DEBS officer failed:', err);
  }
});

// Provincial Education Office (PEO) Officers CRUD
adminRouter.get('/peo-officers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const [officers, schoolRows] = await Promise.all([
      db.select().from(peoOfficers).orderBy(asc(peoOfficers.province), asc(peoOfficers.fullName)),
      db.select({ province: schools.province }).from(schools).where(eq(schools.isDeleted, 0)),
    ]);

    const provinces = Array.from(
      new Set([
        ...schoolRows.map((s) => s.province).filter((p): p is string => Boolean(p && p.trim())),
        ...officers.map((o) => o.province).filter((p) => Boolean(p && p.trim())),
      ])
    ).sort();

    res.json({
      officers: officers.map((o) => ({
        id: o.id,
        fullName: o.fullName,
        email: o.email,
        phoneNumber: o.phoneNumber,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive,
        isDemo: o.isDemo,
        createdAt: o.createdAt,
      })),
      provinces,
    });
  } catch (err) {
    sendServerError(res, 'Admin PEO officers fetch failed:', err);
  }
});

adminRouter.post('/peo-officers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const province = String(req.body?.province ?? '').trim();
    const officeTitle =
      String(req.body?.officeTitle ?? 'Provincial Education Officer (PEO)').trim();
    const password = String(req.body?.password ?? '').trim();
    const requiresReset = req.body?.requiresReset ? 1 : 0;

    if (!fullName || !email || !province || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Name, email, assigned province, and password (min 6 chars) are required.' });
    }
    if (province.toLowerCase() === 'all provinces') {
      return res
        .status(400)
        .json({ error: 'Each PEO officer must be assigned to a specific province.' });
    }

    const [dupPeo] = await db
      .select({ id: peoOfficers.id })
      .from(peoOfficers)
      .where(ilike(peoOfficers.email, email))
      .limit(1);
    if (dupPeo) {
      return res.status(409).json({ error: 'A PEO officer with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db
      .insert(peoOfficers)
      .values({
        fullName,
        email,
        phoneNumber,
        province,
        officeTitle,
        passwordHash,
        requiresReset,
        isActive: 1,
      })
      .returning();

    await logAdminAction(
      req,
      'Create PEO Officer',
      'peo',
      created.id,
      created.fullName,
      `${province} Province · ${email}`
    );

    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, 'Create PEO officer failed:', err);
  }
});

adminRouter.put('/peo-officers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid PEO officer ID.' });
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const province = String(req.body?.province ?? '').trim();
    const officeTitle =
      String(req.body?.officeTitle ?? 'Provincial Education Officer (PEO)').trim();
    const password = String(req.body?.password ?? '').trim();
    const isActive =
      req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : undefined;
    const requiresReset =
      req.body?.requiresReset !== undefined ? (req.body.requiresReset ? 1 : 0) : undefined;

    if (!fullName || !email || !province) {
      return res.status(400).json({ error: 'Full name, email, and province are required.' });
    }
    if (province.toLowerCase() === 'all provinces') {
      return res
        .status(400)
        .json({ error: 'Each PEO officer must be assigned to a specific province.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const [dupPeo] = await db
      .select({ id: peoOfficers.id })
      .from(peoOfficers)
      .where(and(ilike(peoOfficers.email, email), ne(peoOfficers.id, id)))
      .limit(1);
    if (dupPeo) {
      return res.status(409).json({ error: 'Another PEO officer with this email already exists.' });
    }

    const updateSet: Partial<typeof peoOfficers.$inferInsert> = {
      fullName,
      email,
      phoneNumber,
      province,
      officeTitle,
    };
    if (password) updateSet.passwordHash = await bcrypt.hash(password, 10);
    if (isActive !== undefined) updateSet.isActive = isActive;
    if (requiresReset !== undefined) updateSet.requiresReset = requiresReset;

    const [updated] = await db
      .update(peoOfficers)
      .set(updateSet)
      .where(eq(peoOfficers.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'PEO officer not found.' });

    if (isActive === 0) {
      await revokeEntitySessions('peo', id);
    }

    await logAdminAction(
      req,
      'Update PEO Officer',
      'peo',
      id,
      updated.fullName,
      `${province} Province`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, 'Update PEO officer failed:', err);
  }
});

adminRouter.post('/peo-officers/:id/reset-password', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid PEO officer ID.' });
    const hash = await bcrypt.hash('123456', 10);
    const [updated] = await db
      .update(peoOfficers)
      .set({ passwordHash: hash, requiresReset: 1 })
      .where(eq(peoOfficers.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'PEO officer not found.' });
    await logAdminAction(req, 'Reset PEO Password', 'peo', id, updated.fullName, null);
    res.json({ success: true, message: 'PEO password reset to temporary code 123456.' });
  } catch (err) {
    sendServerError(res, 'Reset PEO password failed:', err);
  }
});

adminRouter.delete('/peo-officers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid PEO officer ID.' });
    await revokeEntitySessions('peo', id);
    const [deleted] = await db.delete(peoOfficers).where(eq(peoOfficers.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'PEO officer not found.' });
    await logAdminAction(req, 'Delete PEO Officer', 'peo', id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete PEO officer failed:', err);
  }
});

// District System Administrators CRUD (District Technical & Administrative Operations)
adminRouter.get('/district-admins', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const [officers, allSchools] = await Promise.all([
      db
        .select()
        .from(districtAdmins)
        .orderBy(asc(districtAdmins.district), asc(districtAdmins.fullName)),
      db.select({ district: schools.district }).from(schools).where(eq(schools.isDeleted, 0)),
    ]);

    const districts = Array.from(
      new Set([
        ...allSchools.map((s) => s.district).filter((d): d is string => Boolean(d && d.trim())),
        ...officers.map((o) => o.district).filter((d) => Boolean(d && d.trim())),
      ])
    ).sort();

    res.json({
      officers: officers.map((o) => ({
        id: o.id,
        fullName: o.fullName,
        email: o.email,
        phoneNumber: o.phoneNumber,
        district: o.district,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive,
        isDemo: o.isDemo,
        createdAt: o.createdAt,
      })),
      districts,
    });
  } catch (err) {
    sendServerError(res, 'Admin District System Admins fetch failed:', err);
  }
});

adminRouter.post('/district-admins', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const district = String(req.body?.district ?? '').trim();
    const province = String(req.body?.province ?? '').trim() || null;
    const officeTitle =
      String(req.body?.officeTitle ?? 'District System Administrator').trim();
    const password = String(req.body?.password ?? '').trim();
    const requiresReset = req.body?.requiresReset ? 1 : 0;

    if (!fullName || !email || !district || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Name, email, assigned district, and password (min 6 chars) are required.' });
    }
    if (district.toLowerCase() === 'all districts') {
      return res
        .status(400)
        .json({ error: 'Each District System Admin must be assigned to a specific district.' });
    }

    const [dup] = await db
      .select({ id: districtAdmins.id })
      .from(districtAdmins)
      .where(ilike(districtAdmins.email, email))
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'A District System Admin with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db
      .insert(districtAdmins)
      .values({
        fullName,
        email,
        phoneNumber,
        district,
        province,
        officeTitle,
        passwordHash,
        requiresReset,
        isActive: 1,
      })
      .returning();

    await logAdminAction(
      req,
      'Create District System Admin',
      'district_admin',
      created.id,
      created.fullName,
      `${district} District · ${email}`
    );

    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, 'Create District System Admin failed:', err);
  }
});

adminRouter.put('/district-admins/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid District System Admin ID.' });
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim() || null;
    const district = String(req.body?.district ?? '').trim();
    const province = String(req.body?.province ?? '').trim() || null;
    const officeTitle =
      String(req.body?.officeTitle ?? 'District System Administrator').trim();
    const password = String(req.body?.password ?? '').trim();
    const isActive =
      req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : undefined;
    const requiresReset =
      req.body?.requiresReset !== undefined ? (req.body.requiresReset ? 1 : 0) : undefined;

    if (!fullName || !email || !district) {
      return res.status(400).json({ error: 'Full name, email, and district are required.' });
    }
    if (district.toLowerCase() === 'all districts') {
      return res
        .status(400)
        .json({ error: 'Each District System Admin must be assigned to a specific district.' });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const [dup] = await db
      .select({ id: districtAdmins.id })
      .from(districtAdmins)
      .where(and(ilike(districtAdmins.email, email), ne(districtAdmins.id, id)))
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'Another District System Admin with this email already exists.' });
    }

    const updateSet: Partial<typeof districtAdmins.$inferInsert> = {
      fullName,
      email,
      phoneNumber,
      district,
      province,
      officeTitle,
    };
    if (password) updateSet.passwordHash = await bcrypt.hash(password, 10);
    if (isActive !== undefined) updateSet.isActive = isActive;
    if (requiresReset !== undefined) updateSet.requiresReset = requiresReset;

    const [updated] = await db
      .update(districtAdmins)
      .set(updateSet)
      .where(eq(districtAdmins.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'District System Admin not found.' });

    if (isActive === 0) {
      await revokeEntitySessions('district_admin', id);
    }

    await logAdminAction(
      req,
      'Update District System Admin',
      'district_admin',
      id,
      updated.fullName,
      `${district} District`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, 'Update District System Admin failed:', err);
  }
});

adminRouter.post(
  '/district-admins/:id/reset-password',
  requireAuth,
  async (req: AuthRequest, res) => {
    if (!requireRole(req, res, 'admin')) return;
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid District System Admin ID.' });
      const hash = await bcrypt.hash('123456', 10);
      const [updated] = await db
        .update(districtAdmins)
        .set({ passwordHash: hash, requiresReset: 1 })
        .where(eq(districtAdmins.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'District System Admin not found.' });
      await logAdminAction(
        req,
        'Reset District System Admin Password',
        'district_admin',
        id,
        updated.fullName,
        null
      );
      res.json({
        success: true,
        message: 'District System Admin password reset to temporary code 123456.',
      });
    } catch (err) {
      sendServerError(res, 'Reset District System Admin password failed:', err);
    }
  }
);

adminRouter.delete('/district-admins/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid District System Admin ID.' });
    await revokeEntitySessions('district_admin', id);
    const [deleted] = await db
      .delete(districtAdmins)
      .where(eq(districtAdmins.id, id))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'District System Admin not found.' });
    await logAdminAction(
      req,
      'Delete District System Admin',
      'district_admin',
      id,
      deleted.fullName,
      null
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete District System Admin failed:', err);
  }
});

// Platform-Wide Year & Same-Grade Term-by-Gender Result Comparison
adminRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const liveSchools = await db
      .select({ id: schools.id, schoolName: schools.schoolName })
      .from(schools)
      .where(and(eq(schools.isDeleted, 0), eq(schools.isDemo, 0)))
      .orderBy(asc(schools.schoolName));

    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const validSchoolId =
      selectedSchoolId && liveSchools.some((s) => s.id === selectedSchoolId)
        ? selectedSchoolId
        : null;

    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId
        ? liveSchools.find((s) => s.id === validSchoolId)?.schoolName || 'EduLinCore Platform'
        : 'All Live Partner Schools',
      schoolIds: liveSchools.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear: String(req.query.academicYear ?? '').trim() || undefined,
      gradeLevel: String(req.query.gradeLevel ?? '').trim() || undefined,
      assessmentType: String(req.query.assessmentType ?? 'Consolidated').trim(),
      schoolOptions: liveSchools,
    });

    res.json(comparison);
  } catch (err) {
    sendServerError(res, 'Admin result comparison failed:', err);
  }
});

// Client Demo Hub & Full-Version Requests
adminRouter.get('/demo-hub', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const [requests, demoSchools, demoDebs, demoDistrictAdmins, demoPeo] = await Promise.all([
      db
        .select()
        .from(demoVersionRequests)
        .orderBy(desc(demoVersionRequests.createdAt)),
      db
        .select({
          id: schools.id,
          schoolName: schools.schoolName,
          schoolCode: schools.schoolCode,
          schoolLevel: schools.schoolLevel,
          district: schools.district,
          province: schools.province,
        })
        .from(schools)
        .where(and(eq(schools.isDemo, 1), eq(schools.isDeleted, 0)))
        .orderBy(asc(schools.id)),
      db
        .select({
          id: debsOfficers.id,
          fullName: debsOfficers.fullName,
          email: debsOfficers.email,
          phoneNumber: debsOfficers.phoneNumber,
          district: debsOfficers.district,
          province: debsOfficers.province,
        })
        .from(debsOfficers)
        .where(and(eq(debsOfficers.isDemo, 1), eq(debsOfficers.isActive, 1)))
        .orderBy(asc(debsOfficers.id)),
      db
        .select({
          id: districtAdmins.id,
          fullName: districtAdmins.fullName,
          email: districtAdmins.email,
          phoneNumber: districtAdmins.phoneNumber,
          district: districtAdmins.district,
          province: districtAdmins.province,
        })
        .from(districtAdmins)
        .where(and(eq(districtAdmins.isDemo, 1), eq(districtAdmins.isActive, 1)))
        .orderBy(asc(districtAdmins.id)),
      db
        .select({
          id: peoOfficers.id,
          fullName: peoOfficers.fullName,
          email: peoOfficers.email,
          phoneNumber: peoOfficers.phoneNumber,
          province: peoOfficers.province,
        })
        .from(peoOfficers)
        .where(and(eq(peoOfficers.isDemo, 1), eq(peoOfficers.isActive, 1)))
        .orderBy(asc(peoOfficers.id)),
    ]);

    res.json({
      requests,
      demoSchools,
      demoDebs,
      demoDistrictAdmins,
      demoPeo,
    });
  } catch (err) {
    sendServerError(res, 'Load demo hub failed:', err);
  }
});

adminRouter.patch('/demo-requests/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'admin')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid request ID.' });

    const status = String(req.body?.status ?? '').trim();
    const adminNotes = String(req.body?.adminNotes ?? '').trim() || null;
    if (!['new', 'contacted', 'activated', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const [updated] = await db
      .update(demoVersionRequests)
      .set({ status, adminNotes, updatedAt: new Date() })
      .where(eq(demoVersionRequests.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Version request not found.' });

    await logAdminAction(
      req,
      'Update Demo Version Request',
      'demo_request',
      id,
      updated.organizationName,
      `Marked as ${status}`
    );

    res.json({ request: updated });
  } catch (err) {
    sendServerError(res, 'Update demo version request failed:', err);
  }
});
