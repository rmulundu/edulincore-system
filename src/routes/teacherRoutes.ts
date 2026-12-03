import { and, asc, eq, inArray, or, sql } from 'drizzle-orm';
import { Router } from 'express';
import { ciLike, upsertMarksChunk } from '../db/compat.ts';
import { db, withDbRetry } from '../db/index.ts';
import {
  marks,
  schools,
  studentEnrollments,
  students,
  subjects,
  teacherAssignments,
  teachers,
} from '../db/schema.ts';
import {
  ASSESSMENT_TYPES,
  calculateSubjectAverage,
  formatAssessmentMark,
  getGradeAndPoint,
  getSectionForGrade,
  getTeacherAnalysisScheme,
  isAbsentMark,
  isPrimaryGrade,
  MarkEntryLike,
  validateTeacherGradeSection,
} from '../lib/grading.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { buildResultComparisonAnalysis } from '../services/analyticsService.ts';
import { ensureSchoolStudentsHaveSystemIds } from '../services/schoolManagementService.ts';
import { requireRole, sendServerError, toUpperName } from './helpers.ts';

export const teacherRouter = Router();

teacherRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;

    const [[teacher], [school], assignRows, yearRows] = await Promise.all([
      db
        .select()
        .from(teachers)
        .where(and(eq(teachers.id, teacherId), eq(teachers.schoolId, schoolId)))
        .limit(1),
      db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
      db
        .select({
          id: teacherAssignments.id,
          gradeLevel: teacherAssignments.gradeLevel,
          className: teacherAssignments.className,
          subjectId: subjects.id,
          subjectName: subjects.subjectName,
          shortName: subjects.shortName,
        })
        .from(teacherAssignments)
        .innerJoin(subjects, eq(teacherAssignments.subjectId, subjects.id))
        .where(
          and(
            eq(teacherAssignments.teacherId, teacherId),
            eq(teacherAssignments.schoolId, schoolId)
          )
        )
        .orderBy(asc(teacherAssignments.gradeLevel), asc(teacherAssignments.className)),
      db
        .selectDistinct({ academicYear: studentEnrollments.academicYear })
        .from(studentEnrollments)
        .where(eq(studentEnrollments.schoolId, schoolId)),
    ]);

    const years = yearRows
      .map((e) => e.academicYear)
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a));

    let operatingLevel = 'primary';
    if (school?.schoolLevel === 'secondary') operatingLevel = 'secondary';
    else if (school?.schoolLevel === 'primary') operatingLevel = 'primary';
    else operatingLevel = teacher?.level === 'secondary' || teacher?.level === 'primary' ? teacher.level : assignRows.some((a) => !isPrimaryGrade(a.gradeLevel)) ? 'secondary' : 'primary';

    res.json({
      teacher: {
        id: teacher?.id,
        fullName: teacher?.fullName ? toUpperName(teacher.fullName) : undefined,
        phoneNumber: teacher?.phoneNumber,
        gender: teacher?.gender,
        level: teacher?.level,
      },
      school,
      operatingLevel,
      assignments: assignRows.map((a) => ({
        ...a,
        section: getSectionForGrade(a.gradeLevel),
      })),
      years: years.length > 0 ? years : [String(new Date().getFullYear())],
    });
  } catch (err) {
    sendServerError(res, 'Teacher dashboard failed:', err);
  }
});

