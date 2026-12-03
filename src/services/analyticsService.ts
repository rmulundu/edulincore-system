import { and, asc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  classNames,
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
  compareZambianGrades,
  getGradeAndPoint,
  getItAnalysisScheme,
  isAbsentMark,
  isPrimaryGrade,
  MarkEntryLike,
  TERMS,
} from '../lib/grading.ts';
import type {
  GradeTermGenderPoint,
  LearnerPersonalAnalysisSummary,
  PeriodDeltaSummary,
  ResultComparisonResponse,
  YearComparisonPoint,
} from '../types/edulincore.ts';

export interface GradeSummaryMetric {
  gradeLevel: string;
  isPrimary: boolean;
  enrolledM: number;
  enrolledF: number;
  enrolledTotal: number;
  satEntries: number;
  absentEntries: number;
  absentRate: number;
  maleSat: number;
  malePassed: number;
  malePassRate: number;
  femaleSat: number;
  femalePassed: number;
  femalePassRate: number;
  qualityPassCount: number;
  overallPassCount: number;
  qualityPassRate: number;
  overallPassRate: number;
  meanScore: number;
  subjectsAssessedCount: number;
  topSubject: { subjectName: string; passRate: number; meanScore: number } | null;
  weakestSubject: { subjectName: string; passRate: number; meanScore: number } | null;
}

export interface SubjectSummaryMetric {
  subjectId: number;
  subjectName: string;
  shortName: string;
  normalizedName: string;
  gradeLevel: string;
  isPrimary: boolean;
  mEnt: number;
  fEnt: number;
  mSat: number;
  fSat: number;
  mAbs: number;
  fAbs: number;
  absentRate: number;
  pass1Count: number;
  pass2Count: number;
  pass1Rate: number;
  pass2Rate: number;
  failCount: number;
  meanScore: number;
  malePassedCount: number;
  femalePassedCount: number;
  maleQualityCount: number;
  femaleQualityCount: number;
  mGradeCounts: Record<string, number>;
  fGradeCounts: Record<string, number>;
}

export interface AssessmentCoverageStatus {
  assessmentType: string;
  status: 'Administered' | 'Partial' | 'Not Administered';
  recordedMarks: number;
  expectedMarks: number;
  completionRate: number;
  subjectsCovered: number;
  expectedSubjects: number;
  missingAreas: string[];
}

export interface SchoolPeriodMetrics {
  school: {
    id: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
    province: string | null;
    isSuspended: number;
    complianceStatus: string;
    gradeSetupDone: number;
  };
  academicYear: string;
  term: string;
  assessmentType: string;
  enrolledM: number;
  enrolledF: number;
  enrolledTotal: number;
  teachersCount: number;
  subjectsConfiguredCount: number;
  satEntries: number;
  absentEntries: number;
  absentM: number;
  absentF: number;
  absentRate: number;
  maleSat: number;
  malePassed: number;
  maleQuality: number;
  maleScoreSum: number;
  femaleSat: number;
  femalePassed: number;
  femaleQuality: number;
  femaleScoreSum: number;
  malePassRate: number;
  femalePassRate: number;
  qualityPassRate: number;
  overallPassRate: number;
  meanScore: number;
  gradeSummaries: GradeSummaryMetric[];
  subjectSummaries: SubjectSummaryMetric[];
  assessmentCoverage: AssessmentCoverageStatus[];
  overallAssessmentStatus: 'Administered' | 'Partial' | 'Not Administered';
  poorSubjectsCount: number;
}

