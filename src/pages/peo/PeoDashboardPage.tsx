import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  ClipboardCheck,
  Download,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  MapPin,
  Printer,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';
import {
  DebsGenderDisparityBreakdown,
  PeoDirectiveItem,
  PeoDistrictComparisonItem,
  PeriodDeltaSummary,
  PortalSession,
  YearComparisonPoint,
} from '../../types/edulincore.ts';
import { PeoAnalysisPage } from './PeoAnalysisPage.tsx';
import { DirectivePrefill, PeoDirectivesPage } from './PeoDirectivesPage.tsx';
import { PeoDistrictsComparisonPage } from './PeoDistrictsComparisonPage.tsx';
import { PeoPolicyCompliancePage } from './PeoPolicyCompliancePage.tsx';
import { PeoSchoolsRegistryPage } from './PeoSchoolsRegistryPage.tsx';
import { PeoSubjectsDiagnosticsPage } from './PeoSubjectsDiagnosticsPage.tsx';

interface PeoDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface PeoDashboardData {
  officer: {
    id: number;
    fullName: string;
    email: string;
    province: string;
    officeTitle: string;
    isDemo: boolean;
  };
  effectiveProvince: string;
  districts: string[];
  filterOptions: {
    years: string[];
    grades: string[];
  };
  period: {
    academicYear: string;
    term: string;
    assessmentType: string;
    district: string;
  };
  overview: {
    totalDistricts: number;
    debsOfficersActive: number;
    totalSchools: number;
    activeSchools: number;
    suspendedSchools: number;
    primarySchools: number;
    secondarySchools: number;
    combinedSchools: number;
    totalTeachers: number;
    enrolledM: number;
    enrolledF: number;
    totalStudents: number;
    satEntries: number;
    absentEntries: number;
    absentRate: number;
    overallPassRate: number;
    qualityPassRate: number;
    meanScore: number;
    assessmentCompletionRate: number;
    openDirectivesCount: number;
    openDebsFollowupsCount: number;
  };
  levelSplit: {
    primary: {
      enrolledM: number;
      enrolledF: number;
      enrolledTotal: number;
      satEntries: number;
      absentEntries: number;
      overallPassRate: number;
      meanScore: number;
    };
    secondary: {
      enrolledM: number;
      enrolledF: number;
      enrolledTotal: number;
      satEntries: number;
      absentEntries: number;
      overallPassRate: number;
      meanScore: number;
    };
  };
  genderDisparity: DebsGenderDisparityBreakdown;
  genderDisparityByYear: Array<{
    academicYear: string;
    term: string;
    breakdown: DebsGenderDisparityBreakdown;
  }>;
  districtComparison: PeoDistrictComparisonItem[];
  comparisonHighlights: {
    yearNarrative: string;
    yearGuidance: string[];
    periodDelta: PeriodDeltaSummary | null;
    yearComparison: YearComparisonPoint[];
  };
  schoolComparison: Array<{
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
    isSuspended: number;
    enrolledTotal: number;
    satEntries: number;
    absentRate: number;
    overallPassRate: number;
    qualityPassRate: number;
    meanScore: number;
    overallAssessmentStatus: string;
    poorSubjectsCount: number;
  }>;
  directives: PeoDirectiveItem[];
}

