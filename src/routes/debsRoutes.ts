import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { Router } from 'express';
import { ciLike, insertReturning, updateReturning } from '../db/compat.ts';
import { db } from '../db/index.ts';
import {
  debsFollowups,
  debsOfficers,
  marks,
  schools,
  studentEnrollments,
} from '../db/schema.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import {
  ASSESSMENT_TYPES,
  compareZambianGrades,
  isCombinedSchoolLevel,
} from '../lib/grading.ts';
import {
  buildResultComparisonAnalysis,
  computeSchoolPeriodMetrics,
  SchoolPeriodMetrics,
} from '../services/analyticsService.ts';
import type {
  DebsGenderAbsenteeismTotals,
  DebsGenderDisparityBreakdown,
  DebsGenderYearDisparity,
} from '../types/edulincore.ts';
import { parsePositiveInt, requireRole, roundToOneDecimal, sendServerError, toUpperName } from './helpers.ts';

export const debsRouter = Router();

interface DebsScope {
  officer: typeof debsOfficers.$inferSelect;
  effectiveDistrict: string;
  schools: Array<typeof schools.$inferSelect>;
}

async function resolveDebsScope(req: AuthRequest): Promise<DebsScope | null> {
  const officerId = req.dbUser?.linkedEntityId;
  if (!officerId) return null;

  const [officer] = await db
    .select()
    .from(debsOfficers)
    .where(and(eq(debsOfficers.id, officerId), eq(debsOfficers.isActive, 1)))
    .limit(1);

  if (!officer) return null;

  const effectiveDistrict = officer.district.trim();
  if (!effectiveDistrict || effectiveDistrict.toLowerCase() === 'all districts') {
    return null;
  }

  const allNonDeleted = await db
    .select()
    .from(schools)
    .where(and(eq(schools.isDeleted, 0), eq(schools.isDemo, officer.isDemo)))
    .orderBy(asc(schools.schoolName));

  const scopedSchools = allNonDeleted.filter(
    (s) => (s.district || '').trim().toLowerCase() === effectiveDistrict.toLowerCase()
  );

  return {
    officer,
    effectiveDistrict,
    schools: scopedSchools,
  };
}

async function getDistrictFilterOptions(scopedSchools: Array<typeof schools.$inferSelect>) {
  const schoolIds = scopedSchools.map((s) => s.id);
  const allDistricts = Array.from(
    new Set(scopedSchools.map((s) => s.district).filter((d): d is string => Boolean(d && d.trim())))
  ).sort();

  if (schoolIds.length === 0) {
    return {
      years: ['2026'],
      grades: [] as string[],
      districts: allDistricts,
      periods: [{ academicYear: '2026', term: 'Term 1' }],
    };
  }

  const [scopedEnr, scopedMarks] = await Promise.all([
    db
      .select({
        academicYear: studentEnrollments.academicYear,
        gradeLevel: studentEnrollments.gradeLevel,
      })
      .from(studentEnrollments)
      .where(inArray(studentEnrollments.schoolId, schoolIds)),
    db
      .select({
        academicYear: marks.academicYear,
        term: marks.term,
      })
      .from(marks)
      .where(inArray(marks.schoolId, schoolIds)),
  ]);

  const years = Array.from(
    new Set([...scopedEnr.map((e) => e.academicYear), ...scopedMarks.map((m) => m.academicYear)])
  ).sort((a, b) => b.localeCompare(a));

  const grades = Array.from(new Set(scopedEnr.map((e) => e.gradeLevel))).sort(
    compareZambianGrades
  );
  const periodKeys = Array.from(
    new Set(scopedMarks.map((m) => `${m.academicYear}|${m.term}`))
  ).sort();

  return {
    years: years.length ? years : ['2026'],
    grades,
    districts: allDistricts,
    periods: periodKeys.length
      ? periodKeys.map((k) => {
          const [academicYear, term] = k.split('|');
          return { academicYear, term };
        })
      : [{ academicYear: '2026', term: 'Term 1' }],
  };
}

async function computeDistrictMetrics(
  scopedSchools: Array<typeof schools.$inferSelect>,
  academicYear: string,
  term: string,
  assessmentType: string,
  gradeLevelFilter?: string
): Promise<SchoolPeriodMetrics[]> {
  const results = await Promise.all(
    scopedSchools.map((s) =>
      computeSchoolPeriodMetrics({
        schoolId: s.id,
        academicYear,
        term,
        assessmentType,
        gradeLevelFilter,
      })
    )
  );
  return results.filter((r): r is SchoolPeriodMetrics => r !== null);
}

const round1 = roundToOneDecimal;
const round2 = (value: number): number => Math.round(value * 100) / 100;

function computeGenderAbsenteeismTotals(
  schoolMetrics: SchoolPeriodMetrics[]
): DebsGenderAbsenteeismTotals {
  const boysEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
  const girlsEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
  const boysSat = schoolMetrics.reduce((s, m) => s + m.maleSat, 0);
  const girlsSat = schoolMetrics.reduce((s, m) => s + m.femaleSat, 0);
  const boysAbsent = schoolMetrics.reduce((s, m) => s + m.absentM, 0);
  const girlsAbsent = schoolMetrics.reduce((s, m) => s + m.absentF, 0);
  const boysAbsentRate =
    boysSat + boysAbsent > 0 ? round1((boysAbsent / (boysSat + boysAbsent)) * 100) : 0;
  const girlsAbsentRate =
    girlsSat + girlsAbsent > 0 ? round1((girlsAbsent / (girlsSat + girlsAbsent)) * 100) : 0;

  return {
    boysEnrolled,
    girlsEnrolled,
    boysSat,
    girlsSat,
    boysAbsent,
    girlsAbsent,
    boysAbsentRate,
    girlsAbsentRate,
    absentGap: round1(girlsAbsentRate - boysAbsentRate),
  };
}

