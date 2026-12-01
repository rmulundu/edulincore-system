import bcrypt from 'bcryptjs';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/index.ts';
import {
  classNames,
  gradeLevels,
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
import { validateTeacherGradeSection } from '../lib/grading.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { buildResultComparisonAnalysis } from '../services/analyticsService.ts';
import { buildClassAcademicData, buildClassPerformanceAnalysis } from '../services/reportService.ts';
import {
  createSchoolItAccount,
  enrollSingleStudentForSchool,
  importStudentsFromRowsForSchool,
  revokeSchoolItSession,
  ServiceValidationError,
} from '../services/schoolManagementService.ts';
import { parsePositiveInt, requireRole, sendServerError } from './helpers.ts';

export const itRouter = Router();

itRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const plan = school?.pricingPlanId
      ? (await db.select().from(pricingPlans).where(eq(pricingPlans.id, school.pricingPlanId)).limit(1))[0] ?? null
      : null;

    const payments = await db
      .select()
      .from(schoolPayments)
      .where(eq(schoolPayments.schoolId, schoolId))
      .orderBy(desc(schoolPayments.id));

    const submissions = await db
      .select()
      .from(schoolPaymentSubmissions)
      .where(eq(schoolPaymentSubmissions.schoolId, schoolId))
      .orderBy(desc(schoolPaymentSubmissions.submittedAt));

    const [
      [{ value: gradesCount }],
      [{ value: classesCount }],
      [{ value: subjectsCount }],
      [{ value: teachersCount }],
      [{ value: studentsCount }],
      [{ value: parentsCount }],
      [{ value: assignmentsCount }],
      [{ value: assistantsCount }],
      [currentOfficer],
    ] = await Promise.all([
      db.select({ value: count() }).from(gradeLevels).where(eq(gradeLevels.schoolId, schoolId)),
      db.select({ value: count() }).from(classNames).where(eq(classNames.schoolId, schoolId)),
      db.select({ value: count() }).from(subjects).where(eq(subjects.schoolId, schoolId)),
      db.select({ value: count() }).from(teachers).where(eq(teachers.schoolId, schoolId)),
      db.select({ value: count() }).from(students).where(eq(students.schoolId, schoolId)),
      db.select({ value: count() }).from(parents).where(eq(parents.schoolId, schoolId)),
      db.select({ value: count() }).from(teacherAssignments).where(eq(teacherAssignments.schoolId, schoolId)),
      db
        .select({ value: count() })
        .from(schoolIt)
        .where(and(eq(schoolIt.schoolId, schoolId), eq(schoolIt.roleType, 'assistant'))),
      req.dbUser?.linkedEntityId
        ? db
            .select({
              id: schoolIt.id,
              fullName: schoolIt.fullName,
              roleType: schoolIt.roleType,
            })
            .from(schoolIt)
            .where(and(eq(schoolIt.id, req.dbUser.linkedEntityId), eq(schoolIt.schoolId, schoolId)))
            .limit(1)
        : Promise.resolve([undefined]),
    ]);

    const totalDue = payments.reduce((sum, p) => sum + Number(p.amountDue || 0), 0);
    const totalPaid = payments.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
    const balance = Math.max(0, totalDue - totalPaid);

    res.json({
      school,
      currentOfficer: currentOfficer ?? null,
      pricingPlan: plan,
      billing: {
        totalDue,
        totalPaid,
        balance,
        pendingSubmissions: submissions.filter((s) => s.verificationStatus === 'pending').length,
      },
      payments,
      submissions,
      counts: {
        grades: Number(gradesCount),
        classes: Number(classesCount),
        subjects: Number(subjectsCount),
        teachers: Number(teachersCount),
        students: Number(studentsCount),
        parents: Number(parentsCount),
        assignments: Number(assignmentsCount),
        assistants: Number(assistantsCount),
      },
    });
  } catch (err) {
    sendServerError(res, 'IT dashboard failed:', err);
  }
});

