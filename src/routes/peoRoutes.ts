import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { Router } from 'express';
import { insertReturning, updateReturning } from '../db/compat.ts';
import { db } from '../db/index.ts';
import {
  debsFollowups,
  debsOfficers,
  marks,
  peoDirectives,
  peoOfficers,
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
  DebsGenderDisparityBreakdown,
  PeoDistrictComparisonItem,
} from '../types/edulincore.ts';
import { parsePositiveInt, requireRole, roundToOneDecimal, sendServerError, toUpperName } from './helpers.ts';

export const peoRouter = Router();

interface PeoScope {
  officer: typeof peoOfficers.$inferSelect;
  effectiveProvince: string;
  schools: Array<typeof schools.$inferSelect>;
  districts: string[];
  debsList: Array<typeof debsOfficers.$inferSelect>;
}

const r1 = roundToOneDecimal;

async function resolvePeoScope(req: AuthRequest): Promise<PeoScope | null> {
  const officerId = req.dbUser?.linkedEntityId;
  if (!officerId) return null;

  const [officer] = await db
    .select()
    .from(peoOfficers)
    .where(and(eq(peoOfficers.id, officerId), eq(peoOfficers.isActive, 1)))
    .limit(1);

  if (!officer) return null;
  const effectiveProvince = officer.province.trim();
  if (!effectiveProvince || effectiveProvince.toLowerCase() === 'all provinces') {
    return null;
  }

  const [allSchools, allDebs] = await Promise.all([
    db
      .select()
      .from(schools)
      .where(and(eq(schools.isDeleted, 0), eq(schools.isDemo, officer.isDemo)))
      .orderBy(asc(schools.schoolName)),
    db
      .select()
      .from(debsOfficers)
      .where(and(eq(debsOfficers.isDemo, officer.isDemo), eq(debsOfficers.isActive, 1)))
      .orderBy(asc(debsOfficers.district)),
  ]);

  const scopedSchools = allSchools.filter(
    (s) => (s.province || '').trim().toLowerCase() === effectiveProvince.toLowerCase()
  );

  const scopedDebs = allDebs.filter(
    (d) => (d.province || '').trim().toLowerCase() === effectiveProvince.toLowerCase()
  );

  const districtSet = new Set<string>();
  for (const s of scopedSchools) {
    if (s.district?.trim()) districtSet.add(s.district.trim());
  }
  for (const d of scopedDebs) {
    if (d.district?.trim() && d.district.trim().toLowerCase() !== 'all districts') {
      districtSet.add(d.district.trim());
    }
  }

  return {
    officer,
    effectiveProvince,
    schools: scopedSchools,
    districts: Array.from(districtSet).sort(),
    debsList: scopedDebs,
  };
}