function normalizeSubjectName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export async function computeSchoolPeriodMetrics(params: {
  schoolId: number;
  academicYear: string;
  term: string;
  assessmentType: string;
  gradeLevelFilter?: string;
}): Promise<SchoolPeriodMetrics | null> {
  const { schoolId, academicYear, term, assessmentType, gradeLevelFilter } = params;

  const [school] = await db
    .select()
    .from(schools)
    .where(and(eq(schools.id, schoolId), eq(schools.isDeleted, 0)))
    .limit(1);

  if (!school) return null;

  const [enrRows, schoolSubjects, assignRows, termMarkRows, schoolTeachers] = await Promise.all([
    db
      .select({
        enrollmentId: studentEnrollments.id,
        studentId: students.id,
        gradeLevel: studentEnrollments.gradeLevel,
        className: studentEnrollments.className,
        gender: students.gender,
      })
      .from(studentEnrollments)
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .where(
        and(
          eq(studentEnrollments.schoolId, schoolId),
          eq(studentEnrollments.academicYear, academicYear)
        )
      ),
    db.select().from(subjects).where(eq(subjects.schoolId, schoolId)).orderBy(asc(subjects.subjectName)),
    db.select().from(teacherAssignments).where(eq(teacherAssignments.schoolId, schoolId)),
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
    db.select({ id: teachers.id }).from(teachers).where(eq(teachers.schoolId, schoolId)),
  ]);

  const filteredEnr = gradeLevelFilter
    ? enrRows.filter((e) => e.gradeLevel === gradeLevelFilter)
    : enrRows;

  const enrById = new Map(filteredEnr.map((e) => [e.enrollmentId, e]));
  const subById = new Map(schoolSubjects.map((s) => [s.id, s]));

  // Overall enrollment counts
  const enrolledM = filteredEnr.filter((e) => !e.gender.toLowerCase().startsWith('f')).length;
  const enrolledF = filteredEnr.filter((e) => e.gender.toLowerCase().startsWith('f')).length;
  const enrolledTotal = filteredEnr.length;

  // Group enrollments by grade
  const gradeNames = Array.from(new Set(filteredEnr.map((e) => e.gradeLevel))).sort(
    compareZambianGrades
  );

  const gradeSummaries: GradeSummaryMetric[] = [];
  const subjectSummaries: SubjectSummaryMetric[] = [];

  let totalSatEntries = 0;
  let totalAbsEntries = 0;
  let totalAbsM = 0;
  let totalAbsF = 0;
  let totalQualityPass = 0;
  let totalOverallPass = 0;
  let totalMaleSat = 0;
  let totalMalePassed = 0;
  let totalMaleQuality = 0;
  let totalMaleScoreSum = 0;
  let totalFemaleSat = 0;
  let totalFemalePassed = 0;
  let totalFemaleQuality = 0;
  let totalFemaleScoreSum = 0;
  let totalScoreSum = 0;

  const enrByGrade = new Map<string, typeof filteredEnr>();
  for (const enr of filteredEnr) {
    const list = enrByGrade.get(enr.gradeLevel);
    if (list) list.push(enr);
    else enrByGrade.set(enr.gradeLevel, [enr]);
  }

  const marksByGradeAndSub = new Map<string, Map<number, typeof termMarkRows>>();
  for (const mk of termMarkRows) {
    const enr = enrById.get(mk.enrollmentId);
    if (!enr) continue;
    let subMap = marksByGradeAndSub.get(enr.gradeLevel);
    if (!subMap) {
      subMap = new Map();
      marksByGradeAndSub.set(enr.gradeLevel, subMap);
    }
    const list = subMap.get(mk.subjectId);
    if (list) list.push(mk);
    else subMap.set(mk.subjectId, [mk]);
  }

  for (const gName of gradeNames) {
    const gEnr = enrByGrade.get(gName) ?? [];
    const subMarkMap = marksByGradeAndSub.get(gName) ?? new Map<number, typeof termMarkRows>();
    const gMarks = Array.from(subMarkMap.values()).flat();
    const gIsPrimary = isPrimaryGrade(gName);
    const scheme = getItAnalysisScheme(gName);

    const gEnrolledM = gEnr.filter((e) => !e.gender.toLowerCase().startsWith('f')).length;
    const gEnrolledF = gEnr.filter((e) => e.gender.toLowerCase().startsWith('f')).length;

    const activeAssessments = ASSESSMENT_TYPES.filter((a) =>
      gMarks.some((m) => m.assessmentType === a)
    );
    const effectiveAssessments =
      activeAssessments.length > 0 ? [...activeAssessments] : ['End of Term Test'];

    const gSubIds = new Set<number>([
      ...subMarkMap.keys(),
      ...assignRows.filter((a) => a.gradeLevel === gName).map((a) => a.subjectId),
    ]);

    let gSat = 0;
    let gAbs = 0;
    let gMaleSat = 0;
    let gMalePassed = 0;
    let gFemaleSat = 0;
    let gFemalePassed = 0;
    let gQuality = 0;
    let gOverall = 0;
    let gScoreSum = 0;
    const gSubjectRanks: Array<{ subjectName: string; passRate: number; meanScore: number }> = [];

    for (const subId of Array.from(gSubIds)) {
      const sub = subById.get(subId);
      if (!sub) continue;

      const subMarks = subMarkMap.get(subId) ?? [];
      if (subMarks.length === 0) continue;

      let mSat = 0;
      let fSat = 0;
      let mAbs = 0;
      let fAbs = 0;
      let pass1Count = 0;
      let pass2Count = 0;
      let malePassedSub = 0;
      let femalePassedSub = 0;
      let maleQualitySub = 0;
      let femaleQualitySub = 0;
      let subScoreSum = 0;

      const mGradeCounts: Record<string, number> = {};
      const fGradeCounts: Record<string, number> = {};
      for (const lbl of scheme.labels) {
        mGradeCounts[lbl] = 0;
        fGradeCounts[lbl] = 0;
      }

      const recordBucketScore = (gen: 'm' | 'f', rawScore: number) => {
        const roundedScore = Math.max(0, Math.min(100, Math.round(rawScore)));
        for (let idx = 0; idx < scheme.labels.length; idx++) {
          const lbl = scheme.labels[idx];
          const [minS, maxS] = scheme.ranges[lbl];
          if (roundedScore >= minS && roundedScore <= maxS) {
            if (gen === 'f') fGradeCounts[lbl]++;
            else mGradeCounts[lbl]++;

            if (idx < scheme.limit1) {
              pass1Count++;
              if (gen === 'f') femaleQualitySub++;
              else maleQualitySub++;
            }
            if (idx < scheme.limit2) {
              pass2Count++;
              if (gen === 'f') femalePassedSub++;
              else malePassedSub++;
            }
            break;
          }
        }
      };

      if (assessmentType === 'Consolidated') {
        const stuMarksMap = new Map<number, typeof subMarks>();
        for (const mk of subMarks) {
          const arr = stuMarksMap.get(mk.enrollmentId);
          if (arr) arr.push(mk);
          else stuMarksMap.set(mk.enrollmentId, [mk]);
        }

        for (const [enrId, stuSubMarks] of stuMarksMap.entries()) {
          const enr = enrById.get(enrId);
          if (!enr) continue;
          const gen = enr.gender.toLowerCase().startsWith('f') ? 'f' : 'm';
          const map: Record<string, MarkEntryLike> = {};
          for (const mk of stuSubMarks) {
            map[mk.assessmentType] = {
              score: mk.score,
              absent: mk.absent,
              assessmentType: mk.assessmentType,
            };
          }
          const avg = calculateSubjectAverage(map, effectiveAssessments);
          if (avg === 'X') {
            if (gen === 'f') fAbs++;
            else mAbs++;
            continue;
          }
          if (gen === 'f') {
            fSat++;
            totalFemaleScoreSum += avg;
          } else {
            mSat++;
            totalMaleScoreSum += avg;
          }
          subScoreSum += avg;
          recordBucketScore(gen, avg);
        }
      } else {
        const testMarks = subMarks.filter((m) => m.assessmentType === assessmentType);
        if (testMarks.length === 0) continue;

        for (const mk of testMarks) {
          const enr = enrById.get(mk.enrollmentId);
          if (!enr) continue;
          const gen = enr.gender.toLowerCase().startsWith('f') ? 'f' : 'm';
          if (mk.score === null || isAbsentMark(mk.score, mk.absent)) {
            if (gen === 'f') fAbs++;
            else mAbs++;
            continue;
          }
          const score = Number(mk.score);
          if (gen === 'f') {
            fSat++;
            totalFemaleScoreSum += score;
          } else {
            mSat++;
            totalMaleScoreSum += score;
          }
          subScoreSum += score;
          recordBucketScore(gen, score);
        }
      }

      const subSat = mSat + fSat;
      const subAbs = mAbs + fAbs;
      if (subSat + subAbs === 0) continue;

      const pass1Rate = subSat > 0 ? Math.round((pass1Count / subSat) * 1000) / 10 : 0;
      const pass2Rate = subSat > 0 ? Math.round((pass2Count / subSat) * 1000) / 10 : 0;
      const meanScore = subSat > 0 ? Math.round((subScoreSum / subSat) * 10) / 10 : 0;
      const absentRate =
        subSat + subAbs > 0 ? Math.round((subAbs / (subSat + subAbs)) * 1000) / 10 : 0;

      subjectSummaries.push({
        subjectId: sub.id,
        subjectName: sub.subjectName,
        shortName: sub.shortName,
        normalizedName: normalizeSubjectName(sub.subjectName),
        gradeLevel: gName,
        isPrimary: gIsPrimary,
        mEnt: gEnrolledM,
        fEnt: gEnrolledF,
        mSat,
        fSat,
        mAbs,
        fAbs,
        absentRate,
        pass1Count,
        pass2Count,
        pass1Rate,
        pass2Rate,
        failCount: Math.max(0, subSat - pass2Count),
        meanScore,
        malePassedCount: malePassedSub,
        femalePassedCount: femalePassedSub,
        maleQualityCount: maleQualitySub,
        femaleQualityCount: femaleQualitySub,
        mGradeCounts,
        fGradeCounts,
      });

      gSubjectRanks.push({
        subjectName: sub.subjectName,
        passRate: pass2Rate,
        meanScore,
      });

      gSat += subSat;
      gAbs += subAbs;
      gMaleSat += mSat;
      gMalePassed += malePassedSub;
      gFemaleSat += fSat;
      gFemalePassed += femalePassedSub;
      gQuality += pass1Count;
      gOverall += pass2Count;
      gScoreSum += subScoreSum;

      totalMaleQuality += maleQualitySub;
      totalFemaleQuality += femaleQualitySub;
      totalAbsM += mAbs;
      totalAbsF += fAbs;
    }

    gSubjectRanks.sort((a, b) => b.passRate - a.passRate || b.meanScore - a.meanScore);

    gradeSummaries.push({
      gradeLevel: gName,
      isPrimary: gIsPrimary,
      enrolledM: gEnrolledM,
      enrolledF: gEnrolledF,
      enrolledTotal: gEnr.length,
      satEntries: gSat,
      absentEntries: gAbs,
      absentRate: gSat + gAbs > 0 ? Math.round((gAbs / (gSat + gAbs)) * 1000) / 10 : 0,
      maleSat: gMaleSat,
      malePassed: gMalePassed,
      malePassRate: gMaleSat > 0 ? Math.round((gMalePassed / gMaleSat) * 1000) / 10 : 0,
      femaleSat: gFemaleSat,
      femalePassed: gFemalePassed,
      femalePassRate: gFemaleSat > 0 ? Math.round((gFemalePassed / gFemaleSat) * 1000) / 10 : 0,
      qualityPassCount: gQuality,
      overallPassCount: gOverall,
      qualityPassRate: gSat > 0 ? Math.round((gQuality / gSat) * 1000) / 10 : 0,
      overallPassRate: gSat > 0 ? Math.round((gOverall / gSat) * 1000) / 10 : 0,
      meanScore: gSat > 0 ? Math.round((gScoreSum / gSat) * 10) / 10 : 0,
      subjectsAssessedCount: gSubjectRanks.length,
      topSubject: gSubjectRanks[0] ?? null,
      weakestSubject: gSubjectRanks.length > 0 ? gSubjectRanks[gSubjectRanks.length - 1] : null,
    });

    totalSatEntries += gSat;
    totalAbsEntries += gAbs;
    totalQualityPass += gQuality;
    totalOverallPass += gOverall;
    totalMaleSat += gMaleSat;
    totalMalePassed += gMalePassed;
    totalFemaleSat += gFemaleSat;
    totalFemalePassed += gFemalePassed;
    totalScoreSum += gScoreSum;
  }

  // Assessment Administration Coverage across Test 1, Test 2, End of Term Test
  const assessmentCoverage: AssessmentCoverageStatus[] = ASSESSMENT_TYPES.map((aType) => {
    const aMarks = termMarkRows.filter(
      (m) => m.assessmentType === aType && enrById.has(m.enrollmentId)
    );

    let expectedMarks = 0;
    let expectedSubjects = 0;
    const coveredSubjectPairs = new Set<string>();
    const missingAreas: string[] = [];

    if (assignRows.length > 0) {
      const relevantAssigns = gradeLevelFilter
        ? assignRows.filter((a) => a.gradeLevel === gradeLevelFilter)
        : assignRows;
      // Only consider assignments for grades/classes that actually have enrolled students this year
      for (const a of relevantAssigns) {
        const classStudents = filteredEnr.filter(
          (e) => e.gradeLevel === a.gradeLevel && e.className === a.className
        );
        if (classStudents.length === 0) continue;
        expectedSubjects++;
        expectedMarks += classStudents.length;

        const classEnrIds = new Set(classStudents.map((e) => e.enrollmentId));
        const recordedForAssign = aMarks.filter(
          (m) => m.subjectId === a.subjectId && classEnrIds.has(m.enrollmentId)
        ).length;

        const key = `${a.gradeLevel}|${a.className}|${a.subjectId}`;
        if (recordedForAssign > 0) {
          coveredSubjectPairs.add(key);
        } else {
          const sName = subById.get(a.subjectId)?.shortName || subById.get(a.subjectId)?.subjectName || 'Subject';
          missingAreas.push(`${a.gradeLevel} ${a.className}: ${sName}`);
        }
      }
    } else if (filteredEnr.length > 0 && schoolSubjects.length > 0) {
      expectedSubjects = schoolSubjects.length * gradeNames.length;
      expectedMarks = filteredEnr.length * schoolSubjects.length;
      for (const m of aMarks) {
        const enr = enrById.get(m.enrollmentId);
        if (enr) coveredSubjectPairs.add(`${enr.gradeLevel}|${m.subjectId}`);
      }
    }

    const recordedMarks = aMarks.length;
    const completionRate =
      expectedMarks > 0
        ? Math.min(100, Math.round((recordedMarks / expectedMarks) * 1000) / 10)
        : recordedMarks > 0
        ? 100
        : 0;

    let status: 'Administered' | 'Partial' | 'Not Administered' = 'Not Administered';
    if (recordedMarks === 0) {
      status = 'Not Administered';
    } else if (expectedSubjects > 0 && missingAreas.length === 0 && completionRate >= 85) {
      status = 'Administered';
    } else if (expectedSubjects === 0 && recordedMarks > 0) {
      status = 'Administered';
    } else {
      status = 'Partial';
    }

    return {
      assessmentType: aType,
      status,
      recordedMarks,
      expectedMarks,
      completionRate,
      subjectsCovered: coveredSubjectPairs.size,
      expectedSubjects,
      missingAreas: missingAreas.slice(0, 8),
    };
  });

  const administeredCount = assessmentCoverage.filter((c) => c.status === 'Administered').length;
  const partialCount = assessmentCoverage.filter((c) => c.status === 'Partial').length;
  const overallAssessmentStatus: 'Administered' | 'Partial' | 'Not Administered' =
    administeredCount === ASSESSMENT_TYPES.length
      ? 'Administered'
      : administeredCount > 0 || partialCount > 0
      ? 'Partial'
      : 'Not Administered';

  const poorSubjectsCount = subjectSummaries.filter((s) => s.pass2Rate < 50).length;

  return {
    school: {
      id: school.id,
      schoolName: school.schoolName,
      schoolCode: school.schoolCode,
      schoolLevel: school.schoolLevel,
      district: school.district,
      province: school.province,
      isSuspended: school.isSuspended,
      complianceStatus: school.complianceStatus,
      gradeSetupDone: school.gradeSetupDone,
    },
    academicYear,
    term,
    assessmentType,
    enrolledM,
    enrolledF,
    enrolledTotal,
    teachersCount: schoolTeachers.length,
    subjectsConfiguredCount: schoolSubjects.length,
    satEntries: totalSatEntries,
    absentEntries: totalAbsEntries,
    absentM: totalAbsM,
    absentF: totalAbsF,
    absentRate:
      totalSatEntries + totalAbsEntries > 0
        ? Math.round((totalAbsEntries / (totalSatEntries + totalAbsEntries)) * 1000) / 10
        : 0,
    maleSat: totalMaleSat,
    malePassed: totalMalePassed,
    maleQuality: totalMaleQuality,
    maleScoreSum: totalMaleScoreSum,
    femaleSat: totalFemaleSat,
    femalePassed: totalFemalePassed,
    femaleQuality: totalFemaleQuality,
    femaleScoreSum: totalFemaleScoreSum,
    malePassRate:
      totalMaleSat > 0 ? Math.round((totalMalePassed / totalMaleSat) * 1000) / 10 : 0,
    femalePassRate:
      totalFemaleSat > 0 ? Math.round((totalFemalePassed / totalFemaleSat) * 1000) / 10 : 0,
    qualityPassRate:
      totalSatEntries > 0 ? Math.round((totalQualityPass / totalSatEntries) * 1000) / 10 : 0,
    overallPassRate:
      totalSatEntries > 0 ? Math.round((totalOverallPass / totalSatEntries) * 1000) / 10 : 0,
    meanScore: totalSatEntries > 0 ? Math.round((totalScoreSum / totalSatEntries) * 10) / 10 : 0,
    gradeSummaries,
    subjectSummaries,
    assessmentCoverage,
    overallAssessmentStatus,
    poorSubjectsCount,
  };
}