teacherRouter.get('/marks', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;
    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const assessmentType = String(req.query.assessmentType ?? 'Test 1').trim();
    const gradeLevel = String(req.query.gradeLevel ?? '').trim();
    const className = String(req.query.className ?? '').trim();
    const subjectId = Number(req.query.subjectId || 0);

    await ensureSchoolStudentsHaveSystemIds(schoolId);

    const [[assigned], stuRows, classYearRows] = await Promise.all([
      db
        .select()
        .from(teacherAssignments)
        .where(
          and(
            eq(teacherAssignments.schoolId, schoolId),
            eq(teacherAssignments.teacherId, teacherId),
            eq(teacherAssignments.gradeLevel, gradeLevel),
            eq(teacherAssignments.className, className),
            eq(teacherAssignments.subjectId, subjectId)
          )
        )
        .limit(1),
      db
        .select({
          enrollmentId: studentEnrollments.id,
          studentId: students.id,
          studentIdNumber: students.studentIdNumber,
          fullName: students.fullName,
          gender: students.gender,
        })
        .from(studentEnrollments)
        .innerJoin(students, eq(studentEnrollments.studentId, students.id))
        .where(
          and(
            eq(studentEnrollments.schoolId, schoolId),
            eq(studentEnrollments.academicYear, academicYear),
            eq(studentEnrollments.gradeLevel, gradeLevel),
            eq(studentEnrollments.className, className)
          )
        )
        .orderBy(asc(students.fullName)),
      db
        .selectDistinct({ academicYear: studentEnrollments.academicYear })
        .from(studentEnrollments)
        .where(
          and(
            eq(studentEnrollments.schoolId, schoolId),
            eq(studentEnrollments.gradeLevel, gradeLevel),
            eq(studentEnrollments.className, className)
          )
        ),
    ]);

    if (!assigned) {
      return res.status(403).json({ error: 'You are not assigned to this class and subject.' });
    }

    const availableYearsForClass = classYearRows
      .map((r) => r.academicYear)
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a));

    const existingMarks =
      stuRows.length > 0
        ? await db
            .select()
            .from(marks)
            .where(
              and(
                eq(marks.schoolId, schoolId),
                eq(marks.subjectId, subjectId),
                eq(marks.term, term),
                eq(marks.academicYear, academicYear),
                eq(marks.assessmentType, assessmentType),
                inArray(
                  marks.enrollmentId,
                  stuRows.map((s) => s.enrollmentId)
                )
              )
            )
        : [];

    const markMap = new Map(existingMarks.map((m) => [m.enrollmentId, m]));

    res.json({
      availableYearsForClass,
      students: stuRows.map((s) => {
        const m = markMap.get(s.enrollmentId);
        return {
          ...s,
          fullName: toUpperName(s.fullName),
          score: m ? (m.absent === 1 ? '' : String(m.score)) : '',
          absent: m ? m.absent === 1 : false,
        };
      }),
    });
  } catch (err) {
    sendServerError(res, 'Fetch teacher marks failed:', err);
  }
});

teacherRouter.get('/students/lookup', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;
    const q = String(req.query.q ?? '').trim();
    const preferredYear = String(req.query.academicYear ?? '').trim();

    if (!q) {
      return res.json({ results: [] });
    }

    await ensureSchoolStudentsHaveSystemIds(schoolId);

    const pattern = `%${q}%`;
    const matchedRows = await db
      .select({
        enrollmentId: studentEnrollments.id,
        studentId: students.id,
        studentIdNumber: students.studentIdNumber,
        fullName: students.fullName,
        gender: students.gender,
        academicYear: studentEnrollments.academicYear,
        gradeLevel: studentEnrollments.gradeLevel,
        className: studentEnrollments.className,
        subjectId: subjects.id,
        subjectName: subjects.subjectName,
      })
      .from(teacherAssignments)
      .innerJoin(subjects, eq(teacherAssignments.subjectId, subjects.id))
      .innerJoin(
        studentEnrollments,
        and(
          eq(studentEnrollments.schoolId, teacherAssignments.schoolId),
          sql`LOWER(${studentEnrollments.gradeLevel}) = LOWER(${teacherAssignments.gradeLevel})`,
          sql`LOWER(${studentEnrollments.className}) = LOWER(${teacherAssignments.className})`
        )
      )
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .where(
        and(
          eq(teacherAssignments.schoolId, schoolId),
          eq(teacherAssignments.teacherId, teacherId),
          or(ciLike(students.studentIdNumber, pattern), ciLike(students.fullName, pattern))
        )
      )
      .orderBy(asc(students.fullName), asc(subjects.subjectName))
      .limit(60);

    const qUpper = q.toUpperCase();
    const sorted = matchedRows
      .sort((a, b) => {
        const aExactId = a.studentIdNumber.toUpperCase() === qUpper ? 0 : 1;
        const bExactId = b.studentIdNumber.toUpperCase() === qUpper ? 0 : 1;
        if (aExactId !== bExactId) return aExactId - bExactId;

        const aPrefId = a.studentIdNumber.toUpperCase().startsWith(qUpper) ? 0 : 1;
        const bPrefId = b.studentIdNumber.toUpperCase().startsWith(qUpper) ? 0 : 1;
        if (aPrefId !== bPrefId) return aPrefId - bPrefId;

        if (preferredYear) {
          const aYr = a.academicYear === preferredYear ? 0 : 1;
          const bYr = b.academicYear === preferredYear ? 0 : 1;
          if (aYr !== bYr) return aYr - bYr;
        }
        return a.fullName.localeCompare(b.fullName);
      })
      .slice(0, 25);

    res.json({
      results: sorted.map((r) => ({
        ...r,
        fullName: toUpperName(r.fullName),
      })),
    });
  } catch (err) {
    sendServerError(res, 'Teacher student System ID lookup failed:', err);
  }
});