itRouter.post('/payment-submissions', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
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
          'Demo school accounts cannot submit billing payment proofs. Contact the Super Admin for activation.',
      });
    }

    const amount = Number(req.body?.amount);
    const transactionReference = String(req.body?.transactionReference ?? '').trim();
    const paymentMessage = String(req.body?.paymentMessage ?? '').trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? '').trim() || null;
    const schoolPaymentId = Number(req.body?.schoolPaymentId || 0) || null;

    if (!Number.isFinite(amount) || amount <= 0 || !transactionReference) {
      return res.status(400).json({ error: 'Valid amount and transaction reference are required.' });
    }

    const [created] = await db
      .insert(schoolPaymentSubmissions)
      .values({
        schoolId,
        schoolPaymentId,
        amount,
        transactionReference,
        paymentMessage,
        paymentDate,
        submittedBy: req.dbUser!.linkedEntityId,
        submittedRole: 'school_it',
        verificationStatus: 'pending',
      })
      .returning();

    res.status(201).json({ submission: created });
  } catch (err) {
    sendServerError(res, 'IT payment submission failed:', err);
  }
});

// Grades CRUD
itRouter.get('/setup/grades', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const rows = await db
      .select()
      .from(gradeLevels)
      .where(eq(gradeLevels.schoolId, schoolId))
      .orderBy(asc(gradeLevels.gradeName));
    res.json({ grades: rows });
  } catch (err) {
    sendServerError(res, 'Fetch grades failed:', err);
  }
});

itRouter.post('/setup/grades', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const gradeName = String(req.body?.gradeName ?? '').trim();
    if (!gradeName) return res.status(400).json({ error: 'Grade name is required.' });

    const [existing] = await db
      .select()
      .from(gradeLevels)
      .where(and(eq(gradeLevels.schoolId, schoolId), ilike(gradeLevels.gradeName, gradeName)))
      .limit(1);
    if (existing) return res.status(409).json({ error: `Grade level '${gradeName}' already exists.` });

    const [created] = await db.insert(gradeLevels).values({ schoolId, gradeName }).returning();
    await db.update(schools).set({ gradeSetupDone: 1 }).where(eq(schools.id, schoolId));
    res.status(201).json({ grade: created });
  } catch (err) {
    sendServerError(res, 'Add grade failed:', err);
  }
});

itRouter.put('/setup/grades/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid grade ID.' });
    const gradeName = String(req.body?.gradeName ?? '').trim();
    if (!gradeName) return res.status(400).json({ error: 'Grade name is required.' });
    const [updated] = await db
      .update(gradeLevels)
      .set({ gradeName })
      .where(and(eq(gradeLevels.id, id), eq(gradeLevels.schoolId, schoolId)))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Grade level not found.' });
    res.json({ grade: updated });
  } catch (err) {
    sendServerError(res, 'Update grade failed:', err);
  }
});

itRouter.delete('/setup/grades/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid grade ID.' });
    const [deleted] = await db
      .delete(gradeLevels)
      .where(and(eq(gradeLevels.id, id), eq(gradeLevels.schoolId, schoolId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Grade level not found.' });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete grade failed:', err);
  }
});

// Classes CRUD
itRouter.get('/setup/classes', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const rows = await db
      .select()
      .from(classNames)
      .where(eq(classNames.schoolId, schoolId))
      .orderBy(asc(classNames.className));
    res.json({ classes: rows });
  } catch (err) {
    sendServerError(res, 'Fetch classes failed:', err);
  }
});

itRouter.post('/setup/classes', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const className = String(req.body?.className ?? '').trim();
    if (!className) return res.status(400).json({ error: 'Class name is required.' });

    const [existing] = await db
      .select()
      .from(classNames)
      .where(and(eq(classNames.schoolId, schoolId), ilike(classNames.className, className)))
      .limit(1);
    if (existing) return res.status(409).json({ error: `Class '${className}' already exists.` });

    const [created] = await db.insert(classNames).values({ schoolId, className }).returning();
    res.status(201).json({ classItem: created });
  } catch (err) {
    sendServerError(res, 'Add class failed:', err);
  }
});

itRouter.put('/setup/classes/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid class ID.' });
    const className = String(req.body?.className ?? '').trim();
    if (!className) return res.status(400).json({ error: 'Class name is required.' });
    const [updated] = await db
      .update(classNames)
      .set({ className })
      .where(and(eq(classNames.id, id), eq(classNames.schoolId, schoolId)))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Class not found.' });
    res.json({ classItem: updated });
  } catch (err) {
    sendServerError(res, 'Update class failed:', err);
  }
});

itRouter.delete('/setup/classes/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid class ID.' });
    const [deleted] = await db
      .delete(classNames)
      .where(and(eq(classNames.id, id), eq(classNames.schoolId, schoolId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Class not found.' });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete class failed:', err);
  }
});