function createEmptyGenderAcc() {
  return {
    boysEnrolled: 0,
    girlsEnrolled: 0,
    boysSat: 0,
    girlsSat: 0,
    boysPassed: 0,
    girlsPassed: 0,
    boysQuality: 0,
    girlsQuality: 0,
    boysScoreWeighted: 0,
    girlsScoreWeighted: 0,
    boysAbsent: 0,
    girlsAbsent: 0,
  };
}

function finalizeGenderAcc(acc: ReturnType<typeof createEmptyGenderAcc>): DebsGenderDisparityBreakdown {
  const boysPassRate = acc.boysSat > 0 ? round1((acc.boysPassed / acc.boysSat) * 100) : 0;
  const girlsPassRate = acc.girlsSat > 0 ? round1((acc.girlsPassed / acc.girlsSat) * 100) : 0;
  const boysQualityRate = acc.boysSat > 0 ? round1((acc.boysQuality / acc.boysSat) * 100) : 0;
  const girlsQualityRate = acc.girlsSat > 0 ? round1((acc.girlsQuality / acc.girlsSat) * 100) : 0;
  const boysMeanScore = acc.boysSat > 0 ? round1(acc.boysScoreWeighted / acc.boysSat) : 0;
  const girlsMeanScore = acc.girlsSat > 0 ? round1(acc.girlsScoreWeighted / acc.girlsSat) : 0;
  const boysAbsentRate =
    acc.boysSat + acc.boysAbsent > 0
      ? round1((acc.boysAbsent / (acc.boysSat + acc.boysAbsent)) * 100)
      : 0;
  const girlsAbsentRate =
    acc.girlsSat + acc.girlsAbsent > 0
      ? round1((acc.girlsAbsent / (acc.girlsSat + acc.girlsAbsent)) * 100)
      : 0;

  return {
    boysEnrolled: acc.boysEnrolled,
    girlsEnrolled: acc.girlsEnrolled,
    boysSat: acc.boysSat,
    girlsSat: acc.girlsSat,
    boysPassRate,
    girlsPassRate,
    passGap: round1(girlsPassRate - boysPassRate),
    boysQualityRate,
    girlsQualityRate,
    qualityGap: round1(girlsQualityRate - boysQualityRate),
    boysMeanScore,
    girlsMeanScore,
    boysAbsentCount: acc.boysAbsent,
    girlsAbsentCount: acc.girlsAbsent,
    boysAbsentRate,
    girlsAbsentRate,
    absentGap: round1(girlsAbsentRate - boysAbsentRate),
  };
}

async function computeGenderYearDisparities(
  targetSchools: Array<typeof schools.$inferSelect>,
  periods: Array<{ academicYear: string; term: string }>,
  assessmentType: string,
  precomputed?: Array<{ academicYear: string; term: string; metrics: SchoolPeriodMetrics[] }>
): Promise<DebsGenderYearDisparity[]> {
  if (targetSchools.length === 0 || periods.length === 0) return [];

  const periodResults = await Promise.all(
    periods.map(async (p) => {
      const cached = precomputed?.find(
        (c) => c.academicYear === p.academicYear && c.term === p.term
      );
      return {
        academicYear: p.academicYear,
        term: p.term,
        metrics:
          cached?.metrics ??
          (await computeDistrictMetrics(targetSchools, p.academicYear, p.term, assessmentType)),
      };
    })
  );

  const yearsSorted = Array.from(new Set(periodResults.map((r) => r.academicYear))).sort((a, b) =>
    a.localeCompare(b)
  );

  const output: DebsGenderYearDisparity[] = [];

  for (const yr of yearsSorted) {
    const yrPeriods = periodResults.filter((r) => r.academicYear === yr);
    const overallAcc = createEmptyGenderAcc();
    const primaryAcc = createEmptyGenderAcc();
    const secondaryAcc = createEmptyGenderAcc();

    // Enrollments per year: track per school and per school+grade so multi-term sums don't double-count learners
    const seenOverallSchools = new Set<number>();
    const seenSectionGradeKeys = new Set<string>();

    for (const p of yrPeriods) {
      for (const m of p.metrics) {
        if (!seenOverallSchools.has(m.school.id)) {
          seenOverallSchools.add(m.school.id);
          overallAcc.boysEnrolled += m.enrolledM;
          overallAcc.girlsEnrolled += m.enrolledF;
        }
        overallAcc.boysSat += m.maleSat;
        overallAcc.girlsSat += m.femaleSat;
        overallAcc.boysPassed += m.malePassed;
        overallAcc.girlsPassed += m.femalePassed;
        overallAcc.boysQuality += m.maleQuality;
        overallAcc.girlsQuality += m.femaleQuality;
        overallAcc.boysScoreWeighted += m.maleScoreSum;
        overallAcc.girlsScoreWeighted += m.femaleScoreSum;
        overallAcc.boysAbsent += m.absentM;
        overallAcc.girlsAbsent += m.absentF;

        for (const g of m.gradeSummaries) {
          const targetSection = g.isPrimary ? primaryAcc : secondaryAcc;
          const gradeKey = `${yr}|${m.school.id}|${g.gradeLevel}`;
          if (!seenSectionGradeKeys.has(gradeKey)) {
            seenSectionGradeKeys.add(gradeKey);
            targetSection.boysEnrolled += g.enrolledM;
            targetSection.girlsEnrolled += g.enrolledF;
          }
        }

        for (const s of m.subjectSummaries) {
          const targetSection = s.isPrimary ? primaryAcc : secondaryAcc;
          targetSection.boysSat += s.mSat;
          targetSection.girlsSat += s.fSat;
          targetSection.boysPassed += s.malePassedCount;
          targetSection.girlsPassed += s.femalePassedCount;
          targetSection.boysQuality += s.maleQualityCount;
          targetSection.girlsQuality += s.femaleQualityCount;
          targetSection.boysScoreWeighted += s.meanScore * s.mSat;
          targetSection.girlsScoreWeighted += s.meanScore * s.fSat;
          targetSection.boysAbsent += s.mAbs;
          targetSection.girlsAbsent += s.fAbs;
        }
      }
    }

    if (
      overallAcc.boysSat + overallAcc.girlsSat + overallAcc.boysAbsent + overallAcc.girlsAbsent >
      0
    ) {
      output.push({
        academicYear: yr,
        overall: finalizeGenderAcc(overallAcc),
        primary: finalizeGenderAcc(primaryAcc),
        secondary: finalizeGenderAcc(secondaryAcc),
      });
    }
  }

  return output;
}