async function getProvinceFilterOptions(scopedSchools: Array<typeof schools.$inferSelect>) {
  const schoolIds = scopedSchools.map((s) => s.id);
  if (schoolIds.length === 0) {
    return {
      years: ['2026'],
      grades: [] as string[],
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
    periods: periodKeys.length
      ? periodKeys.map((k) => {
          const [academicYear, term] = k.split('|');
          return { academicYear, term };
        })
      : [{ academicYear: '2026', term: 'Term 1' }],
  };
}

async function computeProvinceMetrics(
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

function summarizeGenderDisparity(schoolMetrics: SchoolPeriodMetrics[]): DebsGenderDisparityBreakdown {
  const boysEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
  const girlsEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
  const boysSat = schoolMetrics.reduce((s, m) => s + m.maleSat, 0);
  const girlsSat = schoolMetrics.reduce((s, m) => s + m.femaleSat, 0);
  const boysPassed = schoolMetrics.reduce((s, m) => s + m.malePassed, 0);
  const girlsPassed = schoolMetrics.reduce((s, m) => s + m.femalePassed, 0);
  const boysQuality = schoolMetrics.reduce((s, m) => s + m.maleQuality, 0);
  const girlsQuality = schoolMetrics.reduce((s, m) => s + m.femaleQuality, 0);
  const boysScoreSum = schoolMetrics.reduce((s, m) => s + m.maleScoreSum, 0);
  const girlsScoreSum = schoolMetrics.reduce((s, m) => s + m.femaleScoreSum, 0);
  const boysAbsentCount = schoolMetrics.reduce((s, m) => s + m.absentM, 0);
  const girlsAbsentCount = schoolMetrics.reduce((s, m) => s + m.absentF, 0);

  const boysPassRate = boysSat > 0 ? r1((boysPassed / boysSat) * 100) : 0;
  const girlsPassRate = girlsSat > 0 ? r1((girlsPassed / girlsSat) * 100) : 0;
  const boysQualityRate = boysSat > 0 ? r1((boysQuality / boysSat) * 100) : 0;
  const girlsQualityRate = girlsSat > 0 ? r1((girlsQuality / girlsSat) * 100) : 0;

  return {
    boysEnrolled,
    girlsEnrolled,
    boysSat,
    girlsSat,
    boysPassRate,
    girlsPassRate,
    passGap: r1(girlsPassRate - boysPassRate),
    boysQualityRate,
    girlsQualityRate,
    qualityGap: r1(girlsQualityRate - boysQualityRate),
    boysMeanScore: boysSat > 0 ? r1(boysScoreSum / boysSat) : 0,
    girlsMeanScore: girlsSat > 0 ? r1(girlsScoreSum / girlsSat) : 0,
    boysAbsentCount,
    girlsAbsentCount,
    boysAbsentRate:
      boysSat + boysAbsentCount > 0 ? r1((boysAbsentCount / (boysSat + boysAbsentCount)) * 100) : 0,
    girlsAbsentRate:
      girlsSat + girlsAbsentCount > 0 ? r1((girlsAbsentCount / (girlsSat + girlsAbsentCount)) * 100) : 0,
    absentGap: r1(
      (girlsSat + girlsAbsentCount > 0 ? r1((girlsAbsentCount / (girlsSat + girlsAbsentCount)) * 100) : 0) -
        (boysSat + boysAbsentCount > 0 ? r1((boysAbsentCount / (boysSat + boysAbsentCount)) * 100) : 0)
    ),
  };
}

function buildDistrictLeagueTable(
  districts: string[],
  scopedSchools: Array<typeof schools.$inferSelect>,
  schoolMetrics: SchoolPeriodMetrics[]
): PeoDistrictComparisonItem[] {
  const items: PeoDistrictComparisonItem[] = districts.map((dist) => {
    const distSchools = scopedSchools.filter(
      (s) => (s.district || '').trim().toLowerCase() === dist.toLowerCase()
    );
    const distMetrics = schoolMetrics.filter(
      (m) => (m.school.district || '').trim().toLowerCase() === dist.toLowerCase()
    );

    const enrolledM = distMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const enrolledF = distMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const satEntries = distMetrics.reduce((s, m) => s + m.satEntries, 0);
    const absentEntries = distMetrics.reduce((s, m) => s + m.absentEntries, 0);
    const boysSat = distMetrics.reduce((s, m) => s + m.maleSat, 0);
    const girlsSat = distMetrics.reduce((s, m) => s + m.femaleSat, 0);
    const boysPassed = distMetrics.reduce((s, m) => s + m.malePassed, 0);
    const girlsPassed = distMetrics.reduce((s, m) => s + m.femalePassed, 0);

    const overallPassRate =
      satEntries > 0
        ? r1((distMetrics.reduce((s, m) => s + (m.overallPassRate * m.satEntries) / 100, 0) / satEntries) * 100)
        : 0;
    const qualityPassRate =
      satEntries > 0
        ? r1((distMetrics.reduce((s, m) => s + (m.qualityPassRate * m.satEntries) / 100, 0) / satEntries) * 100)
        : 0;
    const meanScore =
      satEntries > 0
        ? r1(distMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0) / satEntries)
        : 0;

    const boysPassRate = boysSat > 0 ? r1((boysPassed / boysSat) * 100) : 0;
    const girlsPassRate = girlsSat > 0 ? r1((girlsPassed / girlsSat) * 100) : 0;
    const absentRate =
      satEntries + absentEntries > 0 ? r1((absentEntries / (satEntries + absentEntries)) * 100) : 0;

    const allCov = distMetrics.flatMap((m) => m.assessmentCoverage);
    const recTotal = allCov.reduce((s, c) => s + c.recordedMarks, 0);
    const expTotal = allCov.reduce((s, c) => s + c.expectedMarks, 0);
    const assessmentCompletionRate = expTotal > 0 ? Math.min(100, r1((recTotal / expTotal) * 100)) : 0;

    const poorSubjectsCount = distMetrics.reduce((s, m) => s + m.poorSubjectsCount, 0);
    const priorityLevel: PeoDistrictComparisonItem['priorityLevel'] =
      satEntries === 0 || overallPassRate < 50 || absentRate >= 10
        ? 'Priority Intervention'
        : overallPassRate >= 70 && absentRate < 5
        ? 'Strong'
        : 'Monitor';

    return {
      rank: 0,
      district: dist,
      schoolsCount: distSchools.length,
      activeSchoolsCount: distSchools.filter((s) => s.isSuspended === 0).length,
      suspendedSchoolsCount: distSchools.filter((s) => s.isSuspended === 1).length,
      teachersCount: distMetrics.reduce((s, m) => s + m.teachersCount, 0),
      enrolledM,
      enrolledF,
      enrolledTotal: enrolledM + enrolledF,
      satEntries,
      absentEntries,
      absentRate,
      boysSat,
      girlsSat,
      boysPassRate,
      girlsPassRate,
      genderParityGap: r1(girlsPassRate - boysPassRate),
      qualityPassRate,
      overallPassRate,
      meanScore,
      assessmentCompletionRate,
      poorSubjectsCount,
      priorityLevel,
    };
  });

  items.sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore);
  return items.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

// 1. Provincial Executive Overview
peoRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated').trim();
    const districtFilter = String(req.query.district ?? '').trim();

    const activeSchools = districtFilter
      ? scope.schools.filter(
          (s) => (s.district || '').trim().toLowerCase() === districtFilter.toLowerCase()
        )
      : scope.schools;

    const [filterOptions, schoolMetrics, directives, followups, comparisonPreview] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(activeSchools, academicYear, term, assessmentType),
      db
        .select()
        .from(peoDirectives)
        .where(eq(peoDirectives.province, scope.effectiveProvince))
        .orderBy(desc(peoDirectives.createdAt)),
      scope.schools.length > 0
        ? db
            .select()
            .from(debsFollowups)
            .where(inArray(debsFollowups.schoolId, scope.schools.map((s) => s.id)))
            .orderBy(desc(debsFollowups.createdAt))
        : Promise.resolve([]),
      buildResultComparisonAnalysis({
        scopeLabel: `${scope.effectiveProvince} Province`,
        schoolIds: activeSchools.map((s) => s.id),
        academicYear,
        assessmentType,
      }),
    ]);

    const enrolledM = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const enrolledF = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const satEntries = schoolMetrics.reduce((s, m) => s + m.satEntries, 0);
    const absentEntries = schoolMetrics.reduce((s, m) => s + m.absentEntries, 0);

    const overallPassRate =
      satEntries > 0
        ? r1((schoolMetrics.reduce((s, m) => s + (m.overallPassRate * m.satEntries) / 100, 0) / satEntries) * 100)
        : 0;
    const qualityPassRate =
      satEntries > 0
        ? r1((schoolMetrics.reduce((s, m) => s + (m.qualityPassRate * m.satEntries) / 100, 0) / satEntries) * 100)
        : 0;
    const meanScore =
      satEntries > 0
        ? r1(schoolMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0) / satEntries)
        : 0;

    const allCov = schoolMetrics.flatMap((m) => m.assessmentCoverage);
    const totalRec = allCov.reduce((s, c) => s + c.recordedMarks, 0);
    const totalExp = allCov.reduce((s, c) => s + c.expectedMarks, 0);
    const assessmentCompletionRate = totalExp > 0 ? Math.min(100, r1((totalRec / totalExp) * 100)) : 0;

    const primaryGradeSummaries = schoolMetrics.flatMap((m) =>
      m.gradeSummaries.filter((g) => g.isPrimary)
    );
    const secondaryGradeSummaries = schoolMetrics.flatMap((m) =>
      m.gradeSummaries.filter((g) => !g.isPrimary)
    );

    const aggSection = (items: typeof primaryGradeSummaries) => {
      const eM = items.reduce((s, g) => s + g.enrolledM, 0);
      const eF = items.reduce((s, g) => s + g.enrolledF, 0);
      const sat = items.reduce((s, g) => s + g.satEntries, 0);
      const abs = items.reduce((s, g) => s + g.absentEntries, 0);
      const passedWeighted = items.reduce((s, g) => s + (g.overallPassRate * g.satEntries) / 100, 0);
      const meanWeighted = items.reduce((s, g) => s + g.meanScore * g.satEntries, 0);
      return {
        enrolledM: eM,
        enrolledF: eF,
        enrolledTotal: eM + eF,
        satEntries: sat,
        absentEntries: abs,
        overallPassRate: sat > 0 ? r1((passedWeighted / sat) * 100) : 0,
        meanScore: sat > 0 ? r1(meanWeighted / sat) : 0,
      };
    };

    const genderDisparity = summarizeGenderDisparity(schoolMetrics);
    const yearlyYears = filterOptions.years.slice(0, 3).sort((a, b) => a.localeCompare(b));
    const genderDisparityByYear = await Promise.all(
      yearlyYears.map(async (yr) => {
        const preferredTerm = yr === academicYear ? term : yr === '2025' ? 'Term 3' : 'Term 1';
        const yrMetrics = await computeProvinceMetrics(activeSchools, yr, preferredTerm, assessmentType);
        return {
          academicYear: yr,
          term: preferredTerm,
          breakdown: summarizeGenderDisparity(yrMetrics),
        };
      })
    );

    const districtComparison = buildDistrictLeagueTable(
      scope.districts,
      scope.schools,
      districtFilter ? await computeProvinceMetrics(scope.schools, academicYear, term, assessmentType) : schoolMetrics
    );

    res.json({
      officer: {
        id: scope.officer.id,
        fullName: toUpperName(scope.officer.fullName),
        email: scope.officer.email,
        province: scope.effectiveProvince,
        officeTitle: scope.officer.officeTitle,
        isDemo: scope.officer.isDemo === 1,
      },
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      filterOptions,
      period: { academicYear, term, assessmentType, district: districtFilter },
      overview: {
        totalDistricts: scope.districts.length,
        debsOfficersActive: scope.debsList.length,
        totalSchools: activeSchools.length,
        activeSchools: activeSchools.filter((s) => s.isSuspended === 0).length,
        suspendedSchools: activeSchools.filter((s) => s.isSuspended === 1).length,
        primarySchools: activeSchools.filter((s) => s.schoolLevel === 'primary').length,
        secondarySchools: activeSchools.filter((s) => s.schoolLevel === 'secondary').length,
        combinedSchools: activeSchools.filter((s) => isCombinedSchoolLevel(s.schoolLevel)).length,
        totalTeachers: schoolMetrics.reduce((s, m) => s + m.teachersCount, 0),
        enrolledM,
        enrolledF,
        totalStudents: enrolledM + enrolledF,
        satEntries,
        absentEntries,
        absentRate:
          satEntries + absentEntries > 0 ? r1((absentEntries / (satEntries + absentEntries)) * 100) : 0,
        overallPassRate,
        qualityPassRate,
        meanScore,
        assessmentCompletionRate,
        openDirectivesCount: directives.filter((d) => d.status !== 'resolved').length,
        openDebsFollowupsCount: followups.filter((f) => f.status !== 'resolved').length,
      },
      levelSplit: {
        primary: aggSection(primaryGradeSummaries),
        secondary: aggSection(secondaryGradeSummaries),
      },
      genderDisparity,
      genderDisparityByYear,
      districtComparison,
      comparisonHighlights: {
        yearNarrative: comparisonPreview.yearNarrative,
        yearGuidance: comparisonPreview.yearGuidance,
        periodDelta: comparisonPreview.periodDelta,
        yearComparison: comparisonPreview.yearComparison,
      },
      schoolComparison: schoolMetrics.map((m) => ({
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        isSuspended: m.school.isSuspended,
        enrolledTotal: m.enrolledTotal,
        satEntries: m.satEntries,
        absentRate: m.absentRate,
        overallPassRate: m.overallPassRate,
        qualityPassRate: m.qualityPassRate,
        meanScore: m.meanScore,
        overallAssessmentStatus: m.overallAssessmentStatus,
        poorSubjectsCount: m.poorSubjectsCount,
      })),
      directives: directives.slice(0, 6),
    });
  } catch (err) {
    sendServerError(res, 'PEO dashboard failed:', err);
  }
});

