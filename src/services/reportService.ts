import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  classCurriculumConfigs,
  gradeLevels,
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
  generatePerformanceRemark,
  getGradeAndPoint,
  getItAnalysisScheme,
  isAbsentMark,
  isPrimaryGrade,
  MarkEntryLike,
} from '../lib/grading.ts';
import {
  CBC_CAREER_PATHWAYS,
  CurriculumType,
  formatEducationStageLabel,
  inferDefaultCurriculumForGrade,
  inferEducationStage,
} from '../lib/zambiaCurriculum.ts';

function formatTeacherShort(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (!parts[0]) return '';
  if (!parts[1]) return parts[0].toUpperCase();
  return `${parts[0].toUpperCase()} ${parts[1][0].toUpperCase()}.`;
}

function computeBestSix(
  subjectResults: Array<{ subjectName: string; numericPoint: number | null }>
): number {
  let mathPoint = 9;
  let englishPoint = 9;
  const sciencePoints: number[] = [];
  const otherPoints: number[] = [];

  for (const sr of subjectResults) {
    if (sr.numericPoint === null) continue;
    const upper = sr.subjectName.toUpperCase();
    if (upper.includes('MATH')) {
      mathPoint = Math.min(mathPoint, sr.numericPoint);
    } else if (upper.includes('ENGLISH')) {
      englishPoint = Math.min(englishPoint, sr.numericPoint);
    } else if (
      upper.includes('BIOLOGY') ||
      upper.includes('BIO') ||
      upper.includes('PHYSICS') ||
      upper.includes('PHY') ||
      upper.includes('CHEMISTRY') ||
      upper.includes('CHEM') ||
      upper.includes('SCIENCE') ||
      upper.includes('AGRIC')
    ) {
      sciencePoints.push(sr.numericPoint);
    } else {
      otherPoints.push(sr.numericPoint);
    }
  }

  sciencePoints.sort((a, b) => a - b);
  const pool: number[] = [mathPoint, englishPoint];
  if (sciencePoints.length > 0) {
    pool.push(sciencePoints.shift()!);
    otherPoints.push(...sciencePoints);
  } else {
    pool.push(9);
  }
  otherPoints.sort((a, b) => a - b);
  while (pool.length < 6) {
    pool.push(otherPoints.length > 0 ? otherPoints.shift()! : 9);
  }
  return pool.reduce((a, b) => a + b, 0);
}

