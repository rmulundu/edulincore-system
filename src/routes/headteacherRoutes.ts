import bcrypt from 'bcryptjs';
import { and, asc, count, desc, eq, inArray, or } from 'drizzle-orm';
import { Router } from 'express';
import {
  ciLike,
  deleteReturning,
  insertReturning,
  updateReturning,
} from '../db/compat.ts';
import { db } from '../db/index.ts';
import {
  classNames,
  debsFollowups,
  gradeLevels,
  marks,
  parents,
  parentStudents,
  pricingPlans,
  schoolIt,
  schoolPayments,
  schoolPaymentSubmissions,
  schools,
  studentEnrollments,
  students,
  subjects,
  teacherAssignments,
  teachers,
} from '../db/schema.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import {
  ASSESSMENT_TYPES,
  compareZambianGrades,
  validateTeacherGradeSection,
} from '../lib/grading.ts';
import {
  buildResultComparisonAnalysis,
  computeSchoolPeriodMetrics,
  getSchoolAcademicPeriods,
} from '../services/analyticsService.ts';
import {
  buildClassAcademicData,
  buildClassPerformanceAnalysis,
} from '../services/reportService.ts';
import {
  createSchoolItAccount,
  enrollSingleStudentForSchool,
  ensureSchoolStudentsHaveSystemIds,
  importStudentsFromRowsForSchool,
  previewNextStudentSystemIdForSchool,
  revokeSchoolItSession,
  ServiceValidationError,
} from '../services/schoolManagementService.ts';
import { parsePositiveInt, requireRole, roundToOneDecimal, sendServerError, toUpperName } from './helpers.ts';

export const headteacherRouter = Router();

headteacherRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const plan = school?.pricingPlanId
      ? (await db.select().from(pricingPlans).where(eq(pricingPlans.id, school.pricingPlanId)).limit(1))[0] ?? null
      : null;

    const [payments, submissions, periodsInfo, openFollowups] = await Promise.all([
      db
        .select()
        .from(schoolPayments)
        .where(eq(schoolPayments.schoolId, schoolId))
        .orderBy(desc(schoolPayments.id)),
      db
        .select()
        .from(schoolPaymentSubmissions)
        .where(eq(schoolPaymentSubmissions.schoolId, schoolId))
        .orderBy(desc(schoolPaymentSubmissions.submittedAt)),
      getSchoolAcademicPeriods(schoolId),
      db
        .select()
        .from(debsFollowups)
        .where(and(eq(debsFollowups.schoolId, schoolId)))
        .orderBy(desc(debsFollowups.createdAt)),
    ]);

    const [
      [{ value: studentCount }],
      [{ value: teacherCount }],
      [{ value: subjectCount }],
      [{ value: itCount }],
      [{ value: parentCount }],
    ] = await Promise.all([
      db.select({ value: count() }).from(students).where(eq(students.schoolId, schoolId)),
      db.select({ value: count() }).from(teachers).where(eq(teachers.schoolId, schoolId)),
      db.select({ value: count() }).from(subjects).where(eq(subjects.schoolId, schoolId)),
      db.select({ value: count() }).from(schoolIt).where(eq(schoolIt.schoolId, schoolId)),
      db.select({ value: count() }).from(parents).where(eq(parents.schoolId, schoolId)),
    ]);

    const enrollments = await db
      .select()
      .from(studentEnrollments)
      .where(eq(studentEnrollments.schoolId, schoolId));
    const uniqueClasses = new Set(enrollments.map((e) => `${e.gradeLevel}|${e.className}`));

    const totalDue = payments.reduce((sum, p) => sum + Number(p.amountDue || 0), 0);
    const totalPaid = payments.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
    const balance = Math.max(0, totalDue - totalPaid);
    const paymentPercentage =
      totalDue > 0 ? Math.min(100, Math.round((totalPaid / totalDue) * 1000) / 10) : 0;

    let paymentStatus = 'Unavailable';
    if (!plan) paymentStatus = 'Not Assigned';
    else if (totalDue > 0 && totalPaid >= totalDue) paymentStatus = 'Paid';
    else if (totalPaid > 0) paymentStatus = 'Partially Paid';
    else if (totalDue > 0) paymentStatus = 'Unpaid';

    // Latest academic pulse from most recent period with marks
    const latestPeriod = periodsInfo.periods[periodsInfo.periods.length - 1] ?? {
      academicYear: periodsInfo.years[0] || '2026',
      term: 'Term 1',
    };
    const latestMetrics = await computeSchoolPeriodMetrics({
      schoolId,
      academicYear: latestPeriod.academicYear,
      term: latestPeriod.term,
      assessmentType: 'Consolidated',
    });

    res.json({
      school,
      pricingPlan: plan,
      billing: { totalDue, totalPaid, balance, paymentPercentage, paymentStatus },
      recentPayments: payments,
      paymentSubmissions: submissions,
      counts: {
        students: Number(studentCount),
        teachers: Number(teacherCount),
        classes: uniqueClasses.size,
        subjects: Number(subjectCount),
        schoolIt: Number(itCount),
        parents: Number(parentCount),
      },
      latestPeriod,
      academicPulse: latestMetrics
        ? {
            overallPassRate: latestMetrics.overallPassRate,
            qualityPassRate: latestMetrics.qualityPassRate,
            meanScore: latestMetrics.meanScore,
            absentRate: latestMetrics.absentRate,
            malePassRate: latestMetrics.malePassRate,
            femalePassRate: latestMetrics.femalePassRate,
            overallAssessmentStatus: latestMetrics.overallAssessmentStatus,
            poorSubjectsCount: latestMetrics.poorSubjectsCount,
            gradeSummaries: latestMetrics.gradeSummaries,
            subjectSummaries: latestMetrics.subjectSummaries,
            assessmentCoverage: latestMetrics.assessmentCoverage,
          }
        : null,
      debsFollowups: openFollowups,
    });
  } catch (err) {
    sendServerError(res, 'Headteacher dashboard failed:', err);
  }
});