const SECONDARY_KEYS = [
  '1 Dist',
  '2 Dist',
  '3 Merit',
  '4 Merit',
  '5 Cred',
  '6 Cred',
  '7 Sat',
  '8 Sat',
  '9 Unsat',
] as const;

const SECONDARY_QUALITY_KEYS = ['1 Dist', '2 Dist', '3 Merit', '4 Merit', '5 Cred', '6 Cred'] as const;
const SECONDARY_PASS_KEYS = [...SECONDARY_QUALITY_KEYS, '7 Sat', '8 Sat'] as const;

const PRIMARY_KEYS = ['Div1', 'Div2', 'Div3', 'Div4', 'Fail'] as const;
const PRIMARY_QUALITY_KEYS = ['Div1', 'Div2', 'Div3'] as const;
const PRIMARY_PASS_KEYS = ['Div1', 'Div2', 'Div3', 'Div4'] as const;

function buildDebsSubjectBreakdown(schoolMetrics: SchoolPeriodMetrics[]) {
  type BucketAcc = {
    subjectName: string;
    shortName: string;
    schemeType: 'secondary' | 'primary';
    fSat: number;
    mSat: number;
    fCounts: Record<string, number>;
    mCounts: Record<string, number>;
    fPass: number;
    mPass: number;
    fQuality: number;
    mQuality: number;
  };

  const map = new Map<string, BucketAcc>();

  for (const m of schoolMetrics) {
    for (const s of m.subjectSummaries) {
      const schemeType: 'secondary' | 'primary' = s.isPrimary ? 'primary' : 'secondary';
      const key = `${schemeType}|${s.normalizedName}`;
      const keys = schemeType === 'primary' ? PRIMARY_KEYS : SECONDARY_KEYS;

      let acc = map.get(key);
      if (!acc) {
        const emptyF: Record<string, number> = {};
        const emptyM: Record<string, number> = {};
        for (const k of keys) {
          emptyF[k] = 0;
          emptyM[k] = 0;
        }
        acc = {
          subjectName: s.subjectName,
          shortName: s.shortName,
          schemeType,
          fSat: 0,
          mSat: 0,
          fCounts: emptyF,
          mCounts: emptyM,
          fPass: 0,
          mPass: 0,
          fQuality: 0,
          mQuality: 0,
        };
        map.set(key, acc);
      }

      acc.fSat += s.fSat;
      acc.mSat += s.mSat;
      acc.fPass += s.femalePassedCount;
      acc.mPass += s.malePassedCount;
      acc.fQuality += s.femaleQualityCount;
      acc.mQuality += s.maleQualityCount;

      for (const k of keys) {
        acc.fCounts[k] += s.fGradeCounts[k] ?? 0;
        acc.mCounts[k] += s.mGradeCounts[k] ?? 0;
      }
    }
  }

  const pct = (count: number, total: number) => (total > 0 ? round2((count / total) * 100) : 0);

  const items = Array.from(map.values()).filter((a) => a.fSat + a.mSat > 0);

  const subjectGradeDistributions = items
    .map((acc) => {
      const keys = acc.schemeType === 'primary' ? PRIMARY_KEYS : SECONDARY_KEYS;
      const qualKeys = acc.schemeType === 'primary' ? PRIMARY_QUALITY_KEYS : SECONDARY_QUALITY_KEYS;
      const passKeys = acc.schemeType === 'primary' ? PRIMARY_PASS_KEYS : SECONDARY_PASS_KEYS;
      const totalSat = acc.fSat + acc.mSat;

      const buildRow = (
        gender: 'Females' | 'Males' | 'Total',
        sat: number,
        counts: Record<string, number>
      ) => {
        const gradePercentages: Record<string, number> = {};
        for (const k of keys) {
          gradePercentages[k] = pct(counts[k] ?? 0, sat);
        }
        const qualSum = qualKeys.reduce((sum, k) => sum + (counts[k] ?? 0), 0);
        const passSum = passKeys.reduce((sum, k) => sum + (counts[k] ?? 0), 0);

        return {
          gender,
          sat,
          gradePercentages,
          qualityPassRate: pct(qualSum, sat),
          passRate: pct(passSum, sat),
        };
      };

      const totalCounts: Record<string, number> = {};
      for (const k of keys) {
        totalCounts[k] = (acc.fCounts[k] ?? 0) + (acc.mCounts[k] ?? 0);
      }

      return {
        subjectName: acc.subjectName,
        shortName: acc.shortName,
        schemeType: acc.schemeType,
        rows: [
          buildRow('Females', acc.fSat, acc.fCounts),
          buildRow('Males', acc.mSat, acc.mCounts),
          buildRow('Total', totalSat, totalCounts),
        ] as [
          ReturnType<typeof buildRow>,
          ReturnType<typeof buildRow>,
          ReturnType<typeof buildRow>,
        ],
      };
    })
    .sort((a, b) => a.subjectName.localeCompare(b.subjectName));

  const genderChartSubjects = items
    .map((acc) => {
      const totalSat = acc.fSat + acc.mSat;
      return {
        subjectName: acc.subjectName,
        shortName: acc.shortName,
        schemeType: acc.schemeType,
        girlsSat: acc.fSat,
        boysSat: acc.mSat,
        girlsPassRate: pct(acc.fPass, acc.fSat),
        boysPassRate: pct(acc.mPass, acc.mSat),
        girlsQualityRate: pct(acc.fQuality, acc.fSat),
        boysQualityRate: pct(acc.mQuality, acc.mSat),
        overallPassRate: pct(acc.fPass + acc.mPass, totalSat),
      };
    })
    .sort((a, b) => a.subjectName.localeCompare(b.subjectName));

  return { subjectGradeDistributions, genderChartSubjects };
}