// 2. District Comparison Matrix & School Drill-Down
peoRouter.get('/districts', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated').trim();
    const selectedDistrict = String(req.query.district ?? '').trim() || scope.districts[0] || '';

    const [filterOptions, allMetrics] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(scope.schools, academicYear, term, assessmentType),
    ]);

    const districtLeague = buildDistrictLeagueTable(scope.districts, scope.schools, allMetrics);

    const districtDetails = scope.districts.map((dist) => {
      const debs = scope.debsList.find(
        (d) => d.district.trim().toLowerCase() === dist.toLowerCase()
      );
      const distSchools = allMetrics.filter(
        (m) => (m.school.district || '').trim().toLowerCase() === dist.toLowerCase()
      );

      // Aggregate subject pass rates inside this district
      const subAgg = new Map<string, { subjectName: string; shortName: string; sat: number; passed: number; scoreSum: number }>();
      for (const m of distSchools) {
        for (const sub of m.subjectSummaries) {
          const cur = subAgg.get(sub.subjectName) ?? {
            subjectName: sub.subjectName,
            shortName: sub.shortName,
            sat: 0,
            passed: 0,
            scoreSum: 0,
          };
          const subSat = sub.mSat + sub.fSat;
          cur.sat += subSat;
          cur.passed += sub.pass2Count;
          cur.scoreSum += sub.meanScore * subSat;
          subAgg.set(sub.subjectName, cur);
        }
      }

      const subjectsSummary = Array.from(subAgg.values())
        .map((s) => ({
          subjectName: s.subjectName,
          shortName: s.shortName,
          sat: s.sat,
          passRate: s.sat > 0 ? r1((s.passed / s.sat) * 100) : 0,
          meanScore: s.sat > 0 ? r1(s.scoreSum / s.sat) : 0,
        }))
        .sort((a, b) => a.passRate - b.passRate);

      return {
        district: dist,
        debsOfficer: debs
          ? { fullName: toUpperName(debs.fullName), email: debs.email, phoneNumber: debs.phoneNumber }
          : null,
        league: districtLeague.find((l) => l.district === dist) ?? null,
        schools: distSchools.map((m) => ({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          schoolCode: m.school.schoolCode,
          schoolLevel: m.school.schoolLevel,
          isSuspended: m.school.isSuspended,
          enrolledTotal: m.enrolledTotal,
          satEntries: m.satEntries,
          absentRate: m.absentRate,
          malePassRate: m.malePassRate,
          femalePassRate: m.femalePassRate,
          overallPassRate: m.overallPassRate,
          qualityPassRate: m.qualityPassRate,
          meanScore: m.meanScore,
          overallAssessmentStatus: m.overallAssessmentStatus,
          poorSubjectsCount: m.poorSubjectsCount,
        })),
        weakestSubjects: subjectsSummary.slice(0, 4),
      };
    });

    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      selectedDistrict,
      filterOptions,
      districtLeague,
      districtDetails,
    });
  } catch (err) {
    sendServerError(res, 'PEO districts comparison failed:', err);
  }
});