headteacherRouter.post('/payment-submissions', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [school] = await db
      .select({ isDemo: schools.isDemo })
      .from(schools)
      .where(eq(schools.id, schoolId))
      .limit(1);
    if (school?.isDemo === 1) {
      return res.status(403).json({
        error:
          'This is a Demo version. To activate and license a full school account, please contact the Super Admin (admin@edulincore.com · 0977323918).',
      });
    }

    const amount = Number(req.body?.amount);
    const transactionReference = String(req.body?.transactionReference ?? '').trim();
    const paymentMessage = String(req.body?.paymentMessage ?? '').trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? '').trim() || null;
    const schoolPaymentId = Number(req.body?.schoolPaymentId || 0) || null;

    if (!Number.isFinite(amount) || amount <= 0 || !transactionReference) {
      return res
        .status(400)
        .json({ error: 'Valid amount and transaction reference are required.' });
    }

    const [created] = await insertReturning(db, schoolPaymentSubmissions, {
      schoolId,
      schoolPaymentId,
      amount,
      transactionReference,
      paymentMessage,
      paymentDate,
      submittedBy: req.dbUser!.linkedEntityId,
      submittedRole: 'headteacher',
      verificationStatus: 'pending',
    });

    res.status(201).json({ submission: created });
  } catch (err) {
    sendServerError(res, 'Payment submission failed:', err);
  }
});

// Performance Progression & Term/Year Comparison
headteacherRouter.get('/analytics/progression', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated');
    const gradeLevelFilter = String(req.query.gradeLevel ?? '').trim() || undefined;

    const periodsInfo = await getSchoolAcademicPeriods(schoolId);
    const metricsList = await Promise.all(
      periodsInfo.periods.map((p) =>
        computeSchoolPeriodMetrics({
          schoolId,
          academicYear: p.academicYear,
          term: p.term,
          assessmentType,
          gradeLevelFilter,
        }).then((m) => ({ period: p, m }))
      )
    );

    const timeline = metricsList
      .filter((entry): entry is { period: { academicYear: string; term: string }; m: NonNullable<typeof entry.m> } =>
        Boolean(entry.m && entry.m.satEntries + entry.m.absentEntries > 0)
      )
      .map(({ period, m }) => ({
        label: `${period.academicYear} ${period.term}`,
        academicYear: period.academicYear,
        term: period.term,
        enrolledTotal: m.enrolledTotal,
        satEntries: m.satEntries,
        absentEntries: m.absentEntries,
        absentRate: m.absentRate,
        overallPassRate: m.overallPassRate,
        qualityPassRate: m.qualityPassRate,
        meanScore: m.meanScore,
        malePassRate: m.malePassRate,
        femalePassRate: m.femalePassRate,
        poorSubjectsCount: m.poorSubjectsCount,
      }));

    res.json({
      filters: periodsInfo,
      assessmentType,
      gradeLevelFilter: gradeLevelFilter || 'ALL',
      timeline,
    });
  } catch (err) {
    sendServerError(res, 'Headteacher progression analytics failed:', err);
  }
});

