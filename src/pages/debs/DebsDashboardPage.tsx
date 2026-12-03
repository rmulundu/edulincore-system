import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  ClipboardCheck,
  GraduationCap,
  Layers,
  LayoutDashboard,
  MessageSquareWarning,
  Printer,
} from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';
import {
  DebsGenderAbsenteeismTotals,
  DebsGenderComparisonItem,
  DebsGenderYearDisparity,
  DebsSubjectDistributionItem,
  PortalSession,
} from '../../types/edulincore.ts';
import { DebsAbsenteeismAssessmentsPage } from './DebsAbsenteeismAssessmentsPage.tsx';
import { DebsAnalysisPage } from './DebsAnalysisPage.tsx';
import { DebsFollowupsPage } from './DebsFollowupsPage.tsx';
import { DebsGenderDisparitySection } from './DebsGenderDisparitySection.tsx';
import { DebsGradeComparisonPage } from './DebsGradeComparisonPage.tsx';
import { DebsSchoolsRegistryPage } from './DebsSchoolsRegistryPage.tsx';
import { DebsSubjectAnalyticsSection } from './DebsSubjectAnalyticsSection.tsx';
import { DebsSubjectDiagnosticsPage } from './DebsSubjectDiagnosticsPage.tsx';

interface DebsDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface DebsDashboardData {
  officer: {
    fullName: string;
    officeTitle: string;
    assignedDistrict: string;
    effectiveDistrict: string;
  };
  filters: {
    years: string[];
    grades: string[];
    districts: string[];
  };
  selected: {
    academicYear: string;
    term: string;
    assessmentType: string;
  };
  summary: {
    totalLinked: number;
    activeLinked: number;
    suspendedLinked: number;
    primarySchools: number;
    secondarySchools: number;
    combinedSchools: number;
    totalEnrolled: number;
    totalEnrolledM: number;
    totalEnrolledF: number;
    totalTeachers: number;
    totalSat: number;
    totalAbs: number;
    districtAbsentRate: number;
    districtOverallPassRate: number;
    districtQualityPassRate: number;
    districtMeanScore: number;
    administeredSchools: number;
    partialSchools: number;
    notAdministeredSchools: number;
    poorSubjectsTotal: number;
    openFollowupsCount: number;
  };
  genderAbsenteeismTotals?: DebsGenderAbsenteeismTotals;
  genderYearDisparities?: DebsGenderYearDisparity[];
  schoolRanking: Array<{
    rank: number;
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
    isSuspended: number;
    enrolledTotal: number;
    satEntries: number;
    absentEntries: number;
    absentRate: number;
    qualityPassRate: number;
    overallPassRate: number;
    meanScore: number;
    overallAssessmentStatus: string;
    poorSubjectsCount: number;
  }>;
  subjectGradeDistributions: DebsSubjectDistributionItem[];
  genderChartSubjects: DebsGenderComparisonItem[];
}