// Subjects CRUD
itRouter.get('/setup/subjects', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const rows = await db
      .select()
      .from(subjects)
      .where(eq(subjects.schoolId, schoolId))
      .orderBy(asc(subjects.subjectName));
    res.json({ subjects: rows });
  } catch (err) {
    sendServerError(res, 'Fetch subjects failed:', err);
  }
});

itRouter.post('/setup/subjects', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const subjectName = String(req.body?.subjectName ?? '').trim();
    const shortName =
      String(req.body?.shortName ?? '').trim().toUpperCase() ||
      subjectName.slice(0, 4).toUpperCase();
    if (!subjectName) return res.status(400).json({ error: 'Subject name is required.' });

    const [existing] = await db
      .select()
      .from(subjects)
      .where(and(eq(subjects.schoolId, schoolId), ilike(subjects.subjectName, subjectName)))
      .limit(1);
    if (existing) return res.status(409).json({ error: `Subject '${subjectName}' already exists.` });

    const [created] = await db
      .insert(subjects)
      .values({ schoolId, subjectName, shortName })
      .returning();
    res.status(201).json({ subject: created });
  } catch (err) {
    sendServerError(res, 'Add subject failed:', err);
  }
});

itRouter.put('/setup/subjects/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid subject ID.' });
    const subjectName = String(req.body?.subjectName ?? '').trim();
    const shortName = String(req.body?.shortName ?? '').trim().toUpperCase();
    if (!subjectName || !shortName) {
      return res.status(400).json({ error: 'Subject name and short name are required.' });
    }
    const [updated] = await db
      .update(subjects)
      .set({ subjectName, shortName })
      .where(and(eq(subjects.id, id), eq(subjects.schoolId, schoolId)))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Subject not found.' });
    res.json({ subject: updated });
  } catch (err) {
    sendServerError(res, 'Update subject failed:', err);
  }
});

itRouter.delete('/setup/subjects/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid subject ID.' });
    const [deleted] = await db
      .delete(subjects)
      .where(and(eq(subjects.id, id), eq(subjects.schoolId, schoolId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Subject not found.' });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete subject failed:', err);
  }
});

// Teachers & Assignments
itRouter.get('/teachers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [teacherRows, assignmentRows, subjectRows] = await Promise.all([
      db.select().from(teachers).where(eq(teachers.schoolId, schoolId)).orderBy(asc(teachers.fullName)),
      db.select().from(teacherAssignments).where(eq(teacherAssignments.schoolId, schoolId)),
      db.select().from(subjects).where(eq(subjects.schoolId, schoolId)),
    ]);
    const subMap = new Map(subjectRows.map((s) => [s.id, s]));

    const enriched = teacherRows.map((t) => {
      const myAssigns = assignmentRows
        .filter((a) => a.teacherId === t.id)
        .map((a) => ({
          ...a,
          subjectName: subMap.get(a.subjectId)?.subjectName ?? 'Unknown',
          shortName: subMap.get(a.subjectId)?.shortName ?? '',
        }));
      return {
        id: t.id,
        fullName: t.fullName,
        email: t.email,
        phoneNumber: t.phoneNumber,
        gender: t.gender,
        level: t.level,
        requiresReset: t.requiresReset,
        assignmentCount: myAssigns.length,
        assignments: myAssigns,
      };
    });

    res.json({ teachers: enriched });
  } catch (err) {
    sendServerError(res, 'Fetch IT teachers failed:', err);
  }
});

itRouter.post('/teachers', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const surname = String(req.body?.surname ?? '').trim().toUpperCase();
    const otherNames = String(req.body?.otherNames ?? '').trim();
    const fullName = String(req.body?.fullName ?? `${surname} ${otherNames}`).trim();
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? '').trim();
    const level = String(req.body?.level ?? 'secondary').trim();

    if (!fullName || !phoneNumber || !gender) {
      return res.status(400).json({ error: 'Full name, phone number, and gender are required.' });
    }

    const [dup] = await db
      .select({ id: teachers.id })
      .from(teachers)
      .where(
        and(
          eq(teachers.schoolId, schoolId),
          email
            ? or(eq(teachers.phoneNumber, phoneNumber), ilike(teachers.email, email))
            : eq(teachers.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dup) {
      return res
        .status(409)
        .json({ error: 'A teacher with this phone number or email already exists in this school.' });
    }

    const passwordHash = await bcrypt.hash('123456', 10);
    const [created] = await db
      .insert(teachers)
      .values({ schoolId, fullName, email, phoneNumber, gender, level, passwordHash, requiresReset: 1 })
      .returning();

    res.status(201).json({
      teacher: created,
      message: 'Teacher record added. Default password is set to 123456.',
    });
  } catch (err) {
    sendServerError(res, 'Create teacher failed:', err);
  }
});