headteacherRouter.get('/analytics/compare', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const periodsInfo = await getSchoolAcademicPeriods(schoolId);
    const defaultPeriodB = periodsInfo.periods[periodsInfo.periods.length - 1] ?? {
      academicYear: periodsInfo.years[0] || '2026',
      term: 'Term 1',
    };
    const defaultPeriodA =
      periodsInfo.periods.length > 1
        ? periodsInfo.periods[periodsInfo.periods.length - 2]
        : defaultPeriodB;

    const yearA = String(req.query.yearA ?? defaultPeriodA.academicYear);
    const termA = String(req.query.termA ?? defaultPeriodA.term);
    const assessmentA = String(req.query.assessmentA ?? 'Consolidated');

    const yearB = String(req.query.yearB ?? defaultPeriodB.academicYear);
    const termB = String(req.query.termB ?? defaultPeriodB.term);
    const assessmentB = String(req.query.assessmentB ?? 'Consolidated');
    const gradeLevelFilter = String(req.query.gradeLevel ?? '').trim() || undefined;

    const [metricsA, metricsB] = await Promise.all([
      computeSchoolPeriodMetrics({
        schoolId,
        academicYear: yearA,
        term: termA,
        assessmentType: assessmentA,
        gradeLevelFilter,
      }),
      computeSchoolPeriodMetrics({
        schoolId,
        academicYear: yearB,
        term: termB,
        assessmentType: assessmentB,
        gradeLevelFilter,
      }),
    ]);

    const round1 = roundToOneDecimal;

    // Build subject-level comparison matched by normalized subject name
    const subjectNames = Array.from(
      new Set([
        ...(metricsA?.subjectSummaries.map((s) => s.subjectName) ?? []),
        ...(metricsB?.subjectSummaries.map((s) => s.subjectName) ?? []),
      ])
    ).sort();

    const subjectComparison = subjectNames.map((name) => {
      const aRows = (metricsA?.subjectSummaries ?? []).filter((s) => s.subjectName === name);
      const bRows = (metricsB?.subjectSummaries ?? []).filter((s) => s.subjectName === name);

      const agg = (rows: typeof aRows) => {
        if (!rows.length) return null;
        const sat = rows.reduce((sum, r) => sum + r.mSat + r.fSat, 0);
        const abs = rows.reduce((sum, r) => sum + r.mAbs + r.fAbs, 0);
        const p1 = rows.reduce((sum, r) => sum + r.pass1Count, 0);
        const p2 = rows.reduce((sum, r) => sum + r.pass2Count, 0);
        const weightedMean = rows.reduce((sum, r) => sum + r.meanScore * (r.mSat + r.fSat), 0);
        return {
          sat,
          abs,
          absentRate: sat + abs > 0 ? round1((abs / (sat + abs)) * 100) : 0,
          qualityRate: sat > 0 ? round1((p1 / sat) * 100) : 0,
          passRate: sat > 0 ? round1((p2 / sat) * 100) : 0,
          meanScore: sat > 0 ? round1(weightedMean / sat) : 0,
        };
      };

      const a = agg(aRows);
      const b = agg(bRows);
      return {
        subjectName: name,
        periodA: a,
        periodB: b,
        passRateDelta: a && b ? round1(b.passRate - a.passRate) : null,
        meanScoreDelta: a && b ? round1(b.meanScore - a.meanScore) : null,
        absentRateDelta: a && b ? round1(b.absentRate - a.absentRate) : null,
      };
    });

    // Build grade-level comparison
    const gradeNames = Array.from(
      new Set([
        ...(metricsA?.gradeSummaries.map((g) => g.gradeLevel) ?? []),
        ...(metricsB?.gradeSummaries.map((g) => g.gradeLevel) ?? []),
      ])
    ).sort(compareZambianGrades);

    const gradeComparison = gradeNames.map((gName) => {
      const a = metricsA?.gradeSummaries.find((g) => g.gradeLevel === gName) ?? null;
      const b = metricsB?.gradeSummaries.find((g) => g.gradeLevel === gName) ?? null;
      return {
        gradeLevel: gName,
        periodA: a,
        periodB: b,
        passRateDelta: a && b ? round1(b.overallPassRate - a.overallPassRate) : null,
        meanScoreDelta: a && b ? round1(b.meanScore - a.meanScore) : null,
      };
    });

    res.json({
      filters: periodsInfo,
      periodA: metricsA,
      periodB: metricsB,
      deltas:
        metricsA && metricsB
          ? {
              overallPassRate: round1(metricsB.overallPassRate - metricsA.overallPassRate),
              qualityPassRate: round1(metricsB.qualityPassRate - metricsA.qualityPassRate),
              meanScore: round1(metricsB.meanScore - metricsA.meanScore),
              absentRate: round1(metricsB.absentRate - metricsA.absentRate),
            }
          : null,
      subjectComparison,
      gradeComparison,
    });
  } catch (err) {
    sendServerError(res, 'Headteacher comparison analytics failed:', err);
  }
});

// Consolidated Results & Official Reports for Headteacher
headteacherRouter.get('/reports/filters', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const filters = await getSchoolAcademicPeriods(schoolId);
    res.json(filters);
  } catch (err) {
    sendServerError(res, 'Headteacher report filters failed:', err);
  }
});