// 1. District Executive Overview
debsRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated');

    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      assessmentType
    );

    const totalLinked = scope.schools.length;
    const activeLinked = scope.schools.filter((s) => s.isSuspended === 0).length;
    const suspendedLinked = scope.schools.filter((s) => s.isSuspended === 1).length;

    const totalEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledTotal, 0);
    const totalEnrolledM = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const totalEnrolledF = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const totalTeachers = schoolMetrics.reduce((s, m) => s + m.teachersCount, 0);

    const totalSat = schoolMetrics.reduce((s, m) => s + m.satEntries, 0);
    const totalAbs = schoolMetrics.reduce((s, m) => s + m.absentEntries, 0);
    const weightedPass = schoolMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries, 0);
    const weightedQuality = schoolMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries, 0);
    const weightedMean = schoolMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0);

    const administeredSchools = schoolMetrics.filter(
      (m) => m.overallAssessmentStatus === 'Administered'
    ).length;
    const partialSchools = schoolMetrics.filter(
      (m) => m.overallAssessmentStatus === 'Partial'
    ).length;
    const notAdministeredSchools = schoolMetrics.filter(
      (m) => m.overallAssessmentStatus === 'Not Administered'
    ).length;

    const poorSubjectsTotal = schoolMetrics.reduce((s, m) => s + m.poorSubjectsCount, 0);

    const openFollowups = await db
      .select()
      .from(debsFollowups)
      .where(
        and(
          ciLike(debsFollowups.district, scope.effectiveDistrict),
          eq(debsFollowups.status, 'open')
        )
      )
      .orderBy(desc(debsFollowups.createdAt));

    const schoolRanking = [...schoolMetrics]
      .sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore)
      .map((m, idx) => ({
        rank: idx + 1,
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        isSuspended: m.school.isSuspended,
        enrolledTotal: m.enrolledTotal,
        satEntries: m.satEntries,
        absentEntries: m.absentEntries,
        absentRate: m.absentRate,
        qualityPassRate: m.qualityPassRate,
        overallPassRate: m.overallPassRate,
        meanScore: m.meanScore,
        overallAssessmentStatus: m.overallAssessmentStatus,
        poorSubjectsCount: m.poorSubjectsCount,
      }));

    const [subjectBreakdown, genderYearDisparities] = await Promise.all([
      Promise.resolve(buildDebsSubjectBreakdown(schoolMetrics)),
      computeGenderYearDisparities(scope.schools, filters.periods, assessmentType, [
        { academicYear, term, metrics: schoolMetrics },
      ]),
    ]);
    const genderAbsenteeismTotals = computeGenderAbsenteeismTotals(schoolMetrics);

    res.json({
      officer: {
        fullName: toUpperName(scope.officer.fullName),
        officeTitle: scope.officer.officeTitle,
        assignedDistrict: scope.officer.district,
        effectiveDistrict: scope.effectiveDistrict,
      },
      filters,
      selected: { academicYear, term, assessmentType },
      summary: {
        totalLinked,
        activeLinked,
        suspendedLinked,
        primarySchools: scope.schools.filter((s) => s.schoolLevel.toLowerCase() === 'primary').length,
        secondarySchools: scope.schools.filter((s) => s.schoolLevel.toLowerCase() === 'secondary').length,
        combinedSchools: scope.schools.filter((s) => isCombinedSchoolLevel(s.schoolLevel)).length,
        totalEnrolled,
        totalEnrolledM,
        totalEnrolledF,
        totalTeachers,
        totalSat,
        totalAbs,
        districtAbsentRate: totalSat + totalAbs > 0 ? round1((totalAbs / (totalSat + totalAbs)) * 100) : 0,
        districtOverallPassRate: totalSat > 0 ? round1(weightedPass / totalSat) : 0,
        districtQualityPassRate: totalSat > 0 ? round1(weightedQuality / totalSat) : 0,
        districtMeanScore: totalSat > 0 ? round1(weightedMean / totalSat) : 0,
        administeredSchools,
        partialSchools,
        notAdministeredSchools,
        poorSubjectsTotal,
        openFollowupsCount: openFollowups.length,
      },
      genderAbsenteeismTotals,
      genderYearDisparities,
      schoolRanking,
      ...subjectBreakdown,
    });
  } catch (err) {
    sendServerError(res, 'DEBS dashboard failed:', err);
  }
});