itRouter.put('/teachers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid teacher ID.' });
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const gender = String(req.body?.gender ?? 'Male').trim() || 'Male';
    const level = String(req.body?.level ?? 'secondary').trim();
    const newPassword = String(req.body?.password ?? '');

    if (!fullName || !phoneNumber) {
      return res.status(400).json({ error: 'Name and phone number are required.' });
    }
    if (newPassword.trim() && newPassword.trim().length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const updateData: Partial<typeof teachers.$inferInsert> = {
      fullName,
      email,
      phoneNumber,
      gender,
      level,
    };
    if (newPassword.trim()) {
      updateData.passwordHash = await bcrypt.hash(newPassword.trim(), 10);
    }

    const [updated] = await db
      .update(teachers)
      .set(updateData)
      .where(and(eq(teachers.id, id), eq(teachers.schoolId, schoolId)))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Teacher not found in this school.' });

    res.json({ teacher: updated });
  } catch (err) {
    sendServerError(res, 'Update teacher failed:', err);
  }
});

itRouter.delete('/teachers/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid teacher ID.' });
    const [deleted] = await db
      .delete(teachers)
      .where(and(eq(teachers.id, id), eq(teachers.schoolId, schoolId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Teacher not found in this school.' });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete teacher failed:', err);
  }
});

itRouter.get('/assignments', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [[school], teacherRows, gradeRows, classRows, subjectRows, assignRows] = await Promise.all([
      db.select({ schoolLevel: schools.schoolLevel }).from(schools).where(eq(schools.id, schoolId)).limit(1),
      db.select().from(teachers).where(eq(teachers.schoolId, schoolId)).orderBy(asc(teachers.fullName)),
      db.select().from(gradeLevels).where(eq(gradeLevels.schoolId, schoolId)).orderBy(asc(gradeLevels.gradeName)),
      db.select().from(classNames).where(eq(classNames.schoolId, schoolId)).orderBy(asc(classNames.className)),
      db.select().from(subjects).where(eq(subjects.schoolId, schoolId)).orderBy(asc(subjects.subjectName)),
      db.select().from(teacherAssignments).where(eq(teacherAssignments.schoolId, schoolId)).orderBy(desc(teacherAssignments.createdAt)),
    ]);

    const tMap = new Map(teacherRows.map((t) => [t.id, t]));
    const sMap = new Map(subjectRows.map((s) => [s.id, s.subjectName]));

    res.json({
      schoolLevel: school?.schoolLevel ?? 'secondary',
      teachers: teacherRows,
      grades: gradeRows,
      classes: classRows,
      subjects: subjectRows,
      assignments: assignRows.map((a) => ({
        ...a,
        teacherName: tMap.get(a.teacherId)?.fullName ?? 'Unknown',
        teacherLevel: tMap.get(a.teacherId)?.level ?? 'secondary',
        subjectName: sMap.get(a.subjectId) ?? 'Unknown',
      })),
    });
  } catch (err) {
    sendServerError(res, 'Fetch assignments failed:', err);
  }
});

itRouter.post('/assignments', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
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

    const [existing] = await db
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

    if (existing) {
      return res.status(409).json({ error: 'This assignment already exists for the selected teacher.' });
    }

    const [created] = await db
      .insert(teacherAssignments)
      .values({ schoolId, teacherId, subjectId, gradeLevel, className })
      .returning();

    res.status(201).json({ assignment: created });
  } catch (err) {
    sendServerError(res, 'Create assignment failed:', err);
  }
});

itRouter.delete('/assignments/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid assignment ID.' });
    const [existing] = await db
      .select()
      .from(teacherAssignments)
      .where(and(eq(teacherAssignments.id, id), eq(teacherAssignments.schoolId, schoolId)))
      .limit(1);

    if (!existing) {
      return res.status(404).json({ error: 'Subject assignment not found.' });
    }

    await db
      .delete(teacherAssignments)
      .where(and(eq(teacherAssignments.id, id), eq(teacherAssignments.schoolId, schoolId)));
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete assignment failed:', err);
  }
});

