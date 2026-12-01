import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_SETTLE } from '../../components/MotionPrimitives.tsx';
import { ResultComparisonAnalyticsSection } from '../../components/ResultComparisonAnalyticsSection.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';
import {
  DebsGenderAbsenteeismTotals,
  DebsGenderComparisonItem,
  DebsGenderYearDisparity,
  DebsSubjectDistributionItem,
} from '../../types/edulincore.ts';
import { DebsGenderDisparitySection } from './DebsGenderDisparitySection.tsx';
import { DebsSubjectAnalyticsSection } from './DebsSubjectAnalyticsSection.tsx';

interface AnalysisResponse {
  effectiveDistrict: string;
  filters: {
    years: string[];
    grades: string[];
    districts: string[];
  };
  selected: {
    academicYear: string;
    term: string;
    assessmentType: string;
    schoolLevel: string;
  };
  districtTotals: {
    schoolsCount: number;
    enrolledM: number;
    enrolledF: number;
    enrolledTotal: number;
    satEntries: number;
    absentM: number;
    absentF: number;
    absentEntries: number;
    absentRate: number;
    overallPassRate: number;
    qualityPassRate: number;
    meanScore: number;
    malePassRate: number;
    femalePassRate: number;
  };
  schoolsSummary: Array<{
    rank: number;
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
    isSuspended: number;
    enrolledM: number;
    enrolledF: number;
    enrolledTotal: number;
    satEntries: number;
    absentM: number;
    absentF: number;
    absentEntries: number;
    absentRate: number;
    malePassRate: number;
    femalePassRate: number;
    qualityPassRate: number;
    overallPassRate: number;
    meanScore: number;
    subjectsAssessed: number;
    overallAssessmentStatus: string;
    poorSubjectsCount: number;
    weakSubjectsPreview: string[];
  }>;
  districtTimeline: Array<{
    label: string;
    academicYear: string;
    term: string;
    satEntries: number;
    absentRate: number;
    overallPassRate: number;
    qualityPassRate: number;
    meanScore: number;
  }>;
  genderAbsenteeismTotals?: DebsGenderAbsenteeismTotals;
  genderYearDisparities?: DebsGenderYearDisparity[];
  subjectGradeDistributions: DebsSubjectDistributionItem[];
  genderChartSubjects: DebsGenderComparisonItem[];
}