// 2. Overall District Result Analysis & School Summaries (Zero Student PII)
debsRouter.get('/analysis', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated');
    const schoolLevelFilter = String(req.query.schoolLevel ?? '').trim().toLowerCase();

    const targetSchools = schoolLevelFilter
      ? scope.schools.filter((s) =>
          schoolLevelFilter === 'combined'
            ? isCombinedSchoolLevel(s.schoolLevel)
            : s.schoolLevel.toLowerCase() === schoolLevelFilter
        )
      : scope.schools;

    const schoolMetrics = await computeDistrictMetrics(
      targetSchools,
      academicYear,
      term,
      assessmentType
    );

    const totalSat = schoolMetrics.reduce((s, m) => s + m.satEntries, 0);
    const totalAbs = schoolMetrics.reduce((s, m) => s + m.absentEntries, 0);
    const totalAbsM = schoolMetrics.reduce((s, m) => s + m.absentM, 0);
    const totalAbsF = schoolMetrics.reduce((s, m) => s + m.absentF, 0);
    const totalEnrolledM = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const totalEnrolledF = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const totalMaleSat = schoolMetrics.reduce((s, m) => s + m.maleSat, 0);
    const totalMalePassed = schoolMetrics.reduce((s, m) => s + m.malePassed, 0);
    const totalFemaleSat = schoolMetrics.reduce((s, m) => s + m.femaleSat, 0);
    const totalFemalePassed = schoolMetrics.reduce((s, m) => s + m.femalePassed, 0);
    const weightedPass = schoolMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries, 0);
    const weightedQual = schoolMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries, 0);
    const weightedMean = schoolMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0);

    const schoolsSummary = [...schoolMetrics]
      .sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore)
      .map((m, idx) => {
        const weakSubjects = m.subjectSummaries
          .filter((s) => s.pass2Rate < 50)
          .sort((a, b) => a.pass2Rate - b.pass2Rate)
          .slice(0, 3)
          .map((s) => `${s.shortName || s.subjectName} (${s.pass2Rate}%)`);

        return {
          rank: idx + 1,
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          schoolCode: m.school.schoolCode,
          schoolLevel: m.school.schoolLevel,
          district: m.school.district,
          isSuspended: m.school.isSuspended,
          enrolledM: m.enrolledM,
          enrolledF: m.enrolledF,
          enrolledTotal: m.enrolledTotal,
          satEntries: m.satEntries,
          absentM: m.absentM,
          absentF: m.absentF,
          absentEntries: m.absentEntries,
          absentRate: m.absentRate,
          malePassRate: m.malePassRate,
          femalePassRate: m.femalePassRate,
          qualityPassRate: m.qualityPassRate,
          overallPassRate: m.overallPassRate,
          meanScore: m.meanScore,
          subjectsAssessed: m.subjectSummaries.length,
          overallAssessmentStatus: m.overallAssessmentStatus,
          poorSubjectsCount: m.poorSubjectsCount,
          weakSubjectsPreview: weakSubjects,
        };
      });

    const periodMetricsList = await Promise.all(
      filters.periods.map(async (p) => ({
        period: p,
        metrics:
          p.academicYear === academicYear && p.term === term
            ? schoolMetrics
            : await computeDistrictMetrics(
                targetSchools,
                p.academicYear,
                p.term,
                assessmentType
              ),
      }))
    );

    const districtTimeline = periodMetricsList
      .map(({ period, metrics: pMetrics }) => {
        const pSat = pMetrics.reduce((s, m) => s + m.satEntries, 0);
        const pAbs = pMetrics.reduce((s, m) => s + m.absentEntries, 0);
        if (pSat + pAbs === 0) return null;
        return {
          label: `${period.academicYear} ${period.term}`,
          academicYear: period.academicYear,
          term: period.term,
          satEntries: pSat,
          absentRate: round1((pAbs / (pSat + pAbs)) * 100),
          overallPassRate:
            pSat > 0
              ? round1(pMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries, 0) / pSat)
              : 0,
          qualityPassRate:
            pSat > 0
              ? round1(pMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries, 0) / pSat)
              : 0,
          meanScore:
            pSat > 0
              ? round1(pMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0) / pSat)
              : 0,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const subjectBreakdown = buildDebsSubjectBreakdown(schoolMetrics);
    const genderAbsenteeismTotals = computeGenderAbsenteeismTotals(schoolMetrics);
    const genderYearDisparities = await computeGenderYearDisparities(
      targetSchools,
      filters.periods,
      assessmentType,
      periodMetricsList.map((p) => ({
        academicYear: p.period.academicYear,
        term: p.period.term,
        metrics: p.metrics,
      }))
    );

    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term, assessmentType, schoolLevel: schoolLevelFilter },
      districtTotals: {
        schoolsCount: targetSchools.length,
        enrolledM: totalEnrolledM,
        enrolledF: totalEnrolledF,
        enrolledTotal: totalEnrolledM + totalEnrolledF,
        satEntries: totalSat,
        absentM: totalAbsM,
        absentF: totalAbsF,
        absentEntries: totalAbs,
        absentRate: totalSat + totalAbs > 0 ? round1((totalAbs / (totalSat + totalAbs)) * 100) : 0,
        overallPassRate: totalSat > 0 ? round1(weightedPass / totalSat) : 0,
        qualityPassRate: totalSat > 0 ? round1(weightedQual / totalSat) : 0,
        meanScore: totalSat > 0 ? round1(weightedMean / totalSat) : 0,
        malePassRate: totalMaleSat > 0 ? round1((totalMalePassed / totalMaleSat) * 100) : 0,
        femalePassRate: totalFemaleSat > 0 ? round1((totalFemalePassed / totalFemaleSat) * 100) : 0,
      },
      genderAbsenteeismTotals,
      genderYearDisparities,
      schoolsSummary,
      districtTimeline,
      ...subjectBreakdown,
    });
  } catch (err) {
    sendServerError(res, 'DEBS overall analysis failed:', err);
  }
});