headteacherRouter.get('/reports/consolidated', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const academicYear = String(req.query.academicYear ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const gradeLevel = String(req.query.gradeLevel ?? '');
    const className = String(req.query.className ?? 'ALL');

    if (!gradeLevel) {
      return res.status(400).json({ error: 'Grade level is required.' });
    }

    const data = await buildClassAcademicData(schoolId, academicYear, term, gradeLevel, className);
    res.json({ ...data, academicYear, term, gradeLevel, className });
  } catch (err) {
    sendServerError(res, 'Headteacher consolidated results failed:', err);
  }
});

headteacherRouter.get('/reports/analysis', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const academicYear = String(req.query.academicYear ?? '2026');
    const term = String(req.query.term ?? '');
    const gradeLevel = String(req.query.gradeLevel ?? '');
    const className = String(req.query.className ?? '');
    const assessmentType = String(req.query.assessmentType ?? 'End of Term Test');

    if (!gradeLevel) {
      return res.status(400).json({ error: 'Grade level is required.' });
    }

    const report = await buildClassPerformanceAnalysis({
      schoolId,
      academicYear,
      term,
      gradeLevel,
      className,
      assessmentType,
    });
    res.json(report);
  } catch (err) {
    sendServerError(res, 'Headteacher analysis report failed:', err);
  }
});

// Headteacher Privileged IT & Staff Oversight Operations
headteacherRouter.get('/operations/overview', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const academicYear = String(req.query.academicYear ?? '2026');
    const term = String(req.query.term ?? 'Term 1');

    const [
      teacherRows,
      itRows,
      assignRows,
      subjectRows,
      gradeRows,
      classRows,
      enrRows,
      markRows,
      followupRows,
    ] = await Promise.all([
      db.select().from(teachers).where(eq(teachers.schoolId, schoolId)).orderBy(asc(teachers.fullName)),
      db.select().from(schoolIt).where(eq(schoolIt.schoolId, schoolId)).orderBy(asc(schoolIt.fullName)),
      db.select().from(teacherAssignments).where(eq(teacherAssignments.schoolId, schoolId)),
      db.select().from(subjects).where(eq(subjects.schoolId, schoolId)).orderBy(asc(subjects.subjectName)),
      db.select().from(gradeLevels).where(eq(gradeLevels.schoolId, schoolId)).orderBy(asc(gradeLevels.gradeName)),
      db.select().from(classNames).where(eq(classNames.schoolId, schoolId)).orderBy(asc(classNames.className)),
      db
        .select()
        .from(studentEnrollments)
        .where(and(eq(studentEnrollments.schoolId, schoolId), eq(studentEnrollments.academicYear, academicYear))),
      db
        .select()
        .from(marks)
        .where(
          and(
            eq(marks.schoolId, schoolId),
            eq(marks.academicYear, academicYear),
            eq(marks.term, term)
          )
        ),
      db
        .select()
        .from(debsFollowups)
        .where(eq(debsFollowups.schoolId, schoolId))
        .orderBy(desc(debsFollowups.createdAt)),
    ]);

    gradeRows.sort((a, b) => compareZambianGrades(a.gradeName, b.gradeName));

    const tMap = new Map(teacherRows.map((t) => [t.id, t]));
    const sMap = new Map(subjectRows.map((s) => [s.id, s]));

    // Build mark submission audit per teacher assignment
    const submissionAudit = assignRows.map((a) => {
      const classEnr = enrRows.filter(
        (e) => e.gradeLevel === a.gradeLevel && e.className === a.className
      );
      const classEnrIds = new Set(classEnr.map((e) => e.id));
      const expected = classEnr.length;

      const byTest: Record<string, number> = {};
      for (const aType of ASSESSMENT_TYPES) {
        byTest[aType] = markRows.filter(
          (m) =>
            m.subjectId === a.subjectId &&
            m.assessmentType === aType &&
            classEnrIds.has(m.enrollmentId)
        ).length;
      }

      return {
        assignmentId: a.id,
        teacherId: a.teacherId,
        teacherName: toUpperName(tMap.get(a.teacherId)?.fullName ?? 'Unassigned'),
        subjectId: a.subjectId,
        subjectName: sMap.get(a.subjectId)?.subjectName ?? 'Unknown',
        shortName: sMap.get(a.subjectId)?.shortName ?? '',
        gradeLevel: a.gradeLevel,
        className: a.className,
        expectedStudents: expected,
        test1Count: byTest['Test 1'] ?? 0,
        test2Count: byTest['Test 2'] ?? 0,
        endOfTermCount: byTest['End of Term Test'] ?? 0,
      };
    });

    const [schoolRow] = await db
      .select({ schoolLevel: schools.schoolLevel })
      .from(schools)
      .where(eq(schools.id, schoolId))
      .limit(1);

    res.json({
      academicYear,
      term,
      schoolLevel: schoolRow?.schoolLevel ?? 'secondary',
      teachers: teacherRows.map((t) => {
        const teacherAssigns = assignRows
          .filter((a) => a.teacherId === t.id)
          .map((a) => ({
            id: a.id,
            subjectId: a.subjectId,
            subjectName: sMap.get(a.subjectId)?.subjectName ?? 'Unknown',
            shortName: sMap.get(a.subjectId)?.shortName ?? '',
            gradeLevel: a.gradeLevel,
            className: a.className,
          }));
        return {
          id: t.id,
          fullName: toUpperName(t.fullName),
          email: t.email,
          phoneNumber: t.phoneNumber,
          gender: t.gender,
          level: t.level,
          requiresReset: t.requiresReset,
          createdAt: t.createdAt,
          assignmentCount: teacherAssigns.length,
          assignments: teacherAssigns,
        };
      }),
      schoolItOfficers: itRows.map((o) => ({
        id: o.id,
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        gender: o.gender,
        roleType: o.roleType || 'primary',
        isActive: o.isActive,
        requiresReset: o.requiresReset || o.forcePasswordChange,
        createdAt: o.createdAt,
      })),
      assignments: assignRows.map((a) => ({
        ...a,
        teacherName: toUpperName(tMap.get(a.teacherId)?.fullName ?? 'Unknown'),
        teacherLevel: tMap.get(a.teacherId)?.level ?? 'secondary',
        subjectName: sMap.get(a.subjectId)?.subjectName ?? 'Unknown',
      })),
      subjects: subjectRows,
      grades: gradeRows,
      classes: classRows,
      submissionAudit,
      debsFollowups: followupRows,
    });
  } catch (err) {
    sendServerError(res, 'Headteacher operations overview failed:', err);
  }
});