teacherRouter.post('/marks/batch', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;
    const academicYear = String(req.body?.academicYear ?? '').trim();
    const term = String(req.body?.term ?? '').trim();
    const assessmentType = String(req.body?.assessmentType ?? '').trim();
    const gradeLevel = String(req.body?.gradeLevel ?? '').trim();
    const className = String(req.body?.className ?? '').trim();
    const subjectId = Number(req.body?.subjectId || 0);
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];

    if (!academicYear || !term || !assessmentType || !gradeLevel || !className || !subjectId) {
      return res.status(400).json({ error: 'Incomplete mark batch parameters.' });
    }

    if (entries.length === 0) {
      return res.json({ success: true, savedCount: 0, deletedCount: 0 });
    }

    const MAX_BATCH_ENTRIES = 20;
    if (entries.length > MAX_BATCH_ENTRIES) {
      return res.status(400).json({
        error: `Maximum ${MAX_BATCH_ENTRIES} marks allowed per batch save request. Split larger classes into batches of ${MAX_BATCH_ENTRIES}.`,
      });
    }

    const [[assigned], [teacher], validEnrollments] = await withDbRetry(() =>
      Promise.all([
        db
          .select()
          .from(teacherAssignments)
          .where(
            and(
              eq(teacherAssignments.schoolId, schoolId),
              eq(teacherAssignments.teacherId, teacherId),
              eq(teacherAssignments.gradeLevel, gradeLevel),
              eq(teacherAssignments.className, className),
              eq(teacherAssignments.subjectId, subjectId)
            )
          )
          .limit(1),
        db
          .select({ level: teachers.level })
          .from(teachers)
          .where(and(eq(teachers.id, teacherId), eq(teachers.schoolId, schoolId)))
          .limit(1),
        db
          .select({
            enrollmentId: studentEnrollments.id,
            studentId: students.id,
            studentIdNumber: students.studentIdNumber,
            className: studentEnrollments.className,
          })
          .from(studentEnrollments)
          .innerJoin(students, eq(studentEnrollments.studentId, students.id))
          .where(
            and(
              eq(studentEnrollments.schoolId, schoolId),
              eq(studentEnrollments.academicYear, academicYear),
              eq(studentEnrollments.gradeLevel, gradeLevel),
              eq(studentEnrollments.className, className)
            )
          ),
      ])
    );

    if (!assigned) {
      return res.status(403).json({ error: 'Unauthorized class/subject mark submission.' });
    }

    const sectionErr = validateTeacherGradeSection(teacher?.level, gradeLevel);
    if (sectionErr) {
      return res.status(403).json({ error: sectionErr });
    }

    const enrollmentMap = new Map(validEnrollments.map((e) => [e.enrollmentId, e]));

    // Deduplicate by enrollmentId and validate all inputs before opening transaction
    const normalizedMap = new Map<
      number,
      {
        validEnr: (typeof validEnrollments)[number];
        isAbsent: boolean;
        rawScore: string;
        numericScore: number;
      }
    >();

    for (const item of entries) {
      const enrollmentId = Number(item.enrollmentId);
      const validEnr = enrollmentId ? enrollmentMap.get(enrollmentId) : undefined;
      if (!validEnr) {
        return res.status(400).json({
          error: `One or more student records do not belong to ${gradeLevel} ${className} (${academicYear}).`,
        });
      }
      const isAbsent = Boolean(item.absent);
      const rawScore = String(item.score ?? '').trim();
      let numericScore = 0;
      if (!isAbsent && rawScore !== '') {
        numericScore = Number(rawScore);
        if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
          return res.status(400).json({
            error: `Invalid score '${rawScore}'. Marks must be between 0 and 100.`,
          });
        }
      }
      normalizedMap.set(enrollmentId, { validEnr, isAbsent, rawScore, numericScore });
    }

    // Deterministic ordering by enrollmentId avoids row-lock deadlocks under high concurrency
    const orderedItems = Array.from(normalizedMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([, val]) => val);

    const deleteEnrollmentIds: number[] = [];
    const upsertRows: Array<typeof marks.$inferInsert> = [];

    for (const item of orderedItems) {
      if (!item.isAbsent && item.rawScore === '') {
        deleteEnrollmentIds.push(item.validEnr.enrollmentId);
      } else {
        upsertRows.push({
          schoolId,
          enrollmentId: item.validEnr.enrollmentId,
          studentId: item.validEnr.studentId,
          studentIdNumber: item.validEnr.studentIdNumber,
          teacherId,
          subjectId,
          className: item.validEnr.className,
          academicYear,
          term,
          assessmentType,
          score: item.numericScore,
          absent: item.isAbsent ? 1 : 0,
          enteredBy: teacherId,
        });
      }
    }

    const CHUNK_SIZE = 20;
    await withDbRetry(async () => {
      await db.transaction(async (tx) => {
        if (deleteEnrollmentIds.length > 0) {
          for (let i = 0; i < deleteEnrollmentIds.length; i += CHUNK_SIZE) {
            const chunkIds = deleteEnrollmentIds.slice(i, i + CHUNK_SIZE);
            await tx
              .delete(marks)
              .where(
                and(
                  eq(marks.schoolId, schoolId),
                  eq(marks.subjectId, subjectId),
                  eq(marks.term, term),
                  eq(marks.academicYear, academicYear),
                  eq(marks.assessmentType, assessmentType),
                  inArray(marks.enrollmentId, chunkIds)
                )
              );
          }
        }

        if (upsertRows.length > 0) {
          for (let i = 0; i < upsertRows.length; i += CHUNK_SIZE) {
            const chunk = upsertRows.slice(i, i + CHUNK_SIZE);
            await upsertMarksChunk(tx, marks, chunk);
          }
        }
      });
    });

    res.json({
      success: true,
      savedCount: upsertRows.length,
      deletedCount: deleteEnrollmentIds.length,
    });
  } catch (err) {
    sendServerError(res, 'Batch mark save failed:', err);
  }
});