// 3. Cross-School Comparison by Grade Level (Fair comparison even when schools offer different subjects)
debsRouter.get('/compare-grades', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated');
    const gradeLevel = String(req.query.gradeLevel ?? filters.grades[0] ?? '');

    const schoolMetrics = gradeLevel
      ? await computeDistrictMetrics(
          scope.schools,
          academicYear,
          term,
          assessmentType,
          gradeLevel
        )
      : [];

    const gradeComparisons = schoolMetrics
      .map((m) => {
        const g = m.gradeSummaries.find((x) => x.gradeLevel === gradeLevel);
        if (!g && m.enrolledTotal === 0) return null;
        return {
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          schoolCode: m.school.schoolCode,
          schoolLevel: m.school.schoolLevel,
          district: m.school.district,
          gradeLevel,
          enrolledM: g?.enrolledM ?? m.enrolledM,
          enrolledF: g?.enrolledF ?? m.enrolledF,
          enrolledTotal: g?.enrolledTotal ?? m.enrolledTotal,
          satEntries: g?.satEntries ?? 0,
          absentEntries: g?.absentEntries ?? 0,
          absentRate: g?.absentRate ?? 0,
          malePassRate: g?.malePassRate ?? 0,
          femalePassRate: g?.femalePassRate ?? 0,
          qualityPassRate: g?.qualityPassRate ?? 0,
          overallPassRate: g?.overallPassRate ?? 0,
          meanScore: g?.meanScore ?? 0,
          subjectsAssessedCount: g?.subjectsAssessedCount ?? 0,
          subjectsList: m.subjectSummaries.map((s) => s.shortName || s.subjectName),
          topSubject: g?.topSubject ?? null,
          weakestSubject: g?.weakestSubject ?? null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore);

    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term, assessmentType, gradeLevel },
      comparisons: gradeComparisons,
    });
  } catch (err) {
    sendServerError(res, 'DEBS grade-level comparison failed:', err);
  }
});

// 4. Subject Performance Benchmark & Poorly Performing Subjects Detector
debsRouter.get('/subjects', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated');
    const gradeLevelFilter = String(req.query.gradeLevel ?? '').trim() || undefined;
    const subjectFilter = String(req.query.subjectName ?? '').trim().toLowerCase();
    const threshold = Math.max(10, Math.min(90, Number(req.query.threshold ?? 50)));

    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      assessmentType,
      gradeLevelFilter
    );

    const allSubjectRows: Array<{
      schoolId: number;
      schoolName: string;
      schoolCode: string | null;
      district: string | null;
      gradeLevel: string;
      subjectName: string;
      shortName: string;
      normalizedName: string;
      sat: number;
      absent: number;
      absentRate: number;
      pass1Rate: number;
      pass2Rate: number;
      failCount: number;
      meanScore: number;
    }> = [];

    for (const m of schoolMetrics) {
      for (const s of m.subjectSummaries) {
        allSubjectRows.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          schoolCode: m.school.schoolCode,
          district: m.school.district,
          gradeLevel: s.gradeLevel,
          subjectName: s.subjectName,
          shortName: s.shortName,
          normalizedName: s.normalizedName,
          sat: s.mSat + s.fSat,
          absent: s.mAbs + s.fAbs,
          absentRate: s.absentRate,
          pass1Rate: s.pass1Rate,
          pass2Rate: s.pass2Rate,
          failCount: s.failCount,
          meanScore: s.meanScore,
        });
      }
    }

    const availableSubjects = Array.from(new Set(allSubjectRows.map((r) => r.subjectName))).sort();

    // District Subject Benchmarks (grouped by subjectName across schools)
    const benchmarkMap = new Map<
      string,
      {
        subjectName: string;
        schoolsCount: number;
        totalSat: number;
        totalAbs: number;
        weightedPass2: number;
        weightedMean: number;
        schoolEntries: typeof allSubjectRows;
      }
    >();

    for (const row of allSubjectRows) {
      if (subjectFilter && !row.subjectName.toLowerCase().includes(subjectFilter)) continue;
      const key = row.normalizedName;
      if (!benchmarkMap.has(key)) {
        benchmarkMap.set(key, {
          subjectName: row.subjectName,
          schoolsCount: 0,
          totalSat: 0,
          totalAbs: 0,
          weightedPass2: 0,
          weightedMean: 0,
          schoolEntries: [],
        });
      }
      const b = benchmarkMap.get(key)!;
      b.schoolEntries.push(row);
      b.totalSat += row.sat;
      b.totalAbs += row.absent;
      b.weightedPass2 += row.pass2Rate * row.sat;
      b.weightedMean += row.meanScore * row.sat;
    }

    const subjectBenchmarks = Array.from(benchmarkMap.values())
      .map((b) => ({
        subjectName: b.subjectName,
        schoolsOfferingCount: new Set(b.schoolEntries.map((e) => e.schoolId)).size,
        totalSat: b.totalSat,
        totalAbs: b.totalAbs,
        districtPassRate: b.totalSat > 0 ? round1(b.weightedPass2 / b.totalSat) : 0,
        districtMeanScore: b.totalSat > 0 ? round1(b.weightedMean / b.totalSat) : 0,
        schools: b.schoolEntries.sort((x, y) => y.pass2Rate - x.pass2Rate),
      }))
      .sort((a, b) => a.districtPassRate - b.districtPassRate);

    // Poorly Performing Subjects per school
    const poorlyPerforming = allSubjectRows
      .filter((r) => r.sat > 0 && (r.pass2Rate < threshold || r.meanScore < threshold))
      .map((r) => ({
        ...r,
        severity: r.pass2Rate < 35 || r.meanScore < 35 ? 'critical' : 'warning',
      }))
      .sort((a, b) => a.pass2Rate - b.pass2Rate || a.meanScore - b.meanScore);

    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: {
        academicYear,
        term,
        assessmentType,
        gradeLevel: gradeLevelFilter || '',
        subjectName: subjectFilter,
        threshold,
      },
      availableSubjects,
      subjectBenchmarks,
      poorlyPerforming,
    });
  } catch (err) {
    sendServerError(res, 'DEBS subjects diagnostics failed:', err);
  }
});