headteacherRouter.post('/operations/teachers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const fullName = toUpperName(req.body?.fullName ?? '');
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim();
    const level = String(req.body?.level ?? 'secondary').trim();

    if (!fullName || !phoneNumber) {
      return res.status(400).json({ error: 'Full name and phone number are required.' });
    }

    const [dup] = await db
      .select({ id: teachers.id })
      .from(teachers)
      .where(
        and(
          eq(teachers.schoolId, schoolId),
          email
            ? or(eq(teachers.phoneNumber, phoneNumber), ciLike(teachers.email, email))
            : eq(teachers.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'A teacher with this phone number or email already exists in your school.' });
    }

    const passwordHash = await bcrypt.hash('123456', 10);
    const [created] = await insertReturning(db, teachers, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      level,
      passwordHash,
      requiresReset: 1,
    });

    res.status(201).json({
      teacher: created,
      message: 'Teacher added. Default password is 123456 (password change enforced on login).',
    });
  } catch (err) {
    sendServerError(res, 'Headteacher create teacher failed:', err);
  }
});

headteacherRouter.post('/operations/assignments', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = Number(req.body?.teacherId);
    const subjectId = Number(req.body?.subjectId);
    const gradeLevel = String(req.body?.gradeLevel ?? '').trim();
    const className = String(req.body?.className ?? '').trim();

    if (!teacherId || !subjectId || !gradeLevel || !className) {
      return res.status(400).json({ error: 'Teacher, subject, grade level, and class are required.' });
    }

    const [teacher] = await db
      .select()
      .from(teachers)
      .where(and(eq(teachers.id, teacherId), eq(teachers.schoolId, schoolId)))
      .limit(1);
    if (!teacher) {
      return res.status(404).json({ error: 'Selected teacher was not found in this school.' });
    }

    const sectionError = validateTeacherGradeSection(teacher.level, gradeLevel);
    if (sectionError) {
      return res.status(400).json({ error: sectionError });
    }

    const [dup] = await db
      .select()
      .from(teacherAssignments)
      .where(
        and(
          eq(teacherAssignments.schoolId, schoolId),
          eq(teacherAssignments.teacherId, teacherId),
          eq(teacherAssignments.subjectId, subjectId),
          eq(teacherAssignments.gradeLevel, gradeLevel),
          eq(teacherAssignments.className, className)
        )
      )
      .limit(1);

    if (dup) {
      return res.status(409).json({ error: 'This subject allocation already exists.' });
    }

    const [created] = await insertReturning(db, teacherAssignments, {
      schoolId,
      teacherId,
      subjectId,
      gradeLevel,
      className,
    });

    res.status(201).json({ assignment: created });
  } catch (err) {
    sendServerError(res, 'Headteacher assignment failed:', err);
  }
});

headteacherRouter.post('/operations/school-it', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const roleType = req.body?.roleType === 'assistant' ? 'assistant' : 'primary';
    const officer = await createSchoolItAccount({
      schoolId,
      fullName: String(req.body?.fullName ?? ''),
      phoneNumber: String(req.body?.phoneNumber ?? ''),
      email: String(req.body?.email ?? '').trim() || null,
      gender: String(req.body?.gender ?? 'Male'),
      roleType,
      password: String(req.body?.password ?? ''),
    });

    res.status(201).json({
      officer,
      message: `${roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT'} "${officer.fullName}" added. Default password is ${req.body?.password ? 'as configured' : '123456'} (password change enforced on login).`,
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, 'Headteacher create School IT failed:', err);
  }
});