// Students & Enrollments
itRouter.get('/students', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [studentRows, enrollmentRows, gradeRows, classRows] = await Promise.all([
      db.select().from(students).where(eq(students.schoolId, schoolId)).orderBy(asc(students.fullName)),
      db.select().from(studentEnrollments).where(eq(studentEnrollments.schoolId, schoolId)).orderBy(desc(studentEnrollments.id)),
      db.select().from(gradeLevels).where(eq(gradeLevels.schoolId, schoolId)).orderBy(asc(gradeLevels.gradeName)),
      db.select().from(classNames).where(eq(classNames.schoolId, schoolId)).orderBy(asc(classNames.className)),
    ]);

    const latestEnrollmentMap = new Map<number, typeof studentEnrollments.$inferSelect>();
    for (const enr of enrollmentRows) {
      if (!latestEnrollmentMap.has(enr.studentId)) {
        latestEnrollmentMap.set(enr.studentId, enr);
      }
    }

    const years = Array.from(new Set(enrollmentRows.map((e) => e.academicYear))).sort((a, b) =>
      b.localeCompare(a)
    );

    const list = studentRows.map((s) => {
      const enr = latestEnrollmentMap.get(s.id);
      return {
        ...s,
        enrollmentId: enr?.id ?? null,
        academicYear: enr?.academicYear ?? '',
        gradeLevel: enr?.gradeLevel ?? '',
        className: enr?.className ?? '',
        promotionStatus: enr?.promotionStatus ?? 'Pending',
        verificationStatus: enr?.verificationStatus ?? 'Verified',
      };
    });

    res.json({ students: list, grades: gradeRows, classes: classRows, years });
  } catch (err) {
    sendServerError(res, 'Fetch students failed:', err);
  }
});

itRouter.post('/students/enroll', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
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
      studentIdNumber: String(req.body?.studentIdNumber ?? ''),
    });

    res.status(201).json(result);
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, 'Enroll student failed:', err);
  }
});

itRouter.post('/students/import', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const createdStudents = await importStudentsFromRowsForSchool(schoolId, rawRows);

    res.status(201).json({
      importedCount: createdStudents.length,
      message: `Successfully enrolled ${createdStudents.length} ${createdStudents.length === 1 ? 'student' : 'students'} from Excel.`,
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({
        error: err.message,
        ...(err.rowErrors ? { rowErrors: err.rowErrors } : {}),
      });
    }
    sendServerError(res, 'Bulk student Excel import failed:', err);
  }
});

itRouter.put('/students/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: 'Invalid student ID.' });
    const fullName = String(req.body?.fullName ?? '').trim().toUpperCase();
    const gender = String(req.body?.gender ?? '').trim();
    const dob = String(req.body?.dob ?? '').trim() || null;
    const gradeLevel = String(req.body?.gradeLevel ?? '').trim();
    const className = String(req.body?.className ?? '').trim();
    const academicYear = String(req.body?.academicYear ?? '').trim();

    if (!fullName || !gender) {
      return res.status(400).json({ error: 'Student full name and gender are required.' });
    }

    const [updatedStudent] = await db
      .update(students)
      .set({ fullName, gender, dob })
      .where(and(eq(students.id, studentId), eq(students.schoolId, schoolId)))
      .returning();
    if (!updatedStudent) {
      return res.status(404).json({ error: 'Student not found in this school.' });
    }

    if (gradeLevel && className && academicYear) {
      const [existingEnr] = await db
        .select()
        .from(studentEnrollments)
        .where(
          and(
            eq(studentEnrollments.studentId, studentId),
            eq(studentEnrollments.academicYear, academicYear),
            eq(studentEnrollments.schoolId, schoolId)
          )
        )
        .limit(1);

      if (existingEnr) {
        await db
          .update(studentEnrollments)
          .set({ gradeLevel, className })
          .where(eq(studentEnrollments.id, existingEnr.id));
      } else {
        await db.insert(studentEnrollments).values({
          studentId,
          schoolId,
          academicYear,
          gradeLevel,
          className,
          verificationStatus: 'Verified',
        });
      }
    }

    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Update student failed:', err);
  }
});