// 3. Provincial Year & Same-Grade Term-by-Gender Result Comparison
peoRouter.get('/analytics/comparison', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const districtFilter = String(req.query.district ?? '').trim();
    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const academicYear = String(req.query.academicYear ?? '').trim() || undefined;
    const gradeLevel = String(req.query.gradeLevel ?? '').trim() || undefined;
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated').trim();

    const districtSchools = districtFilter
      ? scope.schools.filter(
          (s) => (s.district || '').trim().toLowerCase() === districtFilter.toLowerCase()
        )
      : scope.schools;

    const validSchoolId =
      selectedSchoolId && districtSchools.some((s) => s.id === selectedSchoolId)
        ? selectedSchoolId
        : null;

    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId
        ? districtSchools.find((s) => s.id === validSchoolId)?.schoolName || `${scope.effectiveProvince} Province`
        : districtFilter
        ? `${districtFilter} District (${scope.effectiveProvince})`
        : `${scope.effectiveProvince} Province (All Districts)`,
      schoolIds: districtSchools.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear,
      gradeLevel,
      assessmentType,
      schoolOptions: districtSchools.map((s) => ({ id: s.id, schoolName: s.schoolName })),
    });

    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      selectedDistrict: districtFilter,
      ...comparison,
    });
  } catch (err) {
    sendServerError(res, 'PEO result comparison failed:', err);
  }
});