export async function getSchoolAcademicPeriods(schoolId: number) {
  const [enrRows, markRows, gRows, cRows] = await Promise.all([
    db
      .select({
        academicYear: studentEnrollments.academicYear,
        gradeLevel: studentEnrollments.gradeLevel,
        className: studentEnrollments.className,
      })
      .from(studentEnrollments)
      .where(eq(studentEnrollments.schoolId, schoolId)),
    db
      .select({
        academicYear: marks.academicYear,
        term: marks.term,
        assessmentType: marks.assessmentType,
      })
      .from(marks)
      .where(eq(marks.schoolId, schoolId)),
    db.select().from(gradeLevels).where(eq(gradeLevels.schoolId, schoolId)),
    db.select().from(classNames).where(eq(classNames.schoolId, schoolId)),
  ]);

  const years = Array.from(
    new Set([...enrRows.map((e) => e.academicYear), ...markRows.map((m) => m.academicYear)])
  ).sort((a, b) => b.localeCompare(a));

  const periodKeys = Array.from(
    new Set(markRows.map((m) => `${m.academicYear}|${m.term}`))
  ).sort((a, b) => {
    const [yA, tA] = a.split('|');
    const [yB, tB] = b.split('|');
    if (yA !== yB) return yA.localeCompare(yB);
    return tA.localeCompare(tB);
  });

  const grades = Array.from(
    new Set([...enrRows.map((e) => e.gradeLevel), ...gRows.map((g) => g.gradeName)])
  ).sort(compareZambianGrades);

  const classesByGrade: Record<string, string[]> = {};
  for (const e of enrRows) {
    if (!classesByGrade[e.gradeLevel]) classesByGrade[e.gradeLevel] = [];
    if (!classesByGrade[e.gradeLevel].includes(e.className)) {
      classesByGrade[e.gradeLevel].push(e.className);
    }
  }
  for (const k of Object.keys(classesByGrade)) classesByGrade[k].sort();

  return {
    years: years.length ? years : ['2026'],
    grades,
    classesByGrade,
    allClassNames: cRows.map((c) => c.className),
    periods: periodKeys.map((k) => {
      const [academicYear, term] = k.split('|');
      return { academicYear, term };
    }),
  };
}