teacherRouter.delete('/marks/reset', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;
    const academicYear = String(req.body?.academicYear ?? '').trim();
    const term = String(req.body?.term ?? '').trim();
    const assessmentType = String(req.body?.assessmentType ?? '').trim();
    const gradeLevel = String(req.body?.gradeLevel ?? '').trim();
    const className = String(req.body?.className ?? '').trim();
    const subjectId = Number(req.body?.subjectId || 0);

    if (!academicYear || !term || !assessmentType || !gradeLevel || !className || !subjectId) {
      return res.status(400).json({ error: 'All filter fields are required to reset marks.' });
    }

    const [assigned] = await db
      .select()
      .from(teacherAssignments)
      .where(
        and(
          eq(teacherAssignments.schoolId, schoolId),
          eq(teacherAssignments.teacherId, teacherId),
          eq(teacherAssignments.gradeLevel, gradeLevel),
          eq(teacherAssignments.className, className),
          eq(teacherAssignments.subjectId, subjectId)
        )
      )
      .limit(1);

    if (!assigned) {
      return res.status(403).json({ error: 'You are not assigned to reset this class or subject.' });
    }

    const classEnrollments = await db
      .select({ id: studentEnrollments.id })
      .from(studentEnrollments)
      .where(
        and(
          eq(studentEnrollments.schoolId, schoolId),
          eq(studentEnrollments.academicYear, academicYear),
          eq(studentEnrollments.gradeLevel, gradeLevel),
          eq(studentEnrollments.className, className)
        )
      );

    if (classEnrollments.length === 0) {
      return res.json({ success: true, deletedCount: 0 });
    }

    await db
      .delete(marks)
      .where(
        and(
          eq(marks.schoolId, schoolId),
          eq(marks.academicYear, academicYear),
          eq(marks.term, term),
          eq(marks.subjectId, subjectId),
          eq(marks.assessmentType, assessmentType),
          inArray(
            marks.enrollmentId,
            classEnrollments.map((e) => e.id)
          )
        )
      );

    res.json({ success: true });
  } catch (err) {
    sendServerError(res, 'Reset teacher marks failed:', err);
  }
});

