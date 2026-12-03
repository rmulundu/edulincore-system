import { and, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/index.ts';
import { schools, studentEnrollments, students } from '../db/schema.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { buildResultComparisonAnalysis } from '../services/analyticsService.ts';
import { buildClassAcademicData } from '../services/reportService.ts';
import { requireRole, sendServerError, toUpperName } from './helpers.ts';

export const studentRouter = Router();

studentRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'student')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const studentId = req.dbUser!.linkedEntityId!;

    const [student] = await db
      .select()
      .from(students)
      .where(and(eq(students.id, studentId), eq(students.schoolId, schoolId)))
      .limit(1);

    if (!student) return res.status(404).json({ error: 'Student not found.' });

    const enrollments = await db
      .select()
      .from(studentEnrollments)
      .where(
        and(
          eq(studentEnrollments.studentId, studentId),
          eq(studentEnrollments.schoolId, schoolId)
        )
      )
      .orderBy(desc(studentEnrollments.academicYear));

    const hasExplicitYear =
      typeof req.query.academicYear === 'string' && req.query.academicYear.trim() !== '';
    const selectedYear = hasExplicitYear
      ? String(req.query.academicYear).trim()
      : (enrollments[0]?.academicYear ?? '2026');
    const selectedTerm = String(req.query.term ?? 'Term 1');

    const activeEnrollment = hasExplicitYear
      ? enrollments.find((e) => e.academicYear === selectedYear)
      : enrollments[0];

    let reportCard = null;
    if (activeEnrollment) {
      const classData = await buildClassAcademicData(
        schoolId,
        activeEnrollment.academicYear,
        selectedTerm,
        activeEnrollment.gradeLevel,
        activeEnrollment.className
      );
      const myReport = classData.studentReports.find((r) => r.studentId === studentId);
      if (myReport) {
        reportCard = {
          ...myReport,
          school: classData.school,
          term: selectedTerm,
        };
      }
    }

    res.json({
      student: {
        ...student,
        fullName: toUpperName(student.fullName),
      },
      enrollments,
      reportCard,
    });
  } catch (err) {
    sendServerError(res, 'Student dashboard failed:', err);
  }
});

studentRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'student')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const studentId = req.dbUser!.linkedEntityId!;
    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const enrollments = await db
      .select()
      .from(studentEnrollments)
      .where(and(eq(studentEnrollments.studentId, studentId), eq(studentEnrollments.schoolId, schoolId)))
      .orderBy(desc(studentEnrollments.academicYear));

    const academicYear =
      String(req.query.academicYear ?? '').trim() || enrollments[0]?.academicYear || undefined;
    const gradeLevel =
      String(req.query.gradeLevel ?? '').trim() || enrollments[0]?.gradeLevel || undefined;
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated').trim();

    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: school?.schoolName || 'My School Cohort',
      schoolIds: [schoolId],
      studentId,
      academicYear,
      gradeLevel,
      assessmentType,
    });

    res.json(comparison);
  } catch (err) {
    sendServerError(res, 'Student result comparison failed:', err);
  }
});