itRouter.post('/students/:id/promote', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: 'Invalid student ID.' });
    const nextGrade = String(req.body?.nextGrade ?? '').trim();
    const nextClass = String(req.body?.nextClass ?? '').trim();
    const nextYear = String(req.body?.nextYear ?? '').trim();
    const status = String(req.body?.status ?? 'Promoted').trim();

    if (status !== 'Graduated' && (!nextGrade || !nextClass || !nextYear)) {
      return res.status(400).json({ error: 'Target grade, class, and academic year are required.' });
    }

    const [studentRecord] = await db
      .select({ id: students.id })
      .from(students)
      .where(and(eq(students.id, studentId), eq(students.schoolId, schoolId)))
      .limit(1);
    if (!studentRecord) {
      return res.status(404).json({ error: 'Student not found in this school.' });
    }

    const [latest] = await db
      .select()
      .from(studentEnrollments)
      .where(and(eq(studentEnrollments.studentId, studentId), eq(studentEnrollments.schoolId, schoolId)))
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
      .where(and(eq(students.id, studentId), eq(students.schoolId, schoolId)));

    if (status !== 'Graduated') {
      const [dup] = await db
        .select()
        .from(studentEnrollments)
        .where(
          and(
            eq(studentEnrollments.studentId, studentId),
            eq(studentEnrollments.academicYear, nextYear),
            eq(studentEnrollments.schoolId, schoolId)
          )
        )
        .limit(1);

      if (!dup) {
        await db.insert(studentEnrollments).values({
          studentId,
          schoolId,
          academicYear: nextYear,
          gradeLevel: nextGrade,
          className: nextClass,
          promotionStatus: 'Pending',
          verificationStatus: 'Verified',
        });
      }
    }

    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Promote student failed:', err);
  }
});

itRouter.delete('/students/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: 'Invalid student ID.' });
    const [deleted] = await db
      .delete(students)
      .where(and(eq(students.id, studentId), eq(students.schoolId, schoolId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Student not found in this school.' });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Delete student failed:', err);
  }
});

// Parents Management by School IT
itRouter.get('/parents', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const [parentRows, linkRows, studentRows] = await Promise.all([
      db.select().from(parents).where(eq(parents.schoolId, schoolId)).orderBy(asc(parents.fullName)),
      db.select().from(parentStudents).where(eq(parentStudents.schoolId, schoolId)),
      db.select().from(students).where(eq(students.schoolId, schoolId)).orderBy(asc(students.fullName)),
    ]);
    const studentMap = new Map(studentRows.map((s) => [s.id, s]));

    res.json({
      parents: parentRows.map((p) => ({
        id: p.id,
        fullName: p.fullName,
        phoneNumber: p.phoneNumber,
        email: p.email,
        relationship: p.relationship,
        children: linkRows
          .filter((l) => l.parentId === p.id)
          .map((l) => studentMap.get(l.studentId))
          .filter(Boolean),
      })),
      students: studentRows,
    });
  } catch (err) {
    sendServerError(res, 'Fetch parents failed:', err);
  }
});

itRouter.post('/parents', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const fullName = String(req.body?.fullName ?? '').trim();
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const email = String(req.body?.email ?? '').trim() || null;
    const relationship = String(req.body?.relationship ?? 'Parent/Guardian').trim();
    const studentId = Number(req.body?.studentId || 0);

    if (!fullName || !phoneNumber) {
      return res.status(400).json({ error: 'Parent full name and phone number are required.' });
    }

    const [dupParent] = await db
      .select({ id: parents.id })
      .from(parents)
      .where(
        and(
          eq(parents.schoolId, schoolId),
          email
            ? or(eq(parents.phoneNumber, phoneNumber), ilike(parents.email, email))
            : eq(parents.phoneNumber, phoneNumber)
        )
      )
      .limit(1);
    if (dupParent) {
      return res
        .status(409)
        .json({ error: 'A parent/guardian with this phone number or email already exists.' });
    }

    if (studentId > 0) {
      const [validChild] = await db
        .select({ id: students.id })
        .from(students)
        .where(and(eq(students.id, studentId), eq(students.schoolId, schoolId)))
        .limit(1);
      if (!validChild) {
        return res.status(404).json({ error: 'Selected student was not found in this school.' });
      }
    }

    const passwordHash = await bcrypt.hash('123456', 10);
    const [created] = await db
      .insert(parents)
      .values({ schoolId, fullName, phoneNumber, email, relationship, passwordHash })
      .returning();

    if (studentId > 0) {
      await db.insert(parentStudents).values({ schoolId, parentId: created.id, studentId });
    }

    res.status(201).json({
      parent: created,
      message: 'Parent/guardian registered with default password 123456.',
    });
  } catch (err) {
    sendServerError(res, 'Register parent failed:', err);
  }
});