// 5. Absenteeism & Assessment Administration Audit + Follow-Up Recommendations
debsRouter.get('/absenteeism-assessments', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? '2026');
    const term = String(req.query.term ?? 'Term 1');
    const absentThreshold = Math.max(1, Math.min(50, Number(req.query.absentThreshold ?? 10)));

    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      'Consolidated'
    );

    const genderAbsenteeismTotals = computeGenderAbsenteeismTotals(schoolMetrics);

    const schoolsAudit = schoolMetrics.map((m) => {
      const test1 = m.assessmentCoverage.find((c) => c.assessmentType === 'Test 1')!;
      const test2 = m.assessmentCoverage.find((c) => c.assessmentType === 'Test 2')!;
      const eot = m.assessmentCoverage.find((c) => c.assessmentType === 'End of Term Test')!;

      const boysAbsentRate =
        m.maleSat + m.absentM > 0 ? round1((m.absentM / (m.maleSat + m.absentM)) * 100) : 0;
      const girlsAbsentRate =
        m.femaleSat + m.absentF > 0 ? round1((m.absentF / (m.femaleSat + m.absentF)) * 100) : 0;

      const highAbsentSubjects = m.subjectSummaries
        .filter((s) => s.absentRate >= absentThreshold || s.mAbs + s.fAbs > 0)
        .sort((a, b) => b.absentRate - a.absentRate)
        .slice(0, 4)
        .map((s) => ({
          gradeLevel: s.gradeLevel,
          subjectName: s.subjectName,
          absentCount: s.mAbs + s.fAbs,
          absentRate: s.absentRate,
        }));

      return {
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        isSuspended: m.school.isSuspended,
        enrolledTotal: m.enrolledTotal,
        satEntries: m.satEntries,
        absentM: m.absentM,
        absentF: m.absentF,
        boysAbsentRate,
        girlsAbsentRate,
        absentEntries: m.absentEntries,
        absentRate: m.absentRate,
        highAbsenteeismFlag: m.absentRate >= absentThreshold,
        overallAssessmentStatus: m.overallAssessmentStatus,
        test1,
        test2,
        endOfTerm: eot,
        highAbsentSubjects,
      };
    });

    // Auto-generated Follow-Up Recommendations
    const recommendations: Array<{
      schoolId: number;
      schoolName: string;
      category: 'assessment_missing' | 'high_absenteeism' | 'poor_subject_performance';
      priority: 'critical' | 'high';
      subjectOrGrade: string;
      reason: string;
    }> = [];

    for (const m of schoolMetrics) {
      if (m.enrolledTotal === 0) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: 'assessment_missing',
          priority: 'high',
          subjectOrGrade: `${academicYear} Enrollments`,
          reason: `No learner enrollments recorded for ${academicYear}. Verify school onboarding and data upload.`,
        });
        continue;
      }

      const missingTests = m.assessmentCoverage
        .filter((c) => c.status === 'Not Administered')
        .map((c) => c.assessmentType);
      const partialTests = m.assessmentCoverage
        .filter((c) => c.status === 'Partial')
        .map((c) => `${c.assessmentType} (${c.completionRate}%)`);

      if (missingTests.length > 0) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: 'assessment_missing',
          priority: missingTests.length === ASSESSMENT_TYPES.length ? 'critical' : 'high',
          subjectOrGrade: missingTests.join(', '),
          reason: `${m.school.schoolName} has not administered ${missingTests.join(', ')} for ${term} ${academicYear}.`,
        });
      } else if (partialTests.length > 0) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: 'assessment_missing',
          priority: 'high',
          subjectOrGrade: partialTests.join(', '),
          reason: `Incomplete assessment submission detected: ${partialTests.join(', ')}.`,
        });
      }

      if (m.absentRate >= absentThreshold) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: 'high_absenteeism',
          priority: m.absentRate >= 20 ? 'critical' : 'high',
          subjectOrGrade: `${m.absentRate}% Absenteeism`,
          reason: `Absenteeism rate (${m.absentRate}%, ${m.absentEntries} absent entries) exceeds ${absentThreshold}% district threshold.`,
        });
      }

      const worstSubs = m.subjectSummaries
        .filter((s) => s.pass2Rate < 50)
        .sort((a, b) => a.pass2Rate - b.pass2Rate)
        .slice(0, 2);
      for (const ws of worstSubs) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: 'poor_subject_performance',
          priority: ws.pass2Rate < 35 ? 'critical' : 'high',
          subjectOrGrade: `${ws.subjectName} (${ws.gradeLevel})`,
          reason: `${ws.subjectName} in ${ws.gradeLevel} recorded ${ws.pass2Rate}% pass rate (Mean: ${ws.meanScore}%).`,
        });
      }
    }

    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term, absentThreshold },
      genderAbsenteeismTotals,
      schoolsAudit,
      recommendations,
    });
  } catch (err) {
    sendServerError(res, 'DEBS absenteeism & assessments audit failed:', err);
  }
});