export interface ResultComparisonParams {
  scopeLabel: string;
  schoolIds: number[];
  selectedSchoolId?: number | null;
  teacherId?: number | null;
  studentId?: number | null;
  academicYear?: string;
  gradeLevel?: string;
  assessmentType?: string;
  schoolOptions?: Array<{ id: number; schoolName: string }>;
}

const r1 = (v: number): number => Math.round(v * 10) / 10;

interface EvaluatedEntry {
  academicYear: string;
  term: string;
  gradeLevel: string;
  subjectId: number;
  subjectName: string;
  studentId: number;
  gender: 'Male' | 'Female';
  absent: boolean;
  score: number | null;
  passed: boolean;
  quality: boolean;
}

function summarizeEvaluatedBucket(entries: EvaluatedEntry[]) {
  let satEntries = 0;
  let absentEntries = 0;
  let overallPass = 0;
  let qualityPass = 0;
  let scoreSum = 0;

  let boysSat = 0;
  let boysPassed = 0;
  let boysQuality = 0;
  let boysScoreSum = 0;
  let boysAbsent = 0;

  let girlsSat = 0;
  let girlsPassed = 0;
  let girlsQuality = 0;
  let girlsScoreSum = 0;
  let girlsAbsent = 0;

  for (const e of entries) {
    if (e.absent || e.score === null) {
      absentEntries++;
      if (e.gender === 'Female') girlsAbsent++;
      else boysAbsent++;
      continue;
    }
    satEntries++;
    scoreSum += e.score;
    if (e.passed) overallPass++;
    if (e.quality) qualityPass++;

    if (e.gender === 'Female') {
      girlsSat++;
      girlsScoreSum += e.score;
      if (e.passed) girlsPassed++;
      if (e.quality) girlsQuality++;
    } else {
      boysSat++;
      boysScoreSum += e.score;
      if (e.passed) boysPassed++;
      if (e.quality) boysQuality++;
    }
  }

  const totalBoysEntries = boysSat + boysAbsent;
  const totalGirlsEntries = girlsSat + girlsAbsent;
  const boysPassRate = boysSat > 0 ? r1((boysPassed / boysSat) * 100) : 0;
  const girlsPassRate = girlsSat > 0 ? r1((girlsPassed / girlsSat) * 100) : 0;

  return {
    satEntries,
    absentEntries,
    absentRate: satEntries + absentEntries > 0 ? r1((absentEntries / (satEntries + absentEntries)) * 100) : 0,
    overallPassRate: satEntries > 0 ? r1((overallPass / satEntries) * 100) : 0,
    qualityPassRate: satEntries > 0 ? r1((qualityPass / satEntries) * 100) : 0,
    meanScore: satEntries > 0 ? r1(scoreSum / satEntries) : 0,
    boysSat,
    girlsSat,
    boysPassRate,
    girlsPassRate,
    boysQualityRate: boysSat > 0 ? r1((boysQuality / boysSat) * 100) : 0,
    girlsQualityRate: girlsSat > 0 ? r1((girlsQuality / girlsSat) * 100) : 0,
    boysMeanScore: boysSat > 0 ? r1(boysScoreSum / boysSat) : 0,
    girlsMeanScore: girlsSat > 0 ? r1(girlsScoreSum / girlsSat) : 0,
    boysAbsentRate: totalBoysEntries > 0 ? r1((boysAbsent / totalBoysEntries) * 100) : 0,
    girlsAbsentRate: totalGirlsEntries > 0 ? r1((girlsAbsent / totalGirlsEntries) * 100) : 0,
    genderGap: r1(girlsPassRate - boysPassRate),
  };
}