// 4. Provincial Subject Benchmarks & Weak Subject Hotspots
peoRouter.get('/subjects', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const assessmentType = String(req.query.assessmentType ?? 'Consolidated').trim();
    const districtFilter = String(req.query.district ?? '').trim();

    const activeSchools = districtFilter
      ? scope.schools.filter(
          (s) => (s.district || '').trim().toLowerCase() === districtFilter.toLowerCase()
        )
      : scope.schools;

    const [filterOptions, schoolMetrics] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(activeSchools, academicYear, term, assessmentType),
    ]);

    const subMap = new Map<
      string,
      {
        subjectName: string;
        shortName: string;
        schoolsCount: number;
        sat: number;
        absent: number;
        mSat: number;
        fSat: number;
        pass1Count: number;
        pass2Count: number;
        meanWeighted: number;
        weakCampuses: Array<{ schoolId: number; schoolName: string; district: string; passRate: number; meanScore: number }>;
      }
    >();

    for (const m of schoolMetrics) {
      for (const s of m.subjectSummaries) {
        const cur = subMap.get(s.subjectName) ?? {
          subjectName: s.subjectName,
          shortName: s.shortName,
          schoolsCount: 0,
          sat: 0,
          absent: 0,
          mSat: 0,
          fSat: 0,
          pass1Count: 0,
          pass2Count: 0,
          meanWeighted: 0,
          weakCampuses: [],
        };
        const subSat = s.mSat + s.fSat;
        const subAbs = s.mAbs + s.fAbs;
        cur.schoolsCount += 1;
        cur.sat += subSat;
        cur.absent += subAbs;
        cur.mSat += s.mSat;
        cur.fSat += s.fSat;
        cur.pass1Count += s.pass1Count;
        cur.pass2Count += s.pass2Count;
        cur.meanWeighted += s.meanScore * subSat;
        if (subSat > 0 && s.pass2Rate < 65) {
          cur.weakCampuses.push({
            schoolId: m.school.id,
            schoolName: m.school.schoolName,
            district: m.school.district || 'Unassigned',
            passRate: s.pass2Rate,
            meanScore: s.meanScore,
          });
        }
        subMap.set(s.subjectName, cur);
      }
    }

    const benchmarks = Array.from(subMap.values())
      .map((s) => ({
        subjectName: s.subjectName,
        shortName: s.shortName,
        schoolsCount: s.schoolsCount,
        sat: s.sat,
        absent: s.absent,
        mSat: s.mSat,
        fSat: s.fSat,
        qualityPassRate: s.sat > 0 ? r1((s.pass1Count / s.sat) * 100) : 0,
        overallPassRate: s.sat > 0 ? r1((s.pass2Count / s.sat) * 100) : 0,
        meanScore: s.sat > 0 ? r1(s.meanWeighted / s.sat) : 0,
        weakCampusesCount: s.weakCampuses.length,
        weakCampuses: s.weakCampuses.sort((a, b) => a.passRate - b.passRate),
      }))
      .sort((a, b) => a.overallPassRate - b.overallPassRate);

    const hotspots = benchmarks.flatMap((b) =>
      b.weakCampuses.map((c) => ({
        subjectName: b.subjectName,
        shortName: b.shortName,
        ...c,
      }))
    );

    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      filterOptions,
      benchmarks,
      hotspots: hotspots.sort((a, b) => a.passRate - b.passRate),
    });
  } catch (err) {
    sendServerError(res, 'PEO subject benchmarks failed:', err);
  }
});