headteacherRouter.patch('/operations/school-it/:id/status', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid School IT ID is required.' });

    const [target] = await db
      .select()
      .from(schoolIt)
      .where(and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId)))
      .limit(1);
    if (!target) return res.status(404).json({ error: 'School IT Officer not found in your school.' });

    const nextActive = target.isActive === 1 ? 0 : 1;
    await db
      .update(schoolIt)
      .set({ isActive: nextActive })
      .where(and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId)));

    if (nextActive === 0) {
      await revokeSchoolItSession(id);
    }

    res.json({
      success: true,
      isActive: nextActive,
      message: `${target.fullName} is now ${nextActive === 1 ? 'Active' : 'Inactive'}.`,
    });
  } catch (err) {
    sendServerError(res, 'Headteacher toggle School IT status failed:', err);
  }
});

headteacherRouter.delete('/operations/assignments/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid assignment ID is required.' });
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [deleted] = await deleteReturning(
      db,
      teacherAssignments,
      and(eq(teacherAssignments.id, id), eq(teacherAssignments.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: 'Subject allocation not found.' });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Headteacher delete assignment failed:', err);
  }
});

headteacherRouter.post('/operations/users/:role/:id/reset-password', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid user ID is required.' });
    const hash = await bcrypt.hash('123456', 10);

    if (role === 'teacher') {
      const [u] = await updateReturning(
        db,
        teachers,
        { passwordHash: hash, requiresReset: 1 },
        and(eq(teachers.id, id), eq(teachers.schoolId, schoolId))
      );
      if (!u) return res.status(404).json({ error: 'Teacher not found in your school.' });
      return res.json({ success: true, message: `Reset ${u.fullName}'s password to 123456.` });
    }
    if (role === 'school_it') {
      const [u] = await updateReturning(
        db,
        schoolIt,
        { passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 },
        and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId))
      );
      if (!u) return res.status(404).json({ error: 'School IT Officer not found in your school.' });
      return res.json({ success: true, message: `Reset ${u.fullName}'s password to 123456.` });
    }
    if (role === 'parent') {
      const [u] = await updateReturning(
        db,
        parents,
        { passwordHash: hash, requiresReset: 1 },
        and(eq(parents.id, id), eq(parents.schoolId, schoolId))
      );
      if (!u) return res.status(404).json({ error: 'Parent not found in your school.' });
      return res.json({ success: true, message: `Reset ${u.fullName}'s password to 123456.` });
    }

    return res.status(400).json({ error: 'Unsupported role for password reset.' });
  } catch (err) {
    sendServerError(res, 'Headteacher password reset failed:', err);
  }
});

headteacherRouter.get('/operations/students', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    await ensureSchoolStudentsHaveSystemIds(schoolId);
    const academicYear = String(req.query.academicYear ?? '').trim();

    const previewYear =
      String(req.query.previewYear ?? '').trim() || academicYear || String(new Date().getFullYear());
    const [studentRows, enrollmentRows, gradeRows, classRows, parentLinkRows, parentRows, nextSystemId] =
      await Promise.all([
        db.select().from(students).where(eq(students.schoolId, schoolId)).orderBy(asc(students.fullName)),
        db
          .select()
          .from(studentEnrollments)
          .where(eq(studentEnrollments.schoolId, schoolId))
          .orderBy(desc(studentEnrollments.id)),
        db.select().from(gradeLevels).where(eq(gradeLevels.schoolId, schoolId)).orderBy(asc(gradeLevels.gradeName)),
        db.select().from(classNames).where(eq(classNames.schoolId, schoolId)).orderBy(asc(classNames.className)),
        db.select().from(parentStudents).where(eq(parentStudents.schoolId, schoolId)),
        db.select().from(parents).where(eq(parents.schoolId, schoolId)),
        previewNextStudentSystemIdForSchool(schoolId, previewYear),
      ]);

    const parentMap = new Map(parentRows.map((p) => [p.id, p]));
    const years = Array.from(new Set(enrollmentRows.map((e) => e.academicYear))).sort((a, b) =>
      b.localeCompare(a)
    );

    const list = studentRows
      .map((s) => {
        const allEnrs = enrollmentRows.filter((e) => e.studentId === s.id);
        const matchedEnr = academicYear
          ? allEnrs.find((e) => e.academicYear === academicYear)
          : allEnrs[0];
        if (academicYear && !matchedEnr) return null;

        const linkedParents = parentLinkRows
          .filter((l) => l.studentId === s.id)
          .map((l) => parentMap.get(l.parentId))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .map((p) => ({
            id: p.id,
            fullName: p.fullName,
            phoneNumber: p.phoneNumber,
            email: p.email,
            relationship: p.relationship,
          }));

        return {
          id: s.id,
          studentIdNumber: s.studentIdNumber,
          fullName: toUpperName(s.fullName),
          gender: s.gender,
          dob: s.dob,
          status: s.status,
          createdAt: s.createdAt,
          enrollmentId: matchedEnr?.id ?? null,
          academicYear: matchedEnr?.academicYear ?? '',
          gradeLevel: matchedEnr?.gradeLevel ?? '',
          className: matchedEnr?.className ?? '',
          promotionStatus: matchedEnr?.promotionStatus ?? 'Pending',
          verificationStatus: matchedEnr?.verificationStatus ?? 'Verified',
          enrollments: allEnrs.map((e) => ({
            id: e.id,
            academicYear: e.academicYear,
            gradeLevel: e.gradeLevel,
            className: e.className,
            promotionStatus: e.promotionStatus,
            verificationStatus: e.verificationStatus,
          })),
          linkedParents,
        };
      })
      .filter(Boolean);

    res.json({ students: list, grades: gradeRows, classes: classRows, years, nextSystemId });
  } catch (err) {
    sendServerError(res, 'Headteacher fetch students failed:', err);
  }
});