teacherRouter.get('/progress', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;
    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const gradeLevel = String(req.query.gradeLevel ?? '').trim();
    const className = String(req.query.className ?? '').trim();
    const subjectId = Number(req.query.subjectId || 0);
    const assessmentType = String(req.query.assessmentType ?? 'Test 1').trim();

    const [assigned] = await db
      .select()
      .from(teacherAssignments)
      .where(
        and(
          eq(teacherAssignments.schoolId, schoolId),
          eq(teacherAssignments.teacherId, teacherId),
          eq(teacherAssignments.gradeLevel, gradeLevel),
          eq(teacherAssignments.className, className),
          eq(teacherAssignments.subjectId, subjectId)
        )
      )
      .limit(1);

    if (!assigned) {
      return res.status(403).json({ error: 'Not assigned to this class/subject.' });
    }

    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const [teacher] = await db.select().from(teachers).where(eq(teachers.id, teacherId)).limit(1);
    const [subject] = await db.select().from(subjects).where(eq(subjects.id, subjectId)).limit(1);

    const stuRows = await db
      .select({
        enrollmentId: studentEnrollments.id,
        studentId: students.id,
        studentIdNumber: students.studentIdNumber,
        fullName: students.fullName,
        gender: students.gender,
      })
      .from(studentEnrollments)
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .where(
        and(
          eq(studentEnrollments.schoolId, schoolId),
          eq(studentEnrollments.academicYear, academicYear),
          eq(studentEnrollments.gradeLevel, gradeLevel),
          eq(studentEnrollments.className, className)
        )
      )
      .orderBy(asc(students.fullName));

    const allMarks =
      stuRows.length > 0
        ? await db
            .select()
            .from(marks)
            .where(
              and(
                eq(marks.schoolId, schoolId),
                eq(marks.subjectId, subjectId),
                eq(marks.term, term),
                eq(marks.academicYear, academicYear),
                inArray(
                  marks.enrollmentId,
                  stuRows.map((s) => s.enrollmentId)
                )
              )
            )
        : [];

    const administered = ASSESSMENT_TYPES.filter((a) =>
      allMarks.some((m) => m.assessmentType === a)
    );
    const activeAssessments = administered.length > 0 ? [...administered] : ['End of Term Test'];
    const isPrimary = isPrimaryGrade(gradeLevel);

    const rows = stuRows.map((s) => {
      const sMarks = allMarks.filter((m) => m.enrollmentId === s.enrollmentId);
      const map: Record<string, MarkEntryLike> = {};
      for (const m of sMarks) {
        map[m.assessmentType] = {
          score: m.score,
          absent: m.absent,
          assessmentType: m.assessmentType,
        };
      }
      const singleMark = map[assessmentType];
      const singleScoreDisplay = !singleMark
        ? '-'
        : singleMark.absent === 1
          ? 'ABS'
          : String(singleMark.score ?? '-');
      let singleGrade = '-';
      let singleRemark = '-';
      if (singleMark?.absent === 1) {
        singleRemark = 'Absent';
      } else if (singleMark && singleMark.score !== null) {
        const sc = Number(singleMark.score);
        if (isPrimary) {
          if (sc >= 75) {
            singleGrade = 'Div 1';
            singleRemark = 'Excellent';
          } else if (sc >= 60) {
            singleGrade = 'Div 2';
            singleRemark = 'Very Good';
          } else if (sc >= 50) {
            singleGrade = 'Div 3';
            singleRemark = 'Good';
          } else if (sc >= 40) {
            singleGrade = 'Div 4';
            singleRemark = 'Average';
          } else {
            singleGrade = 'Fail';
            singleRemark = 'Below Average';
          }
        } else {
          const secInfo = getGradeAndPoint(sc, false);
          singleGrade = secInfo.point;
          singleRemark = secInfo.grade;
        }
      }

      const average = calculateSubjectAverage(map, activeAssessments);
      const gradeInfo = getGradeAndPoint(average, isPrimary);
      return {
        ...s,
        test1: formatAssessmentMark(map['Test 1']),
        test2: formatAssessmentMark(map['Test 2']),
        endOfTerm: formatAssessmentMark(map['End of Term Test']),
        singleScoreDisplay,
        singleGrade,
        singleRemark,
        average,
        ...gradeInfo,
      };
    });

    const boys = rows.filter((r) => !r.gender.toLowerCase().startsWith('f'));
    const girls = rows.filter((r) => r.gender.toLowerCase().startsWith('f'));

    const calcStats = (list: typeof rows) => {
      const sat = list.filter((r) => typeof r.average === 'number');
      const passed = sat.filter((r) => r.passed);
      return {
        enrolled: list.length,
        sat: sat.length,
        passed: passed.length,
        passRate: sat.length > 0 ? Math.round((passed.length / sat.length) * 1000) / 10 : 0,
        mean:
          sat.length > 0
            ? Math.round(
                (sat.reduce((a, b) => a + Number(b.average), 0) / sat.length) * 10
              ) / 10
            : 0,
      };
    };

    res.json({
      school: {
        schoolName: school?.schoolName ?? 'School',
        district: school?.district ?? '',
      },
      teacherName: toUpperName(teacher?.fullName ?? ''),
      subjectName: subject?.subjectName ?? '',
      isPrimary,
      activeAssessments,
      rows: rows.map((r) => ({
        ...r,
        fullName: toUpperName(r.fullName),
      })),
      summary: {
        overall: calcStats(rows),
        boys: calcStats(boys),
        girls: calcStats(girls),
      },
    });
  } catch (err) {
    sendServerError(res, 'Teacher progress fetch failed:', err);
  }
});