// 6. Linked Schools Registry (How many schools are linked to the system + readiness summary)
debsRouter.get('/schools', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? '2026');
    const term = String(req.query.term ?? 'Term 1');

    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      'Consolidated'
    );

    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term },
      summary: {
        totalLinked: scope.schools.length,
        activeCount: scope.schools.filter((s) => s.isSuspended === 0).length,
        suspendedCount: scope.schools.filter((s) => s.isSuspended === 1).length,
        setupCompleteCount: scope.schools.filter((s) => s.gradeSetupDone === 1).length,
      },
      schools: schoolMetrics.map((m) => ({
        id: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        province: m.school.province,
        isSuspended: m.school.isSuspended,
        complianceStatus: m.school.complianceStatus,
        gradeSetupDone: m.school.gradeSetupDone === 1,
        enrolledM: m.enrolledM,
        enrolledF: m.enrolledF,
        enrolledTotal: m.enrolledTotal,
        teachersCount: m.teachersCount,
        subjectsConfiguredCount: m.subjectsConfiguredCount,
        overallAssessmentStatus: m.overallAssessmentStatus,
        overallPassRate: m.overallPassRate,
        absentRate: m.absentRate,
      })),
    });
  } catch (err) {
    sendServerError(res, 'DEBS linked schools fetch failed:', err);
  }
});

// 7. Follow-Up Directives CRUD
debsRouter.get('/followups', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const schoolIdsList = scope.schools.map((s) => s.id);
    const schoolMap = new Map(scope.schools.map((s) => [s.id, s]));

    const rows = schoolIdsList.length
      ? await db
          .select()
          .from(debsFollowups)
          .where(inArray(debsFollowups.schoolId, schoolIdsList))
          .orderBy(desc(debsFollowups.createdAt))
      : [];

    const scoped = rows.map((r) => ({
      ...r,
      schoolName: schoolMap.get(r.schoolId)?.schoolName ?? 'School',
      schoolCode: schoolMap.get(r.schoolId)?.schoolCode ?? null,
    }));

    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      schools: scope.schools.map((s) => ({ id: s.id, schoolName: s.schoolName, district: s.district })),
      followups: scoped,
    });
  } catch (err) {
    sendServerError(res, 'Fetch DEBS follow-ups failed:', err);
  }
});

debsRouter.post('/followups', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const schoolId = Number(req.body?.schoolId);
    const academicYear = String(req.body?.academicYear ?? '2026').trim();
    const term = String(req.body?.term ?? 'Term 1').trim();
    const category = String(req.body?.category ?? 'general_inspection').trim();
    const subjectOrGrade = String(req.body?.subjectOrGrade ?? '').trim() || null;
    const priority = String(req.body?.priority ?? 'high').trim();
    const notes = String(req.body?.notes ?? '').trim();

    const targetSchool = scope.schools.find((s) => s.id === schoolId);
    if (!targetSchool || !notes) {
      return res
        .status(400)
        .json({ error: 'Valid district school and follow-up directive notes are required.' });
    }

    const [created] = await insertReturning(db, debsFollowups, {
      debsOfficerId: scope.officer.id,
      schoolId: targetSchool.id,
      district: targetSchool.district || scope.officer.district,
      academicYear,
      term,
      category,
      subjectOrGrade,
      priority,
      status: 'open',
      notes,
    });

    res.status(201).json({ followup: created });
  } catch (err) {
    sendServerError(res, 'Create DEBS follow-up failed:', err);
  }
});

debsRouter.patch('/followups/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid follow-up ID is required.' });
    const status = String(req.body?.status ?? '').trim();
    if (!['open', 'acknowledged', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid follow-up status.' });
    }

    const [existing] = await db
      .select()
      .from(debsFollowups)
      .where(eq(debsFollowups.id, id))
      .limit(1);
    if (!existing || !scope.schools.some((s) => s.id === existing.schoolId)) {
      return res.status(404).json({ error: 'Follow-up directive not found in your district.' });
    }

    const [updated] = await updateReturning(
      db,
      debsFollowups,
      {
        status,
        resolvedAt: status === 'resolved' ? new Date() : null,
      },
      eq(debsFollowups.id, id)
    );

    res.json({ followup: updated });
  } catch (err) {
    sendServerError(res, 'Update DEBS follow-up failed:', err);
  }
});

// 8. District Year & Same-Grade Term-by-Gender Result Comparison
debsRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'debs')) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: 'DEBS officer scope unavailable.' });

    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const validSchoolId =
      selectedSchoolId && scope.schools.some((s) => s.id === selectedSchoolId)
        ? selectedSchoolId
        : null;

    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId
        ? scope.schools.find((s) => s.id === validSchoolId)?.schoolName || `${scope.effectiveDistrict} District`
        : `${scope.effectiveDistrict} District`,
      schoolIds: scope.schools.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear: String(req.query.academicYear ?? '').trim() || undefined,
      gradeLevel: String(req.query.gradeLevel ?? '').trim() || undefined,
      assessmentType: String(req.query.assessmentType ?? 'Consolidated').trim(),
      schoolOptions: scope.schools.map((s) => ({ id: s.id, schoolName: s.schoolName })),
    });

    res.json(comparison);
  } catch (err) {
    sendServerError(res, 'DEBS result comparison failed:', err);
  }
});

