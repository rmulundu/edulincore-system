import { and, desc, eq, inArray } from 'drizzle-orm';
import { Router } from 'express';
import { ciLike } from '../db/compat.ts';
import { db } from '../db/index.ts';
import {
  parents,
  parentStudents,
  schools,
  studentEnrollments,
  students,
} from '../db/schema.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { buildResultComparisonAnalysis } from '../services/analyticsService.ts';
import { buildClassAcademicData } from '../services/reportService.ts';
import { parsePositiveInt, requireRole, sendServerError, toUpperName } from './helpers.ts';

export const parentRouter = Router();

parentRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'parent')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const parentId = req.dbUser!.linkedEntityId!;

    const [parent] = await db
      .select()
      .from(parents)
      .where(and(eq(parents.id, parentId), eq(parents.schoolId, schoolId)))
      .limit(1);

    if (!parent) return res.status(404).json({ error: 'Parent profile not found.' });

    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);

    const links = await db
      .select()
      .from(parentStudents)
      .where(and(eq(parentStudents.parentId, parentId), eq(parentStudents.schoolId, schoolId)));

    const childIds = links.map((l) => l.studentId);
    const childrenRows =
      childIds.length > 0
        ? await db.select().from(students).where(inArray(students.id, childIds))
        : [];

    const enrollments =
      childIds.length > 0
        ? await db
            .select()
            .from(studentEnrollments)
            .where(inArray(studentEnrollments.studentId, childIds))
            .orderBy(desc(studentEnrollments.academicYear))
        : [];

    const requestedStudentId = Number(req.query.studentId || 0);
    const selectedStudentId = childrenRows.some((c) => c.id === requestedStudentId)
      ? requestedStudentId
      : (childrenRows[0]?.id ?? 0);
    const selectedTerm = String(req.query.term ?? 'Term 1').trim();

    const childEnrollments = enrollments.filter((e) => e.studentId === selectedStudentId);
    const availableYears = Array.from(
      new Set(childEnrollments.map((e) => e.academicYear))
    ).sort((a, b) => b.localeCompare(a));
    const requestedYear = String(req.query.academicYear ?? '').trim();
    const activeEnrollment =
      (requestedYear ? childEnrollments.find((e) => e.academicYear === requestedYear) : undefined) ??
      childEnrollments[0];

    let reportCard = null;
    if (activeEnrollment && selectedStudentId) {
      const classData = await buildClassAcademicData(
        schoolId,
        activeEnrollment.academicYear,
        selectedTerm,
        activeEnrollment.gradeLevel,
        activeEnrollment.className
      );
      const childReport = classData.studentReports.find(
        (r) => r.studentId === selectedStudentId
      );
      if (childReport) {
        reportCard = {
          ...childReport,
          school: classData.school,
          term: selectedTerm,
        };
      }
    }

    res.json({
      parent: {
        id: parent.id,
        fullName: parent.fullName,
        phoneNumber: parent.phoneNumber,
        email: parent.email,
        relationship: parent.relationship,
      },
      school,
      children: childrenRows.map((c) => {
        const latest = enrollments.find((e) => e.studentId === c.id);
        return {
          ...c,
          fullName: toUpperName(c.fullName),
          gradeLevel: latest?.gradeLevel ?? '',
          className: latest?.className ?? '',
          academicYear: latest?.academicYear ?? '',
        };
      }),
      enrollments: childEnrollments,
      availableYears,
      activeYear: activeEnrollment?.academicYear ?? requestedYear ?? '2026',
      reportCard,
    });
  } catch (err) {
    sendServerError(res, 'Parent dashboard failed:', err);
  }
});

// Allow parent to link another child in the same school using Student ID Number
parentRouter.post('/link-child', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'parent')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const parentId = req.dbUser!.linkedEntityId!;
    const studentIdNumber = String(req.body?.studentIdNumber ?? '').trim();

    if (!studentIdNumber) {
      return res.status(400).json({ error: 'Student ID number is required.' });
    }

    const [student] = await db
      .select()
      .from(students)
      .where(
        and(
          eq(students.schoolId, schoolId),
          ciLike(students.studentIdNumber, studentIdNumber)
        )
      )
      .limit(1);

    if (!student) {
      return res
        .status(404)
        .json({ error: 'No student found with that ID number in your school.' });
    }

    const [existing] = await db
      .select()
      .from(parentStudents)
      .where(
        and(
          eq(parentStudents.schoolId, schoolId),
          eq(parentStudents.parentId, parentId),
          eq(parentStudents.studentId, student.id)
        )
      )
      .limit(1);

    if (!existing) {
      await db
        .insert(parentStudents)
        .values({ schoolId, parentId, studentId: student.id });
    }

    res.json({
      success: true,
      student: {
        ...student,
        fullName: toUpperName(student.fullName),
      },
    });
  } catch (err) {
    sendServerError(res, 'Link child failed:', err);
  }
});

parentRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'parent')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const parentId = req.dbUser!.linkedEntityId!;

    const links = await db
      .select()
      .from(parentStudents)
      .where(and(eq(parentStudents.parentId, parentId), eq(parentStudents.schoolId, schoolId)));

    const childIds = links.map((l) => l.studentId);
    const requestedChildId = parsePositiveInt(req.query.studentId);
    const selectedStudentId =
      requestedChildId && childIds.includes(requestedChildId)
        ? requestedChildId
        : childIds[0] ?? null;

    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const childEnr = selectedStudentId
      ? await db
          .select()
          .from(studentEnrollments)
          .where(
            and(
              eq(studentEnrollments.studentId, selectedStudentId),
              eq(studentEnrollments.schoolId, schoolId)
            )
          )
          .orderBy(desc(studentEnrollments.academicYear))
      : [];

    const academicYear =
      String(req.query.academicYear ?? '').trim() || childEnr[0]?.academicYear || undefined;
    const gradeLevel =
      String(req.query.gradeLevel ?? '').trim() || childEnr[0]?.gradeLevel || undefined;
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated').trim();

    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: school?.schoolName || 'Child School Cohort',
      schoolIds: [schoolId],
      studentId: selectedStudentId,
      academicYear,
      gradeLevel,
      assessmentType,
    });

    res.json(comparison);
  } catch (err) {
    sendServerError(res, 'Parent result comparison failed:', err);
  }
});