// 5. Policy & Exam Compliance Audit across Districts
peoRouter.get('/compliance', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const districtFilter = String(req.query.district ?? '').trim();

    const activeSchools = districtFilter
      ? scope.schools.filter(
          (s) => (s.district || '').trim().toLowerCase() === districtFilter.toLowerCase()
        )
      : scope.schools;

    const [filterOptions, schoolMetrics] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(activeSchools, academicYear, term, 'Consolidated'),
    ]);

    const complianceRows = schoolMetrics.map((m) => {
      const test1 = m.assessmentCoverage.find((a) => a.assessmentType === ASSESSMENT_TYPES[0]);
      const test2 = m.assessmentCoverage.find((a) => a.assessmentType === ASSESSMENT_TYPES[1]);
      const eot = m.assessmentCoverage.find((a) => a.assessmentType === ASSESSMENT_TYPES[2]);
      return {
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        district: m.school.district || 'Unassigned',
        schoolLevel: m.school.schoolLevel,
        isSuspended: m.school.isSuspended === 1,
        gradeSetupDone: m.school.gradeSetupDone === 1,
        complianceStatus: m.school.complianceStatus,
        enrolledM: m.enrolledM,
        enrolledF: m.enrolledF,
        absentM: m.absentM,
        absentF: m.absentF,
        absentRate: m.absentRate,
        overallAssessmentStatus: m.overallAssessmentStatus,
        test1Completion: test1?.completionRate ?? 0,
        test2Completion: test2?.completionRate ?? 0,
        eotCompletion: eot?.completionRate ?? 0,
      };
    });

    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      filterOptions,
      summary: {
        totalSchools: complianceRows.length,
        administeredCount: complianceRows.filter((r) => r.overallAssessmentStatus === 'Administered').length,
        partialCount: complianceRows.filter((r) => r.overallAssessmentStatus === 'Partial').length,
        notAdministeredCount: complianceRows.filter((r) => r.overallAssessmentStatus === 'Not Administered').length,
        setupCompleteCount: complianceRows.filter((r) => r.gradeSetupDone).length,
        suspendedCount: complianceRows.filter((r) => r.isSuspended).length,
      },
      schools: complianceRows,
    });
  } catch (err) {
    sendServerError(res, 'PEO compliance audit failed:', err);
  }
});