export async function buildResultComparisonAnalysis(
  params: ResultComparisonParams
): Promise<ResultComparisonResponse> {
  const {
    scopeLabel,
    schoolIds,
    selectedSchoolId = null,
    teacherId = null,
    studentId = null,
    academicYear: requestedYear,
    gradeLevel: requestedGrade,
    assessmentType: rawAssessment = 'Consolidated',
    schoolOptions,
  } = params;

  const assessmentType =
    rawAssessment === 'Consolidated' || (ASSESSMENT_TYPES as readonly string[]).includes(rawAssessment)
      ? rawAssessment
      : 'Consolidated';

  const targetSchoolIds =
    selectedSchoolId && schoolIds.includes(selectedSchoolId) ? [selectedSchoolId] : schoolIds;

  if (targetSchoolIds.length === 0) {
    return {
      scopeLabel,
      assessmentType,
      availableYears: ['2026'],
      availableGrades: [],
      selectedTermYear: requestedYear || '2026',
      selectedGrade: requestedGrade || '',
      schools: schoolOptions,
      selectedSchoolId,
      yearComparison: [],
      periodDelta: null,
      yearNarrative: 'No schools or marks are currently assigned to this scope.',
      yearGuidance: ['Enroll learners and record term marks to generate Year-over-Year analytics.'],
      gradeTermGender: [],
      termGenderNarrative: 'No grade-level term data is available yet.',
      termGenderGuidance: ['Once marks are captured across Term 1–3, gender-disaggregated term trends will display here.'],
      learnerSummary: null,
    };
  }

  const [enrRows, markRows, stuRows, subRows, assignRows] = await Promise.all([
    db
      .select()
      .from(studentEnrollments)
      .where(inArray(studentEnrollments.schoolId, targetSchoolIds)),
    db.select().from(marks).where(inArray(marks.schoolId, targetSchoolIds)),
    db.select().from(students).where(inArray(students.schoolId, targetSchoolIds)),
    db.select().from(subjects).where(inArray(subjects.schoolId, targetSchoolIds)),
    teacherId
      ? db
          .select()
          .from(teacherAssignments)
          .where(
            and(
              inArray(teacherAssignments.schoolId, targetSchoolIds),
              eq(teacherAssignments.teacherId, teacherId)
            )
          )
      : Promise.resolve([]),
  ]);

  const studentMap = new Map(stuRows.map((s) => [s.id, s]));
  const subjectMap = new Map(subRows.map((s) => [s.id, s]));
  const enrMap = new Map(enrRows.map((e) => [e.id, e]));

  const allowedTeacherScopes = teacherId
    ? new Set(assignRows.map((a) => `${a.schoolId}|${a.gradeLevel}|${a.className}|${a.subjectId}`))
    : null;

  // Enrollment scope filtering (respect teacher assignments if teacherId provided)
  const scopedEnrollments = enrRows.filter((e) => {
    if (allowedTeacherScopes) {
      return assignRows.some(
        (a) =>
          a.schoolId === e.schoolId &&
          a.gradeLevel === e.gradeLevel &&
          a.className === e.className
      );
    }
    return true;
  });

  const availableYears = Array.from(
    new Set([
      ...scopedEnrollments.map((e) => e.academicYear),
      ...markRows.map((m) => m.academicYear),
    ])
  )
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a));

  const availableGrades = Array.from(
    new Set(scopedEnrollments.map((e) => e.gradeLevel))
  )
    .filter(Boolean)
    .sort(compareZambianGrades);

  const effectiveYears = availableYears.length > 0 ? availableYears : ['2026'];
  const selectedTermYear =
    requestedYear && effectiveYears.includes(requestedYear)
      ? requestedYear
      : effectiveYears[0];
  const selectedGrade =
    requestedGrade && availableGrades.includes(requestedGrade)
      ? requestedGrade
      : availableGrades[0] || '';

  // Active assessments per (schoolId|year|term|gradeLevel|className|subjectId)
  const activeAssessmentsByClassSubject = new Map<string, string[]>();
  for (const m of markRows) {
    const enr = enrMap.get(m.enrollmentId);
    if (!enr) continue;
    const key = `${m.schoolId}|${m.academicYear}|${m.term}|${enr.gradeLevel}|${m.className}|${m.subjectId}`;
    const list = activeAssessmentsByClassSubject.get(key) ?? [];
    if (!list.includes(m.assessmentType)) list.push(m.assessmentType);
    activeAssessmentsByClassSubject.set(key, list);
  }

  // Group marks into subject-term entries per enrollment
  const groupedMarks = new Map<
    string,
    {
      schoolId: number;
      enrollmentId: number;
      studentId: number;
      subjectId: number;
      academicYear: string;
      term: string;
      gradeLevel: string;
      className: string;
      byAssessment: Record<string, MarkEntryLike>;
    }
  >();

  for (const m of markRows) {
    const enr = enrMap.get(m.enrollmentId);
    if (!enr) continue;
    if (allowedTeacherScopes) {
      const scopeKey = `${m.schoolId}|${enr.gradeLevel}|${m.className}|${m.subjectId}`;
      if (!allowedTeacherScopes.has(scopeKey)) continue;
    }
    const key = `${m.enrollmentId}|${m.subjectId}|${m.academicYear}|${m.term}`;
    let bucket = groupedMarks.get(key);
    if (!bucket) {
      bucket = {
        schoolId: m.schoolId,
        enrollmentId: m.enrollmentId,
        studentId: m.studentId,
        subjectId: m.subjectId,
        academicYear: m.academicYear,
        term: m.term,
        gradeLevel: enr.gradeLevel,
        className: m.className,
        byAssessment: {},
      };
      groupedMarks.set(key, bucket);
    }
    bucket.byAssessment[m.assessmentType] = {
      score: m.score,
      absent: m.absent,
      assessmentType: m.assessmentType,
    };
  }

  const evaluatedAll: EvaluatedEntry[] = [];
  const learnerAllEntries: EvaluatedEntry[] = [];

  for (const bucket of groupedMarks.values()) {
    const stu = studentMap.get(bucket.studentId);
    if (!stu) continue;
    const sub = subjectMap.get(bucket.subjectId);
    const isPrim = isPrimaryGrade(bucket.gradeLevel);
    const gender: 'Male' | 'Female' = stu.gender.toLowerCase().startsWith('f') ? 'Female' : 'Male';

    let finalScore: number | 'X' = 'X';
    if (assessmentType === 'Consolidated') {
      const classSubKey = `${bucket.schoolId}|${bucket.academicYear}|${bucket.term}|${bucket.gradeLevel}|${bucket.className}|${bucket.subjectId}`;
      const activeList = activeAssessmentsByClassSubject.get(classSubKey) ?? [];
      finalScore = calculateSubjectAverage(bucket.byAssessment, activeList);
    } else {
      const raw = bucket.byAssessment[assessmentType];
      if (raw && !isAbsentMark(raw.score, raw.absent) && raw.score !== null) {
        finalScore = Math.round(Number(raw.score));
      } else if (!raw) {
        continue; // Student has no record for that specific assessment yet
      }
    }

    const gp = getGradeAndPoint(finalScore, isPrim);
    const entry: EvaluatedEntry = {
      academicYear: bucket.academicYear,
      term: bucket.term,
      gradeLevel: bucket.gradeLevel,
      subjectId: bucket.subjectId,
      subjectName: sub?.subjectName || 'Subject',
      studentId: bucket.studentId,
      gender,
      absent: finalScore === 'X',
      score: finalScore === 'X' ? null : finalScore,
      passed: gp.passed,
      quality: gp.numericPoint !== null && gp.numericPoint <= (isPrim ? 3 : 6),
    };

    evaluatedAll.push(entry);
    if (studentId && bucket.studentId === studentId) {
      learnerAllEntries.push(entry);
    }
  }

  // 1. Year-over-Year Comparison (chronological ascending: e.g., 2025 -> 2026)
  const chronoYears = [...effectiveYears].sort((a, b) => a.localeCompare(b));
  const yearComparison: YearComparisonPoint[] = [];

  for (const yr of chronoYears) {
    const yrEnrollments = scopedEnrollments.filter((e) => e.academicYear === yr);
    const uniqueStuIds = new Set(yrEnrollments.map((e) => e.studentId));
    let enrolledM = 0;
    let enrolledF = 0;
    for (const sId of uniqueStuIds) {
      const stu = studentMap.get(sId);
      if (!stu) continue;
      if (stu.gender.toLowerCase().startsWith('f')) enrolledF++;
      else enrolledM++;
    }
    const yrEntries = evaluatedAll.filter((e) => e.academicYear === yr);
    const stats = summarizeEvaluatedBucket(yrEntries);

    if (yrEntries.length > 0 || yrEnrollments.length > 0) {
      yearComparison.push({
        academicYear: yr,
        enrolledM,
        enrolledF,
        enrolledTotal: enrolledM + enrolledF,
        satEntries: stats.satEntries,
        absentEntries: stats.absentEntries,
        absentRate: stats.absentRate,
        overallPassRate: stats.overallPassRate,
        qualityPassRate: stats.qualityPassRate,
        meanScore: stats.meanScore,
        boysSat: stats.boysSat,
        girlsSat: stats.girlsSat,
        boysPassRate: stats.boysPassRate,
        girlsPassRate: stats.girlsPassRate,
        boysQualityRate: stats.boysQualityRate,
        girlsQualityRate: stats.girlsQualityRate,
        boysMeanScore: stats.boysMeanScore,
        girlsMeanScore: stats.girlsMeanScore,
        boysAbsentRate: stats.boysAbsentRate,
        girlsAbsentRate: stats.girlsAbsentRate,
        genderGap: stats.genderGap,
      });
    }
  }

  // Compute period delta & narrative
  let periodDelta: PeriodDeltaSummary | null = null;
  let yearNarrative = '';
  const yearGuidance: string[] = [];

  const withDataYears = yearComparison.filter((y) => y.satEntries > 0);
  if (withDataYears.length >= 2) {
    const prev = withDataYears[withDataYears.length - 2];
    const curr = withDataYears[withDataYears.length - 1];
    const passDelta = r1(curr.overallPassRate - prev.overallPassRate);
    const qualityDelta = r1(curr.qualityPassRate - prev.qualityPassRate);
    const meanDelta = r1(curr.meanScore - prev.meanScore);
    const absentDelta = r1(curr.absentRate - prev.absentRate);
    const boysPassDelta = r1(curr.boysPassRate - prev.boysPassRate);
    const girlsPassDelta = r1(curr.girlsPassRate - prev.girlsPassRate);

    periodDelta = {
      fromYear: prev.academicYear,
      toYear: curr.academicYear,
      passDelta,
      qualityDelta,
      meanDelta,
      absentDelta,
      boysPassDelta,
      girlsPassDelta,
    };

    const direction =
      passDelta >= 2
        ? 'improved strongly'
        : passDelta > 0
        ? 'improved modestly'
        : passDelta <= -2
        ? 'declined noticeably'
        : passDelta < 0
        ? 'dipped slightly'
        : 'remained steady';

    const spanLabel = `${prev.academicYear}–${curr.academicYear}`;
    yearNarrative = `Period ${spanLabel} performance has ${direction}: overall pass rate moved from ${prev.overallPassRate}% to ${curr.overallPassRate}% (${passDelta >= 0 ? '+' : ''}${passDelta} pp), quality pass rate moved from ${prev.qualityPassRate}% to ${curr.qualityPassRate}% (${qualityDelta >= 0 ? '+' : ''}${qualityDelta} pp), and mean score moved from ${prev.meanScore}% to ${curr.meanScore}%.`;

    if (passDelta < 0 || qualityDelta < 0) {
      yearGuidance.push(
        `Reverse the ${spanLabel} pass-rate decline by scheduling targeted revision clinics and mid-term diagnostic checks before final assessments.`
      );
    } else {
      yearGuidance.push(
        `Sustain the ${spanLabel} upward momentum by institutionalizing peer department reviews and early continuous-assessment monitoring.`
      );
    }

    if (Math.abs(curr.genderGap) >= 5) {
      const laggingGender = curr.genderGap < 0 ? 'Girls' : 'Boys';
      yearGuidance.push(
        `${laggingGender} trailed by ${Math.abs(curr.genderGap)} percentage points in ${curr.academicYear} (Boys ${curr.boysPassRate}% vs Girls ${curr.girlsPassRate}%) — prioritize gender-responsive mentoring and attendance tracking.`
      );
    }

    if (curr.absentRate >= 5) {
      yearGuidance.push(
        `Exam absenteeism reached ${curr.absentRate}% in ${curr.academicYear} (Boys ${curr.boysAbsentRate}% vs Girls ${curr.girlsAbsentRate}%). Enforce pre-exam attendance follow-ups.`
      );
    }

    // Highlight weakest subject in latest year
    const latestYearEntries = evaluatedAll.filter(
      (e) => e.academicYear === curr.academicYear && !e.absent
    );
    const bySub = new Map<string, { sat: number; passed: number }>();
    for (const e of latestYearEntries) {
      const cur = bySub.get(e.subjectName) ?? { sat: 0, passed: 0 };
      cur.sat++;
      if (e.passed) cur.passed++;
      bySub.set(e.subjectName, cur);
    }
    const weakest = Array.from(bySub.entries())
      .map(([name, v]) => ({ name, rate: v.sat > 0 ? r1((v.passed / v.sat) * 100) : 0 }))
      .sort((a, b) => a.rate - b.rate)[0];
    if (weakest && weakest.rate < 65) {
      yearGuidance.push(
        `${weakest.name} is the lowest-performing subject in ${curr.academicYear} at ${weakest.rate}% pass rate — allocate remedial contact hours and teaching aids.`
      );
    }
  } else if (withDataYears.length === 1) {
    const only = withDataYears[0];
    yearNarrative = `Academic Year ${only.academicYear} baseline recorded ${only.overallPassRate}% overall pass rate, ${only.qualityPassRate}% quality pass rate, and ${only.meanScore}% mean score across ${only.satEntries} subject entries (Boys ${only.boysPassRate}% vs Girls ${only.girlsPassRate}%).`;
    yearGuidance.push(
      `Maintain ${only.academicYear} baseline records and capture subsequent academic years to unlock multi-year delta tracking.`
    );
    if (only.absentRate > 0) {
      yearGuidance.push(
        `Monitor absenteeism (${only.absentRate}% overall; Boys ${only.boysAbsentRate}%, Girls ${only.girlsAbsentRate}%) ahead of end-of-term examinations.`
      );
    }
  } else {
    yearNarrative = 'No marked examination entries exist yet for Year-over-Year comparison.';
    yearGuidance.push('Capture Test 1, Test 2, or End of Term marks to activate Year-over-Year decision insights.');
  }

  // 2. Same-Grade Term-by-Gender Comparison (Term 1, Term 2, Term 3 within selectedTermYear & selectedGrade)
  const gradeTermEntries = evaluatedAll.filter(
    (e) =>
      e.academicYear === selectedTermYear &&
      (!selectedGrade || e.gradeLevel === selectedGrade)
  );

  const gradeTermGender: GradeTermGenderPoint[] = TERMS.map((termName) => {
    const entries = gradeTermEntries.filter((e) => e.term === termName);
    const stats = summarizeEvaluatedBucket(entries);
    return {
      term: termName,
      satEntries: stats.satEntries,
      absentEntries: stats.absentEntries,
      absentRate: stats.absentRate,
      overallPassRate: stats.overallPassRate,
      qualityPassRate: stats.qualityPassRate,
      meanScore: stats.meanScore,
      boysSat: stats.boysSat,
      girlsSat: stats.girlsSat,
      boysPassRate: stats.boysPassRate,
      girlsPassRate: stats.girlsPassRate,
      boysQualityRate: stats.boysQualityRate,
      girlsQualityRate: stats.girlsQualityRate,
      boysMeanScore: stats.boysMeanScore,
      girlsMeanScore: stats.girlsMeanScore,
      boysAbsentRate: stats.boysAbsentRate,
      girlsAbsentRate: stats.girlsAbsentRate,
      genderGap: stats.genderGap,
    };
  });

  const activeTerms = gradeTermGender.filter((t) => t.satEntries > 0);
  const gradeDisplay = selectedGrade || 'All Grades';
  let termGenderNarrative = '';
  const termGenderGuidance: string[] = [];

  if (activeTerms.length >= 2) {
    const first = activeTerms[0];
    const last = activeTerms[activeTerms.length - 1];
    const boysDelta = r1(last.boysPassRate - first.boysPassRate);
    const girlsDelta = r1(last.girlsPassRate - first.girlsPassRate);
    const overallDelta = r1(last.overallPassRate - first.overallPassRate);

    const trendWord =
      overallDelta >= 2
        ? 'progressed upward'
        : overallDelta <= -2
        ? 'slipped'
        : 'held steady';
    termGenderNarrative = `In ${selectedTermYear} (${gradeDisplay}), performance ${trendWord} from ${first.term} (${first.overallPassRate}% overall: Boys ${first.boysPassRate}%, Girls ${first.girlsPassRate}%) to ${last.term} (${last.overallPassRate}% overall: Boys ${last.boysPassRate}%, Girls ${last.girlsPassRate}%). Across this span, Boys shifted ${boysDelta >= 0 ? '+' : ''}${boysDelta} pp and Girls shifted ${girlsDelta >= 0 ? '+' : ''}${girlsDelta} pp.`;

    if (Math.abs(last.genderGap) >= 5) {
      const trailing = last.genderGap < 0 ? 'Girls' : 'Boys';
      termGenderGuidance.push(
        `In ${last.term}, ${trailing} lagged by ${Math.abs(last.genderGap)} pp in ${gradeDisplay}. Deploy targeted study support for ${trailing.toLowerCase()} learners.`
      );
    } else {
      termGenderGuidance.push(
        `Gender parity in ${gradeDisplay} (${last.term}) is balanced within ${Math.abs(last.genderGap)} pp (Boys ${last.boysPassRate}% vs Girls ${last.girlsPassRate}%).`
      );
    }

    const peakAbsentTerm = [...activeTerms].sort((a, b) => b.absentRate - a.absentRate)[0];
    if (peakAbsentTerm && peakAbsentTerm.absentRate >= 3) {
      termGenderGuidance.push(
        `Highest absenteeism in ${gradeDisplay} occurred in ${peakAbsentTerm.term} (${peakAbsentTerm.absentRate}% — Boys ${peakAbsentTerm.boysAbsentRate}%, Girls ${peakAbsentTerm.girlsAbsentRate}%). Coordinate parent check-ins prior to exams.`
      );
    }
  } else if (activeTerms.length === 1) {
    const only = activeTerms[0];
    termGenderNarrative = `In ${selectedTermYear} (${gradeDisplay}), ${only.term} shows ${only.overallPassRate}% overall pass rate — Boys ${only.boysPassRate}% (mean ${only.boysMeanScore}%) vs Girls ${only.girlsPassRate}% (mean ${only.girlsMeanScore}%).`;
    termGenderGuidance.push(
      `Record ${selectedTermYear} marks for Term 2 and Term 3 in ${gradeDisplay} to evaluate full within-grade term-by-gender progression.`
    );
    if (Math.abs(only.genderGap) >= 5) {
      const trailing = only.genderGap < 0 ? 'Girls' : 'Boys';
      termGenderGuidance.push(
        `${trailing} trail by ${Math.abs(only.genderGap)} pp in ${only.term}; schedule targeted remedial coaching.`
      );
    }
  } else {
    termGenderNarrative = `No assessment marks recorded for ${gradeDisplay} in ${selectedTermYear}.`;
    termGenderGuidance.push(`Select another grade or academic year, or enter marks for ${gradeDisplay} in ${selectedTermYear}.`);
  }

  // 3. Personal Student / Child Trajectory (only if studentId was requested)
  let learnerSummary: LearnerPersonalAnalysisSummary | null = null;
  if (studentId) {
    const stu = studentMap.get(studentId);
    if (stu) {
      const stuEnrByYear = new Map(
        enrRows.filter((e) => e.studentId === studentId).map((e) => [e.academicYear, e])
      );
      const yearPoints = chronoYears
        .map((yr) => {
          const entries = learnerAllEntries.filter((e) => e.academicYear === yr && !e.absent && e.score !== null);
          const gradeLevel = stuEnrByYear.get(yr)?.gradeLevel || entries[0]?.gradeLevel || '';
          const passed = entries.filter((e) => e.passed).length;
          const meanScore =
            entries.length > 0
              ? r1(entries.reduce((s, e) => s + (e.score ?? 0), 0) / entries.length)
              : 0;
          const passRate = entries.length > 0 ? r1((passed / entries.length) * 100) : 0;
          return {
            academicYear: yr,
            gradeLevel,
            meanScore,
            passRate,
            subjectsSat: entries.length,
            subjectsPassed: passed,
          };
        })
        .filter((y) => y.subjectsSat > 0 || stuEnrByYear.has(y.academicYear));

      const termPoints = TERMS.map((termName) => {
        const entries = learnerAllEntries.filter(
          (e) =>
            e.academicYear === selectedTermYear &&
            e.term === termName &&
            (!selectedGrade || e.gradeLevel === selectedGrade) &&
            !e.absent &&
            e.score !== null
        );
        const passed = entries.filter((e) => e.passed).length;
        const meanScore =
          entries.length > 0
            ? r1(entries.reduce((s, e) => s + (e.score ?? 0), 0) / entries.length)
            : 0;
        const passRate = entries.length > 0 ? r1((passed / entries.length) * 100) : 0;
        return {
          term: termName,
          gradeLevel: selectedGrade || stuEnrByYear.get(selectedTermYear)?.gradeLevel || '',
          meanScore,
          passRate,
          subjectsSat: entries.length,
          subjectsPassed: passed,
        };
      });

      const activeYearPoints = yearPoints.filter((y) => y.subjectsSat > 0);
      const studentDisplayName = stu.fullName.trim().replace(/\s+/g, ' ').toUpperCase();
      let personalNarrative = `${studentDisplayName} has not yet sat enough assessments for a multi-year personal comparison.`;
      if (activeYearPoints.length >= 2) {
        const prev = activeYearPoints[activeYearPoints.length - 2];
        const curr = activeYearPoints[activeYearPoints.length - 1];
        const diff = r1(curr.meanScore - prev.meanScore);
        personalNarrative = `From ${prev.academicYear} (${prev.gradeLevel}: ${prev.meanScore}% mean, ${prev.passRate}% pass) to ${curr.academicYear} (${curr.gradeLevel}: ${curr.meanScore}% mean, ${curr.passRate}% pass), ${studentDisplayName}'s personal average ${
          diff >= 1.5 ? 'improved' : diff <= -1.5 ? 'declined' : 'stayed consistent'
        } (${diff >= 0 ? '+' : ''}${diff} percentage points).`;
      } else if (activeYearPoints.length === 1) {
        const only = activeYearPoints[0];
        personalNarrative = `In ${only.academicYear} (${only.gradeLevel}), ${studentDisplayName} achieved a ${only.meanScore}% mean score and passed ${only.subjectsPassed} of ${only.subjectsSat} subjects (${only.passRate}%).`;
      }

      learnerSummary = {
        studentName: studentDisplayName,
        studentIdNumber: stu.studentIdNumber,
        gender: stu.gender,
        yearPoints,
        termPoints,
        personalNarrative,
      };
    }
  }

  return {
    scopeLabel,
    assessmentType,
    availableYears: effectiveYears,
    availableGrades,
    selectedTermYear,
    selectedGrade,
    schools: schoolOptions,
    selectedSchoolId,
    yearComparison,
    periodDelta,
    yearNarrative,
    yearGuidance,
    gradeTermGender,
    termGenderNarrative,
    termGenderGuidance,
    learnerSummary,
  };
}