itRouter.post('/parents/:id/link-student', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const parentId = parsePositiveInt(req.params.id);
    const studentId = parsePositiveInt(req.body?.studentId);
    if (!parentId || !studentId) {
      return res.status(400).json({ error: 'Valid parent and student IDs are required.' });
    }
    const [existing] = await db
      .select()
      .from(parentStudents)
      .where(
        and(
          eq(parentStudents.schoolId, schoolId),
          eq(parentStudents.parentId, parentId),
          eq(parentStudents.studentId, studentId)
        )
      )
      .limit(1);
    if (!existing) {
      await db.insert(parentStudents).values({ schoolId, parentId, studentId });
    }
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Link parent student failed:', err);
  }
});

// IT Reports
itRouter.get('/reports/filters', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const enrRows = await db
      .select()
      .from(studentEnrollments)
      .where(eq(studentEnrollments.schoolId, schoolId));

    const filteredEnr = enrRows.filter((e) => e.gradeLevel.trim() !== '77');
    const years = Array.from(new Set(filteredEnr.map((e) => e.academicYear))).sort((a, b) =>
      b.localeCompare(a)
    );
    const grades = Array.from(new Set(filteredEnr.map((e) => e.gradeLevel))).sort();
    const classesByGrade: Record<string, string[]> = {};
    for (const e of filteredEnr) {
      if (!classesByGrade[e.gradeLevel]) classesByGrade[e.gradeLevel] = [];
      if (!classesByGrade[e.gradeLevel].includes(e.className)) {
        classesByGrade[e.gradeLevel].push(e.className);
      }
    }
    for (const k of Object.keys(classesByGrade)) classesByGrade[k].sort();

    res.json({ years, grades, classesByGrade });
  } catch (err) {
    sendServerError(res, 'Report filters failed:', err);
  }
});

itRouter.get('/reports/reportcards', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const academicYear = String(req.query.academicYear ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const gradeLevel = String(req.query.gradeLevel ?? '');
    const className = String(req.query.className ?? '');

    if (!gradeLevel || !className) {
      return res.status(400).json({ error: 'Grade level and class are required.' });
    }

    const data = await buildClassAcademicData(schoolId, academicYear, term, gradeLevel, className);
    res.json({ ...data, academicYear, term, gradeLevel, className });
  } catch (err) {
    sendServerError(res, 'Report cards generation failed:', err);
  }
});

itRouter.get('/reports/scoresheets', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const academicYear = String(req.query.academicYear ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const gradeLevel = String(req.query.gradeLevel ?? '');
    const className = String(req.query.className ?? '');

    if (!gradeLevel || !className) {
      return res.status(400).json({ error: 'Grade level and class are required.' });
    }

    const data = await buildClassAcademicData(schoolId, academicYear, term, gradeLevel, className);
    res.json({ ...data, academicYear, term, gradeLevel, className });
  } catch (err) {
    sendServerError(res, 'Score sheet generation failed:', err);
  }
});

itRouter.get('/reports/analysis', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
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
    sendServerError(res, 'Performance analysis failed:', err);
  }
});

// School IT Team & Assistant School IT Management
async function getCallerSchoolItRole(
  schoolId: number,
  entityId: number | null | undefined
): Promise<'primary' | 'assistant'> {
  if (!entityId) return 'assistant';
  const [row] = await db
    .select({ roleType: schoolIt.roleType })
    .from(schoolIt)
    .where(and(eq(schoolIt.id, entityId), eq(schoolIt.schoolId, schoolId)))
    .limit(1);
  return row?.roleType === 'assistant' ? 'assistant' : 'primary';
}