// 6. Provincial Schools Registry
peoRouter.get('/schools', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const academicYear = String(req.query.academicYear ?? '2026').trim();
    const term = String(req.query.term ?? 'Term 1').trim();
    const districtFilter = String(req.query.district ?? '').trim();
    const levelFilter = String(req.query.schoolLevel ?? '').trim();
    const statusFilter = String(req.query.status ?? '').trim();

    const filteredSchools = scope.schools.filter((s) => {
      if (districtFilter && (s.district || '').trim().toLowerCase() !== districtFilter.toLowerCase()) {
        return false;
      }
      if (levelFilter && s.schoolLevel !== levelFilter) return false;
      if (statusFilter === 'active' && s.isSuspended !== 0) return false;
      if (statusFilter === 'suspended' && s.isSuspended !== 1) return false;
      return true;
    });

    const schoolMetrics = await computeProvinceMetrics(
      filteredSchools,
      academicYear,
      term,
      'Consolidated'
    );

    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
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
        meanScore: m.meanScore,
        absentRate: m.absentRate,
      })),
    });
  } catch (err) {
    sendServerError(res, 'PEO schools registry failed:', err);
  }
});

// 7. Provincial Policy Directives CRUD + District DEBS Follow-ups Rollup
peoRouter.get('/directives', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const schoolMap = new Map(scope.schools.map((s) => [s.id, s]));
    const schoolIds = scope.schools.map((s) => s.id);

    const [directivesRows, districtFollowups] = await Promise.all([
      db
        .select()
        .from(peoDirectives)
        .where(eq(peoDirectives.province, scope.effectiveProvince))
        .orderBy(desc(peoDirectives.createdAt)),
      schoolIds.length > 0
        ? db
            .select()
            .from(debsFollowups)
            .where(inArray(debsFollowups.schoolId, schoolIds))
            .orderBy(desc(debsFollowups.createdAt))
        : Promise.resolve([]),
    ]);

    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      schools: scope.schools.map((s) => ({
        id: s.id,
        schoolName: s.schoolName,
        district: s.district,
      })),
      directives: directivesRows.map((d) => ({
        ...d,
        schoolName: d.targetSchoolId ? schoolMap.get(d.targetSchoolId)?.schoolName ?? null : null,
      })),
      districtFollowups: districtFollowups.map((f) => ({
        ...f,
        schoolName: schoolMap.get(f.schoolId)?.schoolName ?? 'School',
      })),
    });
  } catch (err) {
    sendServerError(res, 'Fetch PEO directives failed:', err);
  }
});