export function DebsAnalysisPage() {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState('Consolidated');
  const [schoolLevel, setSchoolLevel] = useState('');
  const [data, setData] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!idToken) return;
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          academicYear: year,
          term,
          assessmentType,
        });
        if (schoolLevel) params.set('schoolLevel', schoolLevel);
        const res = await apiRequest<AnalysisResponse>(
          `/api/debs/analysis?${params.toString()}`,
          { token: idToken, signal }
        );
        setData(res);
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setError(e instanceof Error ? e.message : 'Unable to load district analysis.');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [idToken, year, term, assessmentType, schoolLevel]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const exportCsv = () => {
    if (!data?.schoolsSummary.length) return;
    const headers = [
      'Rank',
      'School Name',
      'Code',
      'Level',
      'District',
      'Enrolled Total',
      'Sat Entries',
      'Absent Rate %',
      'Male Pass %',
      'Female Pass %',
      'Quality Pass %',
      'Overall Pass %',
      'Mean Score %',
      'Assessment Status',
      'Weak Subjects Count',
    ];
    const lines = [headers.join(',')];
    for (const s of data.schoolsSummary) {
      lines.push(
        [
          s.rank,
          `"${s.schoolName}"`,
          `"${s.schoolCode || ''}"`,
          s.schoolLevel,
          `"${s.district || ''}"`,
          s.enrolledTotal,
          s.satEntries,
          s.absentRate,
          s.malePassRate,
          s.femalePassRate,
          s.qualityPassRate,
          s.overallPassRate,
          s.meanScore,
          `"${s.overallAssessmentStatus}"`,
          s.poorSubjectsCount,
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DEBS_District_Analysis_${data.effectiveDistrict}_${year}_${term}.csv`.replace(
      /\s+/g,
      '_'
    );
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">District Result Analysis</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            School and subject results for{' '}
            <strong className="text-slate-700">{data?.effectiveDistrict || 'District'}</strong>{' '}
            (student names are hidden for privacy).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by academic year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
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
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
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
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
          >
            <option value="Consolidated">Consolidated</option>
            {ASSESSMENT_TYPES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by school level"
            value={schoolLevel}
            onChange={(e) => setSchoolLevel(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
          >
            <option value="">All Levels</option>
            <option value="primary">Primary Only</option>
            <option value="secondary">Secondary Only</option>
            <option value="combined">Combined Only</option>
          </select>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => load()}
            className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      <ResultComparisonAnalyticsSection
        endpoint="/api/debs/analytics/comparison"
        title="District Year Comparison (2025–2026) & Same-Grade Term-by-Gender Analysis"
        subtitle="Compare multi-year performance and same-grade term trends by gender across schools in your district."
      />

      {loading && !data ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Computing district academic summaries...
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* District Aggregate KPI Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'District Pass Rate', val: `${data.districtTotals.overallPassRate}%`, cls: 'text-[#1e3a8a]' },
              { label: 'Quality Pass', val: `${data.districtTotals.qualityPassRate}%`, cls: 'text-blue-600' },
              { label: 'Average Score', val: `${data.districtTotals.meanScore}%`, cls: 'text-emerald-700' },
              { label: 'Absent Rate', val: `${data.districtTotals.absentRate}%`, cls: 'text-rose-700' },
              { label: 'Boys / Girls Pass', val: `${data.districtTotals.malePassRate}% / ${data.districtTotals.femalePassRate}%`, cls: 'text-slate-900' },
              { label: 'Enrolled (B/G)', val: `${data.districtTotals.enrolledTotal} (${data.districtTotals.enrolledM}/${data.districtTotals.enrolledF})`, cls: 'text-slate-900' },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-slate-500">{k.label}</div>
                <div className={`text-xl font-extrabold tabular-nums mt-1 ${k.cls}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <DebsGenderDisparitySection
            disparities={data.genderYearDisparities || []}
            absenteeismTotals={data.genderAbsenteeismTotals}
            periodLabel={`${term} ${year}`}
          />

          <DebsSubjectAnalyticsSection
            subjectGradeDistributions={data.subjectGradeDistributions || []}
            genderChartSubjects={data.genderChartSubjects || []}
            periodLabel={`${term} ${year}`}
          />

          {/* School Comparison Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#1e3a8a]" />
                <span>School Pass Rate Comparison ({term} {year})</span>
              </h2>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#1e3a8a]">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#1e3a8a] inline-block" />
                  Overall Pass %
                </span>
                <span className="inline-flex items-center gap-1.5 text-blue-600">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" />
                  Quality Pass %
                </span>
              </div>
            </div>
            <SchoolPassBarChart schools={data.schoolsSummary} />
          </div>

          {/* School Aggregate Summary Table */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-sm">
                School Performance Summary Table ({data.schoolsSummary.length} Schools)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2.5">Rank</th>
                    <th className="text-left px-3 py-2.5">School</th>
                    <th className="text-left px-3 py-2.5">Level</th>
                    <th className="text-right px-3 py-2.5">Enrolled</th>
                    <th className="text-right px-3 py-2.5">Sat</th>
                    <th className="text-right px-3 py-2.5">Absent %</th>
                    <th className="text-right px-3 py-2.5">M / F Pass %</th>
                    <th className="text-right px-3 py-2.5">Quality %</th>
                    <th className="text-right px-3 py-2.5">Overall %</th>
                    <th className="text-right px-3 py-2.5">Mean %</th>
                    <th className="text-left px-3 py-2.5">Weak Areas (&lt;50%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.schoolsSummary.map((s) => (
                    <tr key={s.schoolId} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-bold text-slate-600">#{s.rank}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-900">{s.schoolName}</div>
                        <div className="text-[11px] text-slate-500">
                          {s.schoolCode || 'No Code'} &middot; {s.district}
                          {s.isSuspended === 1 ? ' · SUSPENDED' : ''}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 capitalize">{s.schoolLevel}</td>
                      <td className="px-3 py-2.5 text-right">{s.enrolledTotal}</td>
                      <td className="px-3 py-2.5 text-right">{s.satEntries}</td>
                      <td className="px-3 py-2.5 text-right text-rose-700 font-semibold">
                        {s.absentRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {s.malePassRate}% / {s.femalePassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right text-blue-700 font-semibold">
                        {s.qualityPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                        {s.overallPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                        {s.meanScore}%
                      </td>
                      <td className="px-3 py-2.5">
                        {s.weakSubjectsPreview.length === 0 ? (
                          <span className="text-emerald-700 font-semibold">None</span>
                        ) : (
                          <span className="text-red-700 font-semibold">
                            {s.weakSubjectsPreview.join(', ')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* District Longitudinal Progression */}
          {data.districtTimeline.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900 text-sm">
                Term-by-Term Progress
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                      <th className="text-left px-4 py-2">Period</th>
                      <th className="text-right px-3 py-2">Sat Entries</th>
                      <th className="text-right px-3 py-2">Absenteeism %</th>
                      <th className="text-right px-3 py-2">Quality Pass %</th>
                      <th className="text-right px-3 py-2">Overall Pass %</th>
                      <th className="text-right px-4 py-2">District Mean %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.districtTimeline.map((pt) => (
                      <tr key={pt.label}>
                        <td className="px-4 py-2.5 font-bold text-slate-900">{pt.label}</td>
                        <td className="px-3 py-2.5 text-right">{pt.satEntries}</td>
                        <td className="px-3 py-2.5 text-right text-rose-700">{pt.absentRate}%</td>
                        <td className="px-3 py-2.5 text-right text-blue-700 font-semibold">
                          {pt.qualityPassRate}%
                        </td>
                        <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                          {pt.overallPassRate}%
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-emerald-700">
                          {pt.meanScore}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function SchoolPassBarChart({
  schools,
}: {
  schools: Array<{ schoolName: string; overallPassRate: number; qualityPassRate: number }>;
}) {
  if (!schools.length) {
    return (
      <div className="py-8 text-center text-xs text-slate-400">
        No school data available for the selected filters.
      </div>
    );
  }
  const height = 190;
  const padT = 20;
  const padB = 42;
  const chartH = height - padT - padB;
  const groupW = Math.max(88, Math.min(130, Math.floor(680 / schools.length)));
  const width = Math.max(420, schools.length * groupW + 50);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[380px] h-[195px]"
        role="img"
        aria-label="District school pass rate comparison chart"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padT + chartH - (tick / 100) * chartH;
          return (
            <g key={tick}>
              <line x1={34} y1={y} x2={width - 12} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={28} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                {tick}%
              </text>
            </g>
          );
        })}

        {schools.map((s, idx) => {
          const cx = 42 + idx * groupW + groupW / 2;
          const barW = 20;
          const ovrH = (Math.max(0, Math.min(100, s.overallPassRate)) / 100) * chartH;
          const qualH = (Math.max(0, Math.min(100, s.qualityPassRate)) / 100) * chartH;
          const ovrY = padT + chartH - ovrH;
          const qualY = padT + chartH - qualH;
          const shortLabel =
            s.schoolName.length > 14 ? `${s.schoolName.slice(0, 12)}..` : s.schoolName;

          return (
            <g key={s.schoolName}>
              <motion.rect
                x={cx - barW - 2}
                y={ovrY}
                width={barW}
                height={ovrH}
                rx={3}
                fill="#1e3a8a"
                initial={{ scaleY: 0, opacity: 0.4 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.32, delay: idx * 0.04, ease: EASE_SETTLE }}
                style={{ transformOrigin: `${cx - barW / 2 - 2}px ${padT + chartH}px` }}
              />
              <text
                x={cx - barW / 2 - 2}
                y={Math.max(12, ovrY - 4)}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#1e3a8a"
              >
                {s.overallPassRate}%
              </text>
              <motion.rect
                x={cx + 2}
                y={qualY}
                width={barW}
                height={qualH}
                rx={3}
                fill="#3b82f6"
                initial={{ scaleY: 0, opacity: 0.4 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.32, delay: idx * 0.04 + 0.05, ease: EASE_SETTLE }}
                style={{ transformOrigin: `${cx + barW / 2 + 2}px ${padT + chartH}px` }}
              />
              <text
                x={cx + barW / 2 + 2}
                y={Math.max(12, qualY - 4)}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#2563eb"
              >
                {s.qualityPassRate}%
              </text>
              <text x={cx} y={height - 12} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#334155">
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