export async function buildClassAcademicData(
  schoolId: number,
  academicYear: string,
  term: string,
  gradeLevel: string,
  className: string
) {
  const isAllClasses = !className || className.toUpperCase() === 'ALL';

  const [[school], classConfigs, gradeCfgRows] = await Promise.all([
    db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
    !isAllClasses
      ? db
          .select()
          .from(classCurriculumConfigs)
          .where(
            and(
              eq(classCurriculumConfigs.schoolId, schoolId),
              sql`LOWER(${classCurriculumConfigs.gradeLevel}) = LOWER(${gradeLevel})`,
              sql`LOWER(${classCurriculumConfigs.className}) = LOWER(${className})`
            )
          )
          .limit(1)
      : Promise.resolve([]),
    db
      .select()
      .from(gradeLevels)
      .where(and(eq(gradeLevels.schoolId, schoolId), sql`LOWER(${gradeLevels.gradeName}) = LOWER(${gradeLevel})`))
      .limit(1),
  ]);

  const activeClassCfg = classConfigs[0] ?? null;
  const activeGradeCfg = gradeCfgRows[0] ?? null;

  const enrConditions = [
    eq(studentEnrollments.schoolId, schoolId),
    eq(studentEnrollments.academicYear, academicYear),
    eq(studentEnrollments.gradeLevel, gradeLevel),
  ];
  if (!isAllClasses) {
    enrConditions.push(eq(studentEnrollments.className, className));
  }

  const enrRows = await db
    .select({
      enrollmentId: studentEnrollments.id,
      studentId: students.id,
      studentIdNumber: students.studentIdNumber,
      fullName: students.fullName,
      gender: students.gender,
      dob: students.dob,
      gradeLevel: studentEnrollments.gradeLevel,
      className: studentEnrollments.className,
      academicYear: studentEnrollments.academicYear,
      enrollmentCurriculum: studentEnrollments.curriculumType,
      enrollmentPathway: studentEnrollments.cbcPathway,
    })
    .from(studentEnrollments)
    .innerJoin(students, eq(studentEnrollments.studentId, students.id))
    .where(and(...enrConditions))
    .orderBy(asc(students.fullName));

  const assignConditions = [
    eq(teacherAssignments.schoolId, schoolId),
    eq(teacherAssignments.gradeLevel, gradeLevel),
  ];
  if (!isAllClasses) {
    assignConditions.push(eq(teacherAssignments.className, className));
  }

  const assignRows = await db
    .select({
      subjectId: subjects.id,
      subjectName: subjects.subjectName,
      shortName: subjects.shortName,
      teacherName: teachers.fullName,
    })
    .from(teacherAssignments)
    .innerJoin(subjects, eq(teacherAssignments.subjectId, subjects.id))
    .leftJoin(teachers, eq(teacherAssignments.teacherId, teachers.id))
    .where(and(...assignConditions));

  let fallbackSubjects =
    assignRows.length > 0
      ? assignRows
      : (
          await db
            .select({
              subjectId: subjects.id,
              subjectName: subjects.subjectName,
              shortName: subjects.shortName,
            })
            .from(subjects)
            .where(eq(subjects.schoolId, schoolId))
        ).map((s) => ({ ...s, teacherName: null as string | null }));

  if (assignRows.length === 0 && activeClassCfg?.selectedSubjectsJson) {
    try {
      const configuredNames = JSON.parse(activeClassCfg.selectedSubjectsJson) as string[];
      if (Array.isArray(configuredNames) && configuredNames.length > 0) {
        const lowerSet = new Set(configuredNames.map((n) => String(n).trim().toLowerCase()));
        const narrowed = fallbackSubjects.filter((s) =>
          lowerSet.has(s.subjectName.trim().toLowerCase())
        );
        if (narrowed.length > 0) fallbackSubjects = narrowed;
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const uniqueSubjects = Array.from(
    new Map(fallbackSubjects.map((s) => [s.subjectId, s])).values()
  ).sort((a, b) => a.subjectName.localeCompare(b.subjectName));

  const markRows =
    enrRows.length > 0 && uniqueSubjects.length > 0
      ? await db
          .select()
          .from(marks)
          .where(
            and(
              eq(marks.schoolId, schoolId),
              eq(marks.academicYear, academicYear),
              eq(marks.term, term),
              inArray(
                marks.enrollmentId,
                enrRows.map((e) => e.enrollmentId)
              ),
              inArray(
                marks.subjectId,
                uniqueSubjects.map((s) => s.subjectId)
              )
            )
          )
      : [];

  // Active assessments recorded across the class (used in header columns & denominators)
  const classActiveAssessments = ASSESSMENT_TYPES.filter((a) =>
    markRows.some((m) => m.assessmentType === a)
  );
  const displayAssessments =
    classActiveAssessments.length > 0 ? [...classActiveAssessments] : ['End of Term Test'];

  const isPrimary = isPrimaryGrade(gradeLevel);

  const studentReports = enrRows.map((stu) => {
    const subjectResults = uniqueSubjects.map((sub) => {
      const subMarks = markRows.filter(
        (m) => m.enrollmentId === stu.enrollmentId && m.subjectId === sub.subjectId
      );
      const map: Record<string, MarkEntryLike> = {};
      for (const m of subMarks) {
        map[m.assessmentType] = {
          score: m.score,
          absent: m.absent,
          assessmentType: m.assessmentType,
        };
      }
      const average = calculateSubjectAverage(map, displayAssessments);
      const { grade, point, numericPoint, passed } = getGradeAndPoint(average, isPrimary);

      return {
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        shortName: sub.shortName,
        teacherShortName: sub.teacherName ? formatTeacherShort(sub.teacherName) : '',
        test1: formatAssessmentMark(map['Test 1']),
        test2: formatAssessmentMark(map['Test 2']),
        endOfTerm: formatAssessmentMark(map['End of Term Test']),
        average,
        grade,
        point,
        numericPoint,
        passed,
      };
    });

    const numericAverages = subjectResults
      .map((r) => r.average)
      .filter((v): v is number => typeof v === 'number');

    const totalMarks = Math.round(numericAverages.reduce((a, b) => a + b, 0));
    const subjectsRecorded = uniqueSubjects.length;
    const outOfTotal = subjectsRecorded * 100;
    const subjectsAssessed = numericAverages.length;
    const subjectsPassed = subjectResults.filter((r) => r.passed).length;

    const overallAverage =
      subjectsAssessed > 0
        ? Math.round((totalMarks / subjectsAssessed) * 10) / 10
        : null;

    const bestSixAggregate = !isPrimary ? computeBestSix(subjectResults) : null;
    const certification: 'Certificate' | 'Statement' | 'N/A' = isPrimary
      ? 'N/A'
      : subjectsPassed >= 6
        ? 'Certificate'
        : 'Statement';

    const gradeInferredCurr = inferDefaultCurriculumForGrade(gradeLevel);
    const resolvedCurrRaw =
      stu.enrollmentCurriculum ||
      activeClassCfg?.curriculumType ||
      (gradeInferredCurr === 'OBC' ? 'OBC' : activeGradeCfg?.curriculumType) ||
      gradeInferredCurr;
    const curriculumType: CurriculumType =
      resolvedCurrRaw.toUpperCase() === 'OBC' ? 'OBC' : 'CBC';
    const stageCode =
      activeClassCfg?.educationStage ||
      (curriculumType === 'OBC' ? inferEducationStage(gradeLevel, 'OBC') : activeGradeCfg?.educationStage) ||
      inferEducationStage(gradeLevel, curriculumType);
    const educationStage = formatEducationStageLabel(stageCode);
    const rawPathway = stu.enrollmentPathway || activeClassCfg?.cbcPathway || null;
    const pathwayObj = rawPathway
      ? CBC_CAREER_PATHWAYS.find(
          (p) => p.id === rawPathway || p.name.toLowerCase() === rawPathway.toLowerCase()
        )
      : null;
    const cbcPathway = pathwayObj ? pathwayObj.name : rawPathway;

    const upperFullName = stu.fullName.trim().replace(/\s+/g, ' ').toUpperCase();

    return {
      ...stu,
      fullName: upperFullName,
      isPrimary,
      curriculumType,
      educationStage,
      cbcPathway,
      activeAssessments: [...classActiveAssessments],
      subjects: subjectResults,
      overallAverage,
      totalMarks,
      outOfTotal,
      subjectsRecorded,
      subjectsAssessed,
      subjectsPassed,
      bestSixAggregate,
      certification,
      remark: generatePerformanceRemark(upperFullName, stu.gender, overallAverage, isPrimary),
      position: 0,
      totalInClass: enrRows.length,
      schoolPosition: 0,
      schoolGradeCount: enrRows.length,
    };
  });

  // Class Ranking
  const sortedClass = [...studentReports].sort(
    (a, b) => (b.totalMarks ?? 0) - (a.totalMarks ?? 0)
  );
  sortedClass.forEach((rep, idx) => {
    rep.position = idx + 1;
  });

  // School-wide Grade Ranking across all streams of the grade level
  const gradeEnrRows = await db
    .select({
      enrollmentId: studentEnrollments.id,
      studentId: studentEnrollments.studentId,
    })
    .from(studentEnrollments)
    .where(
      and(
        eq(studentEnrollments.schoolId, schoolId),
        eq(studentEnrollments.academicYear, academicYear),
        eq(studentEnrollments.gradeLevel, gradeLevel)
      )
    );

  if (gradeEnrRows.length > 0 && uniqueSubjects.length > 0) {
    const gradeMarks = await db
      .select()
      .from(marks)
      .where(
        and(
          eq(marks.schoolId, schoolId),
          eq(marks.academicYear, academicYear),
          eq(marks.term, term),
          inArray(
            marks.enrollmentId,
            gradeEnrRows.map((e) => e.enrollmentId)
          )
        )
      );

    const gradeTotals = gradeEnrRows.map((e) => {
      const stuMarks = gradeMarks.filter((m) => m.enrollmentId === e.enrollmentId);
      const subjectIdsInGrade = Array.from(new Set(stuMarks.map((m) => m.subjectId)));
      let sum = 0;
      for (const sid of subjectIdsInGrade) {
        const map: Record<string, MarkEntryLike> = {};
        for (const m of stuMarks.filter((x) => x.subjectId === sid)) {
          map[m.assessmentType] = {
            score: m.score,
            absent: m.absent,
            assessmentType: m.assessmentType,
          };
        }
        const avg = calculateSubjectAverage(map, displayAssessments);
        if (typeof avg === 'number') sum += avg;
      }
      return { studentId: e.studentId, total: Math.round(sum) };
    });

    gradeTotals.sort((a, b) => b.total - a.total);
    const schoolRankMap = new Map<number, number>();
    gradeTotals.forEach((item, idx) => {
      schoolRankMap.set(item.studentId, idx + 1);
    });

    for (const rep of studentReports) {
      rep.schoolPosition = schoolRankMap.get(rep.studentId) ?? rep.position;
      rep.schoolGradeCount = gradeTotals.length;
    }
  }

  return {
    school,
    isPrimary,
    activeAssessments: [...classActiveAssessments],
    subjects: uniqueSubjects,
    studentReports,
  };
}

export async function buildClassPerformanceAnalysis(params: {
  schoolId: number;
  academicYear: string;
  term: string;
  gradeLevel: string;
  className: string;
  assessmentType: string;
}) {
  const { schoolId, academicYear, term, gradeLevel, className, assessmentType } = params;
  const scheme = getItAnalysisScheme(gradeLevel);

  const [schoolRows, enrRows, schoolSubjects] = await Promise.all([
    db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
    db
      .select({
        enrollmentId: studentEnrollments.id,
        className: studentEnrollments.className,
        gender: students.gender,
      })
      .from(studentEnrollments)
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .where(
        and(
          eq(studentEnrollments.schoolId, schoolId),
          eq(studentEnrollments.academicYear, academicYear),
          eq(studentEnrollments.gradeLevel, gradeLevel)
        )
      ),
    db.select().from(subjects).where(eq(subjects.schoolId, schoolId)),
  ]);

  const school = schoolRows[0] ?? null;
  const targetClasses = className
    ? [className]
    : Array.from(new Set(enrRows.map((e) => e.className))).sort();
  const subMap = new Map(schoolSubjects.map((s) => [s.id, s]));

  const markConditions = [
    eq(marks.schoolId, schoolId),
    eq(marks.academicYear, academicYear),
    eq(marks.assessmentType, assessmentType),
  ];
  if (term) markConditions.push(eq(marks.term, term));
  const markRows = await db.select().from(marks).where(and(...markConditions));

  const classTables = [];
  const chartTotals: Record<string, { sat: number; p1: number }> = {};
  let grandSat = 0;
  let grandPass1 = 0;
  let grandPass2 = 0;

  for (const cName of targetClasses) {
    const classEnr = enrRows.filter((e) => e.className === cName);
    const enrMap = new Map(classEnr.map((e) => [e.enrollmentId, e]));
    const mEnt = classEnr.filter((e) => !e.gender.toLowerCase().startsWith('f')).length;
    const fEnt = classEnr.filter((e) => e.gender.toLowerCase().startsWith('f')).length;

    const classMarks = markRows.filter((m) => enrMap.has(m.enrollmentId));
    const subjectIds = Array.from(new Set(classMarks.map((m) => m.subjectId))).sort((a, b) =>
      (subMap.get(a)?.subjectName ?? '').localeCompare(subMap.get(b)?.subjectName ?? '')
    );

    const rows = subjectIds.map((subId) => {
      const subInfo = subMap.get(subId);
      const subMarks = classMarks.filter((m) => m.subjectId === subId);

      const dist: Record<string, { m: number; f: number }> = {};
      for (const lbl of scheme.labels) dist[lbl] = { m: 0, f: 0 };

      let mSat = 0;
      let fSat = 0;
      let mAbs = 0;
      let fAbs = 0;

      for (const mk of subMarks) {
        const enr = enrMap.get(mk.enrollmentId);
        if (!enr) continue;
        const gen = enr.gender.toLowerCase().startsWith('f') ? 'f' : 'm';
        if (mk.score === null || isAbsentMark(mk.score, mk.absent)) {
          if (gen === 'f') fAbs++;
          else mAbs++;
          continue;
        }
        const score = Math.max(0, Math.min(100, Math.round(Number(mk.score))));
        if (gen === 'f') fSat++;
        else mSat++;

        for (const lbl of scheme.labels) {
          const [minS, maxS] = scheme.ranges[lbl];
          if (score >= minS && score <= maxS) {
            dist[lbl][gen]++;
            break;
          }
        }
      }

      const totalSat = mSat + fSat;
      let pass1Count = 0;
      let pass2Count = 0;
      scheme.labels.forEach((lbl, idx) => {
        const sum = dist[lbl].m + dist[lbl].f;
        if (idx < scheme.limit1) pass1Count += sum;
        if (idx < scheme.limit2) pass2Count += sum;
      });

      const pass1Rate = totalSat > 0 ? Math.round((pass1Count / totalSat) * 1000) / 10 : 0;
      const pass2Rate = totalSat > 0 ? Math.round((pass2Count / totalSat) * 1000) / 10 : 0;

      grandSat += totalSat;
      grandPass1 += pass1Count;
      grandPass2 += pass2Count;

      const labelKey = subInfo?.shortName || subInfo?.subjectName || `Sub ${subId}`;
      if (!chartTotals[labelKey]) chartTotals[labelKey] = { sat: 0, p1: 0 };
      chartTotals[labelKey].sat += totalSat;
      chartTotals[labelKey].p1 += pass1Count;

      return {
        subjectId: subId,
        subjectName: subInfo?.subjectName ?? 'Subject',
        shortName: subInfo?.shortName ?? '',
        mEnt,
        fEnt,
        mSat,
        fSat,
        mAbs,
        fAbs,
        dist,
        pass1Count,
        pass2Count,
        pass1Rate,
        pass2Rate,
      };
    });

    classTables.push({ className: cName, rows });
  }

  const chartData = Object.entries(chartTotals).map(([subject, v]) => ({
    subject,
    passRate: v.sat > 0 ? Math.round((v.p1 / v.sat) * 1000) / 10 : 0,
  }));

  return {
    school,
    academicYear,
    term,
    gradeLevel,
    className,
    assessmentType,
    scheme: {
      labels: scheme.labels,
      passLabel1: scheme.passLabel1,
      passLabel2: scheme.passLabel2,
    },
    overallPassRate: grandSat > 0 ? Math.round((grandPass2 / grandSat) * 1000) / 10 : 0,
    qualityPassRate: grandSat > 0 ? Math.round((grandPass1 / grandSat) * 1000) / 10 : 0,
    chartData,
    classTables,
  };
}