headteacherRouter.get('/operations/students/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: 'Valid student ID is required.' });

    const [student] = await db
      .select()
      .from(students)
      .where(and(eq(students.id, studentId), eq(students.schoolId, schoolId)))
      .limit(1);
    if (!student) return res.status(404).json({ error: 'Student not found in your school.' });

    const [enrollmentRows, parentLinks, parentRows, markRows, subjectRows] = await Promise.all([
      db
        .select()
        .from(studentEnrollments)
        .where(and(eq(studentEnrollments.studentId, studentId), eq(studentEnrollments.schoolId, schoolId)))
        .orderBy(desc(studentEnrollments.academicYear), desc(studentEnrollments.id)),
      db
        .select()
        .from(parentStudents)
        .where(and(eq(parentStudents.studentId, studentId), eq(parentStudents.schoolId, schoolId))),
      db.select().from(parents).where(eq(parents.schoolId, schoolId)),
      db
        .select()
        .from(marks)
        .where(and(eq(marks.studentId, studentId), eq(marks.schoolId, schoolId))),
      db.select().from(subjects).where(eq(subjects.schoolId, schoolId)),
    ]);

    const parentMap = new Map(parentRows.map((p) => [p.id, p]));
    const subMap = new Map(subjectRows.map((s) => [s.id, s]));

    const linkedParents = parentLinks
      .map((l) => parentMap.get(l.parentId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({
        id: p.id,
        fullName: p.fullName,
        phoneNumber: p.phoneNumber,
        email: p.email,
        relationship: p.relationship,
      }));

    const recentMarks = markRows.slice(0, 40).map((m) => ({
      id: m.id,
      academicYear: m.academicYear,
      term: m.term,
      assessmentType: m.assessmentType,
      subjectName: subMap.get(m.subjectId)?.subjectName ?? 'Unknown',
      score: m.score,
      absent: m.absent === 1,
    }));

    res.json({
      student: {
        id: student.id,
        studentIdNumber: student.studentIdNumber,
        fullName: toUpperName(student.fullName),
        gender: student.gender,
        dob: student.dob,
        status: student.status,
        createdAt: student.createdAt,
      },
      enrollments: enrollmentRows,
      linkedParents,
      recentMarks,
    });
  } catch (err) {
    sendServerError(res, 'Headteacher student detail fetch failed:', err);
  }
});

headteacherRouter.post('/operations/students', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const result = await enrollSingleStudentForSchool({
      schoolId,
      fullName: String(req.body?.fullName ?? ''),
      gender: String(req.body?.gender ?? ''),
      dob: String(req.body?.dob ?? '').trim() || null,
      gradeLevel: String(req.body?.gradeLevel ?? ''),
      className: String(req.body?.className ?? ''),
      academicYear: String(req.body?.academicYear ?? new Date().getFullYear()),
    });

    res.status(201).json({
      ...result,
      message: `Enrolled ${result.student.fullName} (${result.student.studentIdNumber}) into ${result.enrollment.gradeLevel} ${result.enrollment.className}.`,
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, 'Headteacher enroll student failed:', err);
  }
});

headteacherRouter.post('/operations/students/import', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const createdStudents = await importStudentsFromRowsForSchool(schoolId, rawRows);

    res.status(201).json({
      importedCount: createdStudents.length,
      students: createdStudents,
      message: `Successfully enrolled ${createdStudents.length} ${createdStudents.length === 1 ? 'student' : 'students'} and assigned System ID numbers.`,
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({
        error: err.message,
        ...(err.rowErrors ? { rowErrors: err.rowErrors } : {}),
      });
    }
    sendServerError(res, 'Headteacher Excel student import failed:', err);
  }
});