teacherRouter.get('/analysis', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;
    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const gradeLevel = String(req.query.gradeLevel ?? '').trim();
    const className = String(req.query.className ?? '').trim();
    const assessmentType = String(req.query.assessmentType ?? 'Test 1').trim();

    if (!gradeLevel || !className) {
      return res.status(400).json({ error: 'Grade level and class stream are required.' });
    }

    const scheme = getTeacherAnalysisScheme(gradeLevel);

    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const [teacher] = await db.select().from(teachers).where(eq(teachers.id, teacherId)).limit(1);

    const assignedSubjects = await db
      .select({
        subjectId: subjects.id,
        subjectName: subjects.subjectName,
        shortName: subjects.shortName,
      })
      .from(teacherAssignments)
      .innerJoin(subjects, eq(teacherAssignments.subjectId, subjects.id))
      .where(
        and(
          eq(teacherAssignments.schoolId, schoolId),
          eq(teacherAssignments.teacherId, teacherId),
          eq(teacherAssignments.gradeLevel, gradeLevel),
          eq(teacherAssignments.className, className)
        )
      )
      .orderBy(asc(subjects.subjectName));

    const classStudents = await db
      .select({
        enrollmentId: studentEnrollments.id,
        gender: students.gender,
      })
      .from(studentEnrollments)
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .where(
        and(
          eq(studentEnrollments.schoolId, schoolId),
          eq(studentEnrollments.academicYear, academicYear),
          eq(studentEnrollments.gradeLevel, gradeLevel),
          eq(studentEnrollments.className, className)
        )
      );

    const enrMap = new Map(classStudents.map((s) => [s.enrollmentId, s]));
    const mEntered = classStudents.filter((s) => !s.gender.toLowerCase().startsWith('f')).length;
    const fEntered = classStudents.filter((s) => s.gender.toLowerCase().startsWith('f')).length;

    const subIds = assignedSubjects.map((s) => s.subjectId);
    const enrIds = classStudents.map((s) => s.enrollmentId);
    const markRows =
      subIds.length > 0 && enrIds.length > 0
        ? await db
            .select()
            .from(marks)
            .where(
              and(
                eq(marks.schoolId, schoolId),
                eq(marks.academicYear, academicYear),
                eq(marks.term, term),
                eq(marks.assessmentType, assessmentType),
                inArray(marks.subjectId, subIds),
                inArray(marks.enrollmentId, enrIds)
              )
            )
        : [];

    const rows = assignedSubjects.map((sub) => {
      const subMarks = markRows.filter((m) => m.subjectId === sub.subjectId);
      const dist: Record<string, { m: number; f: number }> = {};
      for (const lbl of scheme.labels) dist[lbl] = { m: 0, f: 0 };

      let mSat = 0;
      let fSat = 0;

      for (const mk of subMarks) {
        const enr = enrMap.get(mk.enrollmentId);
        if (!enr || mk.score === null || isAbsentMark(mk.score, mk.absent)) continue;
        const gen = enr.gender.toLowerCase().startsWith('f') ? 'f' : 'm';
        if (gen === 'f') fSat++;
        else mSat++;

        const score = Math.max(0, Math.min(100, Math.round(Number(mk.score))));
        for (const lbl of scheme.labels) {
          const [minS, maxS] = scheme.ranges[lbl];
          if (score >= minS && score <= maxS) {
            dist[lbl][gen]++;
            break;
          }
        }
      }

      const mAbs = Math.max(0, mEntered - mSat);
      const fAbs = Math.max(0, fEntered - fSat);
      const totalSat = mSat + fSat;

      let p1 = 0;
      let p2 = 0;
      scheme.labels.forEach((lbl, idx) => {
        const sum = dist[lbl].m + dist[lbl].f;
        if (idx < scheme.limit1) p1 += sum;
        if (idx < scheme.limit2) p2 += sum;
      });

      return {
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        shortName: sub.shortName,
        mEnt: mEntered,
        fEnt: fEntered,
        mSat,
        fSat,
        mAbs,
        fAbs,
        dist,
        pass1Count: p1,
        pass2Count: p2,
        pass1Rate: totalSat > 0 ? Math.round((p1 / totalSat) * 1000) / 10 : 0,
        pass2Rate: totalSat > 0 ? Math.round((p2 / totalSat) * 1000) / 10 : 0,
      };
    });

    res.json({
      school: {
        schoolName: school?.schoolName ?? 'School',
        district: school?.district ?? '',
      },
      teacherName: toUpperName(teacher?.fullName ?? ''),
      scheme: {
        labels: scheme.labels,
        passLabel1: scheme.passLabel1,
        passLabel2: scheme.passLabel2,
      },
      rows,
    });
  } catch (err) {
    sendServerError(res, 'Teacher analysis fetch failed:', err);
  }
});

teacherRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'teacher')) return;
  try {
    const schoolId = req.dbUser!.linkedSchoolId!;
    const teacherId = req.dbUser!.linkedEntityId!;
    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: `${school?.schoolName || 'School'} · My Assigned Classes`,
      schoolIds: [schoolId],
      teacherId,
      academicYear: String(req.query.academicYear ?? '').trim() || undefined,
      gradeLevel: String(req.query.gradeLevel ?? '').trim() || undefined,
      assessmentType: String(req.query.assessmentType ?? 'Consolidated').trim(),
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, 'Teacher result comparison failed:', err);
  }
});