export function PeoDashboardPage({ session, onLogout }: PeoDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState('Consolidated');
  const [districtFilter, setDistrictFilter] = useState('');
  const [directivePrefill, setDirectivePrefill] = useState<DirectivePrefill | null>(null);

  const [data, setData] = useState<PeoDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const params = new URLSearchParams({
        academicYear: year,
        term,
        assessmentType,
      });
      if (districtFilter) params.set('district', districtFilter);
      const res = await apiRequest<PeoDashboardData>(
        `/api/peo/dashboard?${params.toString()}`,
        { token: idToken }
      );
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load PEO provincial dashboard.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, assessmentType, districtFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openDirectiveComposer = (prefill: DirectivePrefill) => {
    setDirectivePrefill({ ...prefill });
    setActiveTab('directives');
  };

  const exportOverviewCsv = () => {
    if (!data?.districtComparison.length) return;
    const headers = [
      'Rank',
      'District',
      'Schools',
      'Enrolled Total',
      'Boys Pass %',
      'Girls Pass %',
      'Overall Pass %',
      'Quality Pass %',
      'Mean %',
      'Absent %',
      'Priority',
    ];
    const rows = data.districtComparison.map((d) =>
      [
        d.rank,
        `"${d.district.replace(/"/g, '""')}"`,
        d.schoolsCount,
        d.enrolledTotal,
        d.boysPassRate,
        d.girlsPassRate,
        d.overallPassRate,
        d.qualityPassRate,
        d.meanScore,
        d.absentRate,
        `"${d.priorityLevel}"`,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(data.effectiveProvince || 'province').toLowerCase()}-peo-summary-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const provinceName = data?.effectiveProvince || session.province || 'Provincial';

  return (
    <PortalShell
      session={session}
      portalLabel="Provincial Education Office"
      navItems={[
        { id: 'overview', label: 'Province Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'districts', label: 'District Comparison', icon: <MapPin className="w-4 h-4" /> },
        { id: 'analysis', label: 'Result Analysis', icon: <BarChart3 className="w-4 h-4" /> },
        { id: 'subjects', label: 'Subject Benchmarks', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'compliance', label: 'Policy & Exams Audit', icon: <ClipboardCheck className="w-4 h-4" /> },
        { id: 'schools', label: 'Provincial Schools', icon: <Building2 className="w-4 h-4" /> },
        {
          id: 'directives',
          label: `Policy Directives (${data?.overview.openDirectivesCount ?? 0})`,
          icon: <ShieldAlert className="w-4 h-4" />,
        },
      ]}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
    >
      <AlertBanner
        visible={Boolean(err)}
        className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-xs text-red-700"
      >
        <span>{err}</span>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-semibold cursor-pointer"
        >
          Retry
        </button>
      </AlertBanner>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700 uppercase tracking-wide">
                <Landmark className="w-4 h-4" />
                <span>Provincial Education Office &middot; Executive Policy Command</span>
              </div>
              <h1 className="text-2xl font-extrabold text-[#1e3a8a] mt-1">
                {provinceName} Province Education Overview
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                {data?.officer.officeTitle || session.profile.officeTitle || 'Provincial Education Officer'}{' '}
                &middot;{' '}
                <span className="uppercase">
                  {data?.officer.fullName || session.profile.fullName}
                </span>{' '}
                &middot; Consolidated district and school performance (student PII hidden)
              </p>
            </div>

            <div className="no-print flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor="peo-ov-dist" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  District Scope
                </label>
                <select
                  id="peo-ov-dist"
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                >
                  <option value="">All Districts ({data?.districts.length ?? 0})</option>
                  {(data?.districts || []).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="peo-ov-year" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Year
                </label>
                <select
                  id="peo-ov-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                >
                  {(data?.filterOptions.years.length ? data.filterOptions.years : ['2026', '2025']).map(
                    (y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="peo-ov-term" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Term
                </label>
                <select
                  id="peo-ov-term"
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
              </div>
              <div>
                <label htmlFor="peo-ov-assess" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Assessment
                </label>
                <select
                  id="peo-ov-assess"
                  value={assessmentType}
                  onChange={(e) => setAssessmentType(e.target.value)}
                  className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                >
                  <option value="Consolidated">Consolidated</option>
                  {ASSESSMENT_TYPES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={exportOverviewCsv}
                disabled={!data?.districtComparison.length}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                aria-label="Refresh overview"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {loading && !data ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {/* Executive KPI Grid */}
              <StaggerGroup className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <StaggerItem>
                  <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 uppercase">
                        Districts &amp; Schools
                      </span>
                      <MapPin className="w-5 h-5 text-[#1e3a8a]" />
                    </div>
                    <div className="text-3xl font-extrabold text-slate-900 mt-2">
                      {data?.overview.totalDistricts ?? 0} Districts
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {data?.overview.activeSchools ?? 0} active &middot;{' '}
                      {data?.overview.suspendedSchools ?? 0} suspended ({data?.overview.debsOfficersActive ?? 0}{' '}
                      DEBS)
                    </div>
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 uppercase">
                        Provincial Pass Rate
                      </span>
                      <Award className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="text-3xl font-extrabold text-[#1e3a8a] mt-2">
                      {data?.overview.overallPassRate ?? 0}%
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Quality: {data?.overview.qualityPassRate ?? 0}% &middot; Mean:{' '}
                      {data?.overview.meanScore ?? 0}%
                    </div>
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 uppercase">
                        Enrolled Learners
                      </span>
                      <GraduationCap className="w-5 h-5 text-emerald-700" />
                    </div>
                    <div className="text-3xl font-extrabold text-slate-900 mt-2">
                      {data?.overview.totalStudents ?? 0}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Boys: {data?.overview.enrolledM ?? 0} &middot; Girls:{' '}
                      {data?.overview.enrolledF ?? 0} &middot; Abs: {data?.overview.absentRate ?? 0}%
                    </div>
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div className="edulin-interactive h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 uppercase">
                        Policy &amp; Follow-Ups
                      </span>
                      <ShieldAlert className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="text-3xl font-extrabold text-amber-700 mt-2">
                      {data?.overview.openDirectivesCount ?? 0} Open
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {data?.overview.openDebsFollowupsCount ?? 0} district DEBS follow-ups &middot;{' '}
                      {data?.overview.assessmentCompletionRate ?? 0}% exam completion
                    </div>
                  </div>
                </StaggerItem>
              </StaggerGroup>

              {/* Period 2025-2026 Narrative Highlight */}
              {data?.comparisonHighlights && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#1e3a8a]">
                      <TrendingUp className="w-4 h-4" />
                      <span>2025&ndash;2026 Provincial Trajectory &amp; Policy Brief</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('analysis')}
                      className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      Open Full Charts &amp; Grade Comparison &rarr;
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    {data.comparisonHighlights.yearNarrative}
                  </p>
                  {data.comparisonHighlights.yearGuidance.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-700">
                      {data.comparisonHighlights.yearGuidance.slice(0, 2).map((g) => (
                        <div key={g} className="p-3 rounded-lg border border-slate-200 bg-white">
                          {g}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Primary vs Secondary Split + Multi-Year Gender Disparity */}
              {data && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Primary vs Secondary Sector Split ({term} {year})
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="text-xs font-bold text-[#1e3a8a] uppercase">
                          Primary Grades (1&ndash;7)
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 mt-1">
                          {data.levelSplit.primary.overallPassRate}% Pass
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Mean: {data.levelSplit.primary.meanScore}% &middot; Learners:{' '}
                          {data.levelSplit.primary.enrolledTotal}
                        </div>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="text-xs font-bold text-teal-800 uppercase">
                          Secondary Forms (8&ndash;12)
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 mt-1">
                          {data.levelSplit.secondary.overallPassRate}% Pass
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Mean: {data.levelSplit.secondary.meanScore}% &middot; Learners:{' '}
                          {data.levelSplit.secondary.enrolledTotal}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-3 text-xs tabular-nums">
                      <div>
                        <span className="text-slate-500">Boys Pass / Mean: </span>
                        <strong className="text-blue-800">
                          {data.genderDisparity.boysPassRate}% / {data.genderDisparity.boysMeanScore}%
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Girls Pass / Mean: </span>
                        <strong className="text-emerald-700">
                          {data.genderDisparity.girlsPassRate}% / {data.genderDisparity.girlsMeanScore}%
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Multi-Year Gender Disparity */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Multi-Year Provincial Gender Parity Summary
                    </h2>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs text-left tabular-nums">
                        <thead className="bg-slate-50 text-slate-600 uppercase text-[11px]">
                          <tr>
                            <th className="px-3 py-2">Year</th>
                            <th className="px-3 py-2 text-right">Boys Pass %</th>
                            <th className="px-3 py-2 text-right">Girls Pass %</th>
                            <th className="px-3 py-2 text-right">Gender Gap</th>
                            <th className="px-3 py-2 text-right">Boys/Girls Abs %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.genderDisparityByYear.map((yr) => (
                            <tr key={yr.academicYear}>
                              <td className="px-3 py-2 font-bold text-slate-900">
                                {yr.academicYear} ({yr.term})
                              </td>
                              <td className="px-3 py-2 text-right font-semibold text-blue-800">
                                {yr.breakdown.boysPassRate}%
                              </td>
                              <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                                {yr.breakdown.girlsPassRate}%
                              </td>
                              <td className="px-3 py-2 text-right font-semibold">
                                {yr.breakdown.passGap > 0
                                  ? `Girls +${yr.breakdown.passGap} pp`
                                  : yr.breakdown.passGap < 0
                                  ? `Boys +${Math.abs(yr.breakdown.passGap)} pp`
                                  : '0 pp'}
                              </td>
                              <td className="px-3 py-2 text-right text-slate-600">
                                {yr.breakdown.boysAbsentRate}% / {yr.breakdown.girlsAbsentRate}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* District League Preview */}
              <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900 text-sm">
                    District Performance Standing ({data?.districtComparison.length ?? 0} Districts)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('districts')}
                    className="text-xs font-bold text-[#1e3a8a] hover:underline cursor-pointer"
                  >
                    Open District Matrix &amp; Drill-Down &rarr;
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                      <tr>
                        <th className="px-3 py-2.5">Rank</th>
                        <th className="px-3 py-2.5">District</th>
                        <th className="px-3 py-2.5 text-right">Schools</th>
                        <th className="px-3 py-2.5 text-right">Enrolled</th>
                        <th className="px-3 py-2.5 text-right">Boys Pass %</th>
                        <th className="px-3 py-2.5 text-right">Girls Pass %</th>
                        <th className="px-3 py-2.5 text-right">Overall Pass %</th>
                        <th className="px-3 py-2.5 text-right">Mean %</th>
                        <th className="px-3 py-2.5 text-right">Absent %</th>
                        <th className="px-3 py-2.5">Priority</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.districtComparison || []).map((d) => (
                        <tr key={d.district} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5 font-bold text-slate-600">#{d.rank}</td>
                          <td className="px-3 py-2.5 font-extrabold text-[#1e3a8a]">{d.district}</td>
                          <td className="px-3 py-2.5 text-right">{d.schoolsCount}</td>
                          <td className="px-3 py-2.5 text-right">{d.enrolledTotal}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-blue-800">
                            {d.boysPassRate}%
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                            {d.girlsPassRate}%
                          </td>
                          <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                            {d.overallPassRate}%
                          </td>
                          <td className="px-3 py-2.5 text-right">{d.meanScore}%</td>
                          <td className="px-3 py-2.5 text-right text-rose-700 font-semibold">
                            {d.absentRate}%
                          </td>
                          <td
                            className={`px-3 py-2.5 font-bold ${
                              d.priorityLevel === 'Strong'
                                ? 'text-emerald-700'
                                : d.priorityLevel === 'Priority Intervention'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {d.priorityLevel}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'districts' && (
        <PeoDistrictsComparisonPage
          onIssueDirective={(dist) =>
            openDirectiveComposer({
              district: dist,
              title: `District Performance Support Plan — ${dist}`,
            })
          }
        />
      )}

      {activeTab === 'analysis' && (
        <PeoAnalysisPage province={provinceName} districts={data?.districts || []} />
      )}

      {activeTab === 'subjects' && (
        <PeoSubjectsDiagnosticsPage onIssueDirective={openDirectiveComposer} />
      )}

      {activeTab === 'compliance' && (
        <PeoPolicyCompliancePage onIssueDirective={openDirectiveComposer} />
      )}

      {activeTab === 'schools' && <PeoSchoolsRegistryPage />}

      {activeTab === 'directives' && (
        <PeoDirectivesPage prefill={directivePrefill} onUpdated={load} />
      )}
    </PortalShell>
  );
}