itRouter.get('/assistants', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const currentOfficerId = req.dbUser!.linkedEntityId ?? null;
    const rows = await db
      .select({
        id: schoolIt.id,
        schoolId: schoolIt.schoolId,
        fullName: schoolIt.fullName,
        email: schoolIt.email,
        phoneNumber: schoolIt.phoneNumber,
        gender: schoolIt.gender,
        roleType: schoolIt.roleType,
        isActive: schoolIt.isActive,
        requiresReset: schoolIt.requiresReset,
        forcePasswordChange: schoolIt.forcePasswordChange,
        createdAt: schoolIt.createdAt,
      })
      .from(schoolIt)
      .where(eq(schoolIt.schoolId, schoolId))
      .orderBy(asc(schoolIt.roleType), asc(schoolIt.fullName));

    const me = rows.find((r) => r.id === currentOfficerId);
    res.json({
      currentOfficerId,
      currentOfficerRoleType: me?.roleType === 'assistant' ? 'assistant' : 'primary',
      officers: rows.map((r) => ({
        ...r,
        requiresReset: r.requiresReset || r.forcePasswordChange,
      })),
    });
  } catch (err) {
    sendServerError(res, 'Fetch School IT team failed:', err);
  }
});

itRouter.post('/assistants', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== 'primary') {
      return res.status(403).json({
        error: 'Only a Senior School IT Officer or Headteacher can register an Assistant IT Officer.',
      });
    }

    const officer = await createSchoolItAccount({
      schoolId,
      fullName: String(req.body?.fullName ?? ''),
      phoneNumber: String(req.body?.phoneNumber ?? ''),
      email: String(req.body?.email ?? '').trim() || null,
      gender: String(req.body?.gender ?? 'Male'),
      roleType: 'assistant',
      password: String(req.body?.password ?? ''),
    });

    res.status(201).json({
      officer,
      message: `Assistant IT "${officer.fullName}" added. Default password is ${req.body?.password ? 'as configured' : '123456'} (password change enforced on first login).`,
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, 'Create Assistant IT failed:', err);
  }
});

itRouter.patch('/assistants/:id/status', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== 'primary') {
      return res.status(403).json({
        error: 'Only a Senior School IT Officer or Headteacher can change Assistant IT status.',
      });
    }

    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid officer ID is required.' });
    if (id === req.dbUser?.linkedEntityId) {
      return res.status(400).json({ error: 'You cannot deactivate your own active account.' });
    }

    const [target] = await db
      .select()
      .from(schoolIt)
      .where(and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId)))
      .limit(1);
    if (!target) return res.status(404).json({ error: 'Assistant IT account not found.' });
    if (target.roleType !== 'assistant') {
      return res.status(403).json({ error: 'Only Assistant IT accounts can be toggled here.' });
    }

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
    sendServerError(res, 'Toggle Assistant IT status failed:', err);
  }
});

itRouter.post('/assistants/:id/reset-password', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== 'primary') {
      return res.status(403).json({
        error: 'Only a Senior School IT Officer or Headteacher can reset Assistant IT passwords.',
      });
    }

    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid officer ID is required.' });

    const [target] = await db
      .select()
      .from(schoolIt)
      .where(and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId)))
      .limit(1);
    if (!target || target.roleType !== 'assistant') {
      return res.status(404).json({ error: 'Assistant IT account not found in your school.' });
    }

    const hash = await bcrypt.hash('123456', 10);
    await db
      .update(schoolIt)
      .set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 })
      .where(and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId)));

    res.json({ success: true, message: `Reset ${target.fullName}'s password to 123456.` });
  } catch (err) {
    sendServerError(res, 'Reset Assistant IT password failed:', err);
  }
});

itRouter.delete('/assistants/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== 'primary') {
      return res.status(403).json({
        error: 'Only a Senior School IT Officer or Headteacher can remove an Assistant IT account.',
      });
    }

    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid officer ID is required.' });
    if (id === req.dbUser?.linkedEntityId) {
      return res.status(400).json({ error: 'You cannot delete your own active account.' });
    }

    const [target] = await db
      .select()
      .from(schoolIt)
      .where(and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId)))
      .limit(1);
    if (!target || target.roleType !== 'assistant') {
      return res.status(404).json({ error: 'Assistant IT account not found in your school.' });
    }

    await revokeSchoolItSession(id);
    await db.delete(schoolIt).where(and(eq(schoolIt.id, id), eq(schoolIt.schoolId, schoolId)));
    res.json({ success: true, message: `Removed Assistant IT ${target.fullName}.` });
  } catch (err) {
    sendServerError(res, 'Delete Assistant School IT failed:', err);
  }
});

itRouter.get('/reports/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'school_it')) return;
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
    sendServerError(res, 'School IT result comparison failed:', err);
  }
});