export function DebsDashboardPage({ session, onLogout }: DebsDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState('Consolidated');
  const [data, setData] = useState<DebsDashboardData | null>(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setErr('');
    try {
      const params = new URLSearchParams({
        academicYear: year,
        term,
        assessmentType,
      });
      const res = await apiRequest<DebsDashboardData>(
        `/api/debs/dashboard?${params.toString()}`,
        { token: idToken }
      );
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load DEBS dashboard.');
    }
  }, [idToken, year, term, assessmentType]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PortalShell
      session={session}
      portalLabel="DEBS Portal"
      navItems={[
        { id: 'overview', label: 'District Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'analysis', label: 'Result Analysis', icon: <BarChart3 className="w-4 h-4" /> },
        { id: 'grades', label: 'Grade Comparison', icon: <Layers className="w-4 h-4" /> },
        { id: 'subjects', label: 'Weak Subjects', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'absenteeism', label: 'Attendance & Exams', icon: <ClipboardCheck className="w-4 h-4" /> },
        { id: 'schools', label: 'District Schools', icon: <Building2 className="w-4 h-4" /> },
        {
          id: 'followups',
          label: `Follow-Ups (${data?.summary.openFollowupsCount ?? 0})`,
          icon: <MessageSquareWarning className="w-4 h-4" />,
        },
      ]}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
    >

      <AlertBanner
        visible={Boolean(err)}
        className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3"
      >
        <span>{err}</span>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          Retry
        </button>
      </AlertBanner>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
                {data?.officer.effectiveDistrict || session.district || 'District'} Education Office
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {data?.officer.officeTitle || session.profile.officeTitle || 'DEBS Officer'} &bull;{' '}
                <span className="uppercase">
                  {data?.officer.fullName || session.profile.fullName}
                </span>{' '}
                &bull; School &amp; subject summaries only (student names are hidden)
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by academic year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
              >
                {(data?.filters.years.length ? data.filters.years : ['2026', '2025']).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by term"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by assessment type"
                value={assessmentType}
                onChange={(e) => setAssessmentType(e.target.value)}
                className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
              >
                <option value="Consolidated">All Term Tests</option>
                {ASSESSMENT_TYPES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Summary</span>
              </button>
            </div>
          </div>

          {/* Primary KPI Grid */}
          <StaggerGroup className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StaggerItem>
              <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase">
                    Schools Linked
                  </span>
                  <Building2 className="w-5 h-5 text-[#1e3a8a]" />
                </div>
                <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
                  {data?.summary.totalLinked ?? 0}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {data?.summary.activeLinked ?? 0} active &middot;{' '}
                  {data?.summary.suspendedLinked ?? 0} suspended
                </div>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase">
                    District Overall Pass
                  </span>
                  <Award className="w-5 h-5 text-blue-600" />
                </div>
                <div className="text-3xl font-extrabold text-[#1e3a8a] tabular-nums mt-2">
                  {data?.summary.districtOverallPassRate ?? 0}%
                </div>
                <div className="text-xs text-slate-500 mt-1 tabular-nums">
                  Quality: {data?.summary.districtQualityPassRate ?? 0}% &middot; Mean:{' '}
                  {data?.summary.districtMeanScore ?? 0}%
                </div>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase">
                    District Learners
                  </span>
                  <GraduationCap className="w-5 h-5 text-emerald-700" />
                </div>
                <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
                  {data?.summary.totalEnrolled ?? 0}
                </div>
                <div className="text-xs text-slate-500 mt-1 tabular-nums">
                  M: {data?.summary.totalEnrolledM ?? 0} &middot; F: {data?.summary.totalEnrolledF ?? 0}{' '}
                  &middot; Absent: {data?.summary.districtAbsentRate ?? 0}%
                </div>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase">
                    Alerts &amp; Follow-Ups
                  </span>
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                </div>
                <div className="text-3xl font-extrabold text-red-700 tabular-nums mt-2">
                  {data?.summary.poorSubjectsTotal ?? 0}
                </div>
              <div className="text-xs text-slate-500 mt-1">
                Subjects below 50% &middot; {data?.summary.openFollowupsCount ?? 0} open
                follow-ups
              </div>
              </div>
            </StaggerItem>
          </StaggerGroup>

          {/* Multi-Year District Gender Performance Disparities & Gender Absenteeism */}
          {data && (
            <DebsGenderDisparitySection
              disparities={data.genderYearDisparities || []}
              absenteeismTotals={data.genderAbsenteeismTotals}
              periodLabel={`${term} ${year}`}
            />
          )}

          {/* Girls vs Boys Chart + Detailed Subject Grade Breakdown */}
          {data && (
            <DebsSubjectAnalyticsSection
              subjectGradeDistributions={data.subjectGradeDistributions || []}
              genderChartSubjects={data.genderChartSubjects || []}
              periodLabel={`${term} ${year}`}
            />
          )}

          {/* Exam Submission Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="font-bold text-slate-900 text-sm">
                Exam &amp; Test Submission Status Across Schools
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('absenteeism')}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Check Missing Tests &rarr;
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="font-bold text-emerald-800 uppercase text-[11px]">
                  Fully Administered
                </div>
                <div className="text-2xl font-extrabold text-emerald-900 tabular-nums mt-1">
                  {data?.summary.administeredSchools ?? 0} Schools
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200">
                <div className="font-bold text-amber-800 uppercase text-[11px]">
                  Partial Submission
                </div>
                <div className="text-2xl font-extrabold text-amber-900 tabular-nums mt-1">
                  {data?.summary.partialSchools ?? 0} Schools
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200">
                <div className="font-bold text-red-800 uppercase text-[11px]">
                  Not Administered
                </div>
                <div className="text-2xl font-extrabold text-red-900 tabular-nums mt-1">
                  {data?.summary.notAdministeredSchools ?? 0} Schools
                </div>
              </div>
            </div>
          </div>

          {/* School Ranking Preview */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 text-sm">
                District School Standing ({data?.schoolRanking.length ?? 0} Schools)
              </h2>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('grades')}
                  className="font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Compare by Grade Level &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('subjects')}
                  className="font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Weak Subjects &rarr;
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2.5">Rank</th>
                    <th className="text-left px-3 py-2.5">School</th>
                    <th className="text-left px-3 py-2.5">Level</th>
                    <th className="text-right px-3 py-2.5">Enrolled</th>
                    <th className="text-right px-3 py-2.5">Absent %</th>
                    <th className="text-right px-3 py-2.5">Quality %</th>
                    <th className="text-right px-3 py-2.5">Overall Pass %</th>
                    <th className="text-right px-3 py-2.5">Mean %</th>
                    <th className="text-left px-3 py-2.5">Assessments</th>
                    <th className="text-right px-3 py-2.5">Weak Subjects</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.schoolRanking || []).map((s) => (
                    <tr key={s.schoolId} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-bold text-slate-600">#{s.rank}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-900">
                        {s.schoolName}
                        {s.isSuspended === 1 && (
                          <span className="ml-2 text-[11px] font-bold uppercase text-red-700">
                            (Suspended)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 capitalize">{s.schoolLevel}</td>
                      <td className="px-3 py-2.5 text-right">{s.enrolledTotal}</td>
                      <td className="px-3 py-2.5 text-right text-rose-700 font-semibold">
                        {s.absentRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right text-blue-700 font-semibold">
                        {s.qualityPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                        {s.overallPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right">{s.meanScore}%</td>
                      <td className="px-3 py-2.5">{s.overallAssessmentStatus}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-red-700">
                        {s.poorSubjectsCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analysis' && <DebsAnalysisPage />}

      {activeTab === 'grades' && <DebsGradeComparisonPage />}

      {activeTab === 'subjects' && (
        <DebsSubjectDiagnosticsPage onFollowupCreated={load} />
      )}

      {activeTab === 'absenteeism' && (
        <DebsAbsenteeismAssessmentsPage onFollowupCreated={load} />
      )}

      {activeTab === 'schools' && <DebsSchoolsRegistryPage />}

      {activeTab === 'followups' && (
        <DebsFollowupsPage onUpdated={load} />
      )}
    </PortalShell>
  );
}