headteacherRouter.post('/operations/students/promote', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const studentIds: number[] = Array.isArray(req.body?.studentIds)
      ? req.body.studentIds.map(Number).filter((n: number) => n > 0)
      : Number(req.body?.studentId) > 0
      ? [Number(req.body.studentId)]
      : [];

    const nextGrade = String(req.body?.nextGrade ?? '').trim();
    const nextClass = String(req.body?.nextClass ?? '').trim();
    const nextYear = String(req.body?.nextYear ?? '').trim();
    const status = String(req.body?.status ?? 'Promoted').trim();

    if (studentIds.length === 0 || (status !== 'Graduated' && (!nextGrade || !nextClass || !nextYear))) {
      return res
        .status(400)
        .json({ error: 'Select students, target academic year, and destination grade/class.' });
    }

    const validStudents = await db
      .select({ id: students.id })
      .from(students)
      .where(and(eq(students.schoolId, schoolId), inArray(students.id, studentIds)));

    if (validStudents.length === 0) {
      return res.status(404).json({ error: 'No matching students found in your school.' });
    }

    let processed = 0;
    for (const s of validStudents) {
      const [latest] = await db
        .select()
        .from(studentEnrollments)
        .where(and(eq(studentEnrollments.studentId, s.id), eq(studentEnrollments.schoolId, schoolId)))
        .orderBy(desc(studentEnrollments.id))
        .limit(1);

      if (latest) {
        await db
          .update(studentEnrollments)
          .set({ promotionStatus: status })
          .where(eq(studentEnrollments.id, latest.id));
      }

      await db
        .update(students)
        .set({ status: status === 'Graduated' ? 'graduated' : 'active' })
        .where(and(eq(students.id, s.id), eq(students.schoolId, schoolId)));

      if (status !== 'Graduated') {
        const [dup] = await db
          .select()
          .from(studentEnrollments)
          .where(
            and(
              eq(studentEnrollments.studentId, s.id),
              eq(studentEnrollments.academicYear, nextYear),
              eq(studentEnrollments.schoolId, schoolId)
            )
          )
          .limit(1);

        if (!dup) {
          await db.insert(studentEnrollments).values({
            studentId: s.id,
            schoolId,
            academicYear: nextYear,
            gradeLevel: nextGrade,
            className: nextClass,
            promotionStatus: 'Pending',
            verificationStatus: 'Verified',
          });
        }
      }
      processed++;
    }

    res.json({ success: true, processed, message: `Updated promotion status for ${processed} learner(s).` });
  } catch (err) {
    sendServerError(res, 'Headteacher bulk promote failed:', err);
  }
});

headteacherRouter.post('/operations/setup/subjects', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const subjectName = String(req.body?.subjectName ?? '').trim();
    const shortName =
      String(req.body?.shortName ?? '').trim().toUpperCase() ||
      subjectName.slice(0, 4).toUpperCase();
    if (!subjectName) return res.status(400).json({ error: 'Subject name is required.' });

    const [dup] = await db
      .select()
      .from(subjects)
      .where(and(eq(subjects.schoolId, schoolId), ciLike(subjects.subjectName, subjectName)))
      .limit(1);
    if (dup) return res.status(409).json({ error: `Subject '${subjectName}' already exists.` });

    const [created] = await insertReturning(db, subjects, {
      schoolId,
      subjectName,
      shortName,
    });
    res.status(201).json({ subject: created });
  } catch (err) {
    sendServerError(res, 'Headteacher add subject failed:', err);
  }
});

headteacherRouter.post('/operations/debs-followups/:id/respond', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid follow-up ID is required.' });
    const schoolId = req.dbUser!.linkedSchoolId!;
    const schoolResponse = String(req.body?.schoolResponse ?? '').trim();
    if (!schoolResponse) {
      return res.status(400).json({ error: 'Response text is required.' });
    }

    const [updated] = await updateReturning(
      db,
      debsFollowups,
      { schoolResponse, status: 'acknowledged' },
      and(eq(debsFollowups.id, id), eq(debsFollowups.schoolId, schoolId))
    );

    if (!updated) return res.status(404).json({ error: 'Follow-up notice not found.' });
    res.json({ followup: updated });
  } catch (err) {
    sendServerError(res, 'Respond to DEBS follow-up failed:', err);
  }
});

headteacherRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'headteacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: school?.schoolName || 'School Cohort',
      schoolIds: [schoolId],
      academicYear: String(req.query.academicYear ?? '').trim() || undefined,
      gradeLevel: String(req.query.gradeLevel ?? '').trim() || undefined,
      assessmentType: String(req.query.assessmentType ?? 'Consolidated').trim(),
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, 'Headteacher result comparison failed:', err);
  }
});