peoRouter.post('/directives', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const targetDistrict = String(req.body?.targetDistrict ?? '').trim() || null;
    const rawSchoolId = req.body?.targetSchoolId ? Number(req.body.targetSchoolId) : null;
    const targetSchool = rawSchoolId ? scope.schools.find((s) => s.id === rawSchoolId) : undefined;
    if (rawSchoolId && !targetSchool) {
      return res.status(400).json({ error: 'Selected school does not belong to your province.' });
    }

    const academicYear = String(req.body?.academicYear ?? '2026').trim();
    const term = String(req.body?.term ?? 'Term 1').trim();
    const category = String(req.body?.category ?? 'policy_implementation').trim();
    const title = String(req.body?.title ?? '').trim();
    const priority = String(req.body?.priority ?? 'high').trim();
    const directiveText = String(req.body?.directiveText ?? '').trim();
    const dueDate = String(req.body?.dueDate ?? '').trim() || null;

    if (!title || !directiveText) {
      return res.status(400).json({ error: 'Directive title and policy instructions are required.' });
    }

    const [created] = await insertReturning(db, peoDirectives, {
      peoOfficerId: scope.officer.id,
      province: scope.effectiveProvince,
      targetDistrict: targetSchool?.district || targetDistrict,
      targetSchoolId: targetSchool?.id ?? null,
      academicYear,
      term,
      category,
      title,
      priority,
      status: 'issued',
      directiveText,
      dueDate,
    });

    res.status(201).json({ directive: created });
  } catch (err) {
    sendServerError(res, 'Create PEO directive failed:', err);
  }
});

peoRouter.patch('/directives/:id', requireAuth, async (req: AuthRequest, res) => {
  if (!requireRole(req, res, 'peo')) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: 'PEO provincial officer scope unavailable.' });

    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid directive ID is required.' });

    const status = String(req.body?.status ?? '').trim();
    const responseText =
      req.body?.responseText !== undefined ? String(req.body.responseText ?? '').trim() || null : undefined;

    if (!['issued', 'acknowledged', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid directive status.' });
    }

    const [existing] = await db
      .select()
      .from(peoDirectives)
      .where(eq(peoDirectives.id, id))
      .limit(1);
    if (!existing || existing.province.trim().toLowerCase() !== scope.effectiveProvince.toLowerCase()) {
      return res.status(404).json({ error: 'Policy directive not found in your province.' });
    }

    const [updated] = await updateReturning(
      db,
      peoDirectives,
      {
        status,
        ...(responseText !== undefined ? { responseText } : {}),
        resolvedAt: status === 'resolved' ? new Date() : null,
      },
      eq(peoDirectives.id, id)
    );

    res.json({ directive: updated });
  } catch (err) {
    sendServerError(res, 'Update PEO directive failed:', err);
  }
});
