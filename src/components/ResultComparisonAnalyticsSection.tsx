import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Minus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { ASSESSMENT_TYPES } from '../lib/grading.ts';
import { ResultComparisonResponse } from '../types/edulincore.ts';

interface ResultComparisonAnalyticsSectionProps {
  endpoint: string;
  title?: string;
  subtitle?: string;
  extraQueryParams?: Record<string, string | number | undefined | null>;
}

function DeltaReadout({ value, invertGood = false }: { value: number; invertGood?: boolean }) {
  const isPositive = value > 0;
  const isNegative = value < 0;
  const good = invertGood ? isNegative : isPositive;
  const bad = invertGood ? isPositive : isNegative;

  const tone = good
    ? 'text-emerald-700'
    : bad
    ? 'text-red-700'
    : 'text-slate-600';

  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${tone}`}>
      {isPositive ? (
        <ArrowUpRight className="w-3.5 h-3.5" />
      ) : isNegative ? (
        <ArrowDownRight className="w-3.5 h-3.5" />
      ) : (
        <Minus className="w-3.5 h-3.5" />
      )}
      <span>
        {value > 0 ? `+${value}` : value} pp
      </span>
    </span>
  );
}

function YearComparisonChart({ data }: { data: ResultComparisonResponse['yearComparison'] }) {
  if (data.length === 0) return null;

  const w = 640;
  const h = 230;
  const padL = 42;
  const padR = 16;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const groupW = plotW / Math.max(1, data.length);
  const barW = Math.min(24, Math.max(12, (groupW * 0.68) / 4));

  const yPos = (pct: number) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
        <span>Year-over-Year Pass &amp; Gender Comparison (%)</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#1e3a8a]" />
            <span>Overall Pass</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-teal-600" />
            <span>Quality Pass</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-500" />
            <span>Boys Pass</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
            <span>Girls Pass</span>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Year-over-Year Pass Rate and Gender Comparison Chart"
        className="w-full h-auto max-h-[250px] overflow-visible"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = yPos(tick);
          return (
            <g key={tick}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#e2e8f0" strokeWidth={1} />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-medium"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {data.map((yr, idx) => {
          const centerX = padL + idx * groupW + groupW / 2;
          const totalGroupBarW = barW * 4 + 12;
          const startX = centerX - totalGroupBarW / 2;

          const bars = [
            { label: 'Overall Pass', val: yr.overallPassRate, color: '#1e3a8a' },
            { label: 'Quality Pass', val: yr.qualityPassRate, color: '#0d9488' },
            { label: 'Boys Pass', val: yr.boysPassRate, color: '#3b82f6' },
            { label: 'Girls Pass', val: yr.girlsPassRate, color: '#10b981' },
          ];

          return (
            <g key={yr.academicYear}>
              {bars.map((b, bIdx) => {
                const x = startX + bIdx * (barW + 4);
                const y = yPos(b.val);
                const barH = Math.max(2, padT + plotH - y);
                return (
                  <g key={b.label}>
                    <rect x={x} y={y} width={barW} height={barH} rx={3} fill={b.color}>
                      <title>{`${yr.academicYear} ${b.label}: ${b.val}%`}</title>
                    </rect>
                    <text
                      x={x + barW / 2}
                      y={y - 4}
                      textAnchor="middle"
                      className="fill-slate-700 text-[9px] font-bold"
                    >
                      {b.val}
                    </text>
                  </g>
                );
              })}
              <text
                x={centerX}
                y={h - 10}
                textAnchor="middle"
                className="fill-slate-800 text-[11px] font-bold"
              >
                {yr.academicYear} ({yr.satEntries} sat)
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function TermGenderChart({ data }: { data: ResultComparisonResponse['gradeTermGender'] }) {
  if (data.length === 0) return null;

  const w = 640;
  const h = 230;
  const padL = 42;
  const padR = 16;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const groupW = plotW / Math.max(1, data.length);
  const barW = Math.min(26, Math.max(14, (groupW * 0.68) / 4));

  const yPos = (pct: number) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
        <span>Same-Grade Term Comparison by Gender (%)</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#1e3a8a]" />
            <span>Boys Pass %</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
            <span>Girls Pass %</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-300" />
            <span>Boys Mean %</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-300" />
            <span>Girls Mean %</span>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Same-Grade Term by Gender Performance Chart"
        className="w-full h-auto max-h-[250px] overflow-visible"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = yPos(tick);
          return (
            <g key={tick}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#e2e8f0" strokeWidth={1} />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-medium"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {data.map((t, idx) => {
          const centerX = padL + idx * groupW + groupW / 2;
          const totalGroupBarW = barW * 4 + 12;
          const startX = centerX - totalGroupBarW / 2;

          const bars = [
            { label: 'Boys Pass', val: t.boysPassRate, color: '#1e3a8a' },
            { label: 'Girls Pass', val: t.girlsPassRate, color: '#059669' },
            { label: 'Boys Mean', val: t.boysMeanScore, color: '#93c5fd' },
            { label: 'Girls Mean', val: t.girlsMeanScore, color: '#6ee7b7' },
          ];

          return (
            <g key={t.term}>
              {bars.map((b, bIdx) => {
                const x = startX + bIdx * (barW + 4);
                const val = t.satEntries > 0 ? b.val : 0;
                const y = yPos(val);
                const barH = t.satEntries > 0 ? Math.max(2, padT + plotH - y) : 2;
                return (
                  <g key={b.label}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={3}
                      fill={t.satEntries > 0 ? b.color : '#e2e8f0'}
                    >
                      <title>{`${t.term} ${b.label}: ${t.satEntries > 0 ? `${val}%` : 'No marks'}`}</title>
                    </rect>
                    {t.satEntries > 0 && (
                      <text
                        x={x + barW / 2}
                        y={y - 4}
                        textAnchor="middle"
                        className="fill-slate-700 text-[9px] font-bold"
                      >
                        {val}
                      </text>
                    )}
                  </g>
                );
              })}
              <text
                x={centerX}
                y={h - 10}
                textAnchor="middle"
                className="fill-slate-800 text-[11px] font-bold"
              >
                {t.term} {t.satEntries > 0 ? `(${t.satEntries})` : '(No data)'}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ResultComparisonAnalyticsSection({
  endpoint,
  title = 'Year-over-Year & Same-Grade Term Performance Analysis',
  subtitle = 'Compare multi-year outcomes (2025–2026) and track boys vs girls term progression within the same grade to guide academic decisions.',
  extraQueryParams,
}: ResultComparisonAnalyticsSectionProps) {
  const { idToken } = useAuth();
  const [data, setData] = useState<ResultComparisonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [schoolId, setSchoolId] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [assessmentType, setAssessmentType] = useState('Consolidated');

  const extraKey = JSON.stringify(extraQueryParams || {});

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      qs.set('assessmentType', assessmentType);
      if (schoolId) qs.set('schoolId', schoolId);
      if (academicYear) qs.set('academicYear', academicYear);
      if (gradeLevel) qs.set('gradeLevel', gradeLevel);

      if (extraQueryParams) {
        for (const [k, v] of Object.entries(extraQueryParams)) {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            qs.set(k, String(v));
          }
        }
      }

      const res = await apiRequest<ResultComparisonResponse>(`${endpoint}?${qs.toString()}`, {
        token: idToken,
      });
      setData(res);
      if (!academicYear && res.selectedTermYear) setAcademicYear(res.selectedTermYear);
      if (!gradeLevel && res.selectedGrade) setGradeLevel(res.selectedGrade);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load result comparison analytics.');
    } finally {
      setLoading(false);
    }
  }, [idToken, endpoint, assessmentType, schoolId, academicYear, gradeLevel, extraKey]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse space-y-3">
          <div className="h-5 w-64 bg-slate-200 rounded" />
          <div className="h-3 w-96 bg-slate-100 rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Section Header & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <TrendingUp className="w-4 h-4" />
              <span>{data?.scopeLabel || 'Performance Trajectory'}</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#1e3a8a] mt-0.5">{title}</h2>
            <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Analysis</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          {data?.schools && data.schools.length > 1 && (
            <div>
              <label
                htmlFor="cmp-school-select"
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                School Scope
              </label>
              <select
                id="cmp-school-select"
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="">All Schools in Scope ({data.schools.length})</option>
                {data.schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.schoolName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="cmp-year-select"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Year for Term-by-Gender View
            </label>
            <select
              id="cmp-year-select"
              value={academicYear || data?.selectedTermYear || '2026'}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              {(data?.availableYears || ['2026']).map((yr) => (
                <option key={yr} value={yr}>
                  Academic Year {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="cmp-grade-select"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Grade / Form (Term Comparison)
            </label>
            <select
              id="cmp-grade-select"
              value={gradeLevel || data?.selectedGrade || ''}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              {(data?.availableGrades || []).length === 0 ? (
                <option value="">All Grades</option>
              ) : (
                data!.availableGrades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="cmp-assessment-select"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Assessment Basis
            </label>
            <select
              id="cmp-assessment-select"
              value={assessmentType}
              onChange={(e) => setAssessmentType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="Consolidated">Consolidated Term Average</option>
              {ASSESSMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-xs text-red-700">
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={load}
            className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Personal Academic Trajectory for Student & Parent Portals */}
      {data?.learnerSummary && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#1e3a8a]">
                Personal Progress:{' '}
                <span className="uppercase">{data.learnerSummary.studentName}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Student ID {data.learnerSummary.studentIdNumber} &middot; {data.learnerSummary.gender}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs sm:text-sm text-blue-950 leading-relaxed">
            {data.learnerSummary.personalNarrative}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-bold text-slate-800 mb-2">
                My Year-to-Year Performance
              </div>
              <div className="space-y-2 text-xs">
                {data.learnerSummary.yearPoints.map((yp) => (
                  <div
                    key={yp.academicYear}
                    className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0 tabular-nums"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{yp.academicYear}</span>{' '}
                      <span className="text-slate-500">&middot; {yp.gradeLevel}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-[#1e3a8a]">Mean {yp.meanScore}%</span>
                      <span className="text-emerald-700 font-semibold">
                        Passed {yp.subjectsPassed}/{yp.subjectsSat} ({yp.passRate}%)
                      </span>
                    </div>
                  </div>
                ))}
                {data.learnerSummary.yearPoints.length === 0 && (
                  <p className="text-slate-500">No yearly records found yet.</p>
                )}
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-bold text-slate-800 mb-2">
                My {data.selectedTermYear} Term-by-Term Progress ({data.selectedGrade || 'All'})
              </div>
              <div className="space-y-2 text-xs">
                {data.learnerSummary.termPoints.map((tp) => (
                  <div
                    key={tp.term}
                    className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0 tabular-nums"
                  >
                    <span className="font-bold text-slate-900">{tp.term}</span>
                    {tp.subjectsSat > 0 ? (
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-[#1e3a8a]">Mean {tp.meanScore}%</span>
                        <span className="text-emerald-700 font-semibold">
                          Passed {tp.subjectsPassed}/{tp.subjectsSat} ({tp.passRate}%)
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400">No marks recorded</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. Year-over-Year Performance (2025-2026) */}
      {data && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#1e3a8a]" />
              <h3 className="text-base font-extrabold text-slate-900">
                Year-over-Year Performance Comparison
                {data.periodDelta ? ` (${data.periodDelta.fromYear}–${data.periodDelta.toYear})` : ''}
              </h3>
            </div>
            {data.periodDelta && (
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                Boys shift: {data.periodDelta.boysPassDelta >= 0 ? '+' : ''}
                {data.periodDelta.boysPassDelta} pp &middot; Girls shift:{' '}
                {data.periodDelta.girlsPassDelta >= 0 ? '+' : ''}
                {data.periodDelta.girlsPassDelta} pp
              </span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed">
            {data.yearNarrative}
          </div>

          {data.periodDelta && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                <div className="text-[11px] font-semibold text-slate-500">Overall Pass Change</div>
                <div className="mt-1">
                  <DeltaReadout value={data.periodDelta.passDelta} />
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                <div className="text-[11px] font-semibold text-slate-500">Quality Pass Change</div>
                <div className="mt-1">
                  <DeltaReadout value={data.periodDelta.qualityDelta} />
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                <div className="text-[11px] font-semibold text-slate-500">Mean Score Change</div>
                <div className="mt-1">
                  <DeltaReadout value={data.periodDelta.meanDelta} />
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                <div className="text-[11px] font-semibold text-slate-500">Absenteeism Change</div>
                <div className="mt-1">
                  <DeltaReadout value={data.periodDelta.absentDelta} invertGood />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <div className="lg:col-span-2 p-4 rounded-xl border border-slate-200 bg-white">
              {data.yearComparison.length > 0 ? (
                <YearComparisonChart data={data.yearComparison} />
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  No yearly comparison metrics available for this filter.
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1e3a8a]">
                <Compass className="w-4 h-4" />
                <span>Decision-Making Guidance</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                {data.yearGuidance.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {data.yearComparison.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left tabular-nums">
                <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2.5">Year</th>
                    <th className="px-3 py-2.5 text-right">Enrolled (M / F)</th>
                    <th className="px-3 py-2.5 text-right">Sat Entries</th>
                    <th className="px-3 py-2.5 text-right">Boys Pass %</th>
                    <th className="px-3 py-2.5 text-right">Girls Pass %</th>
                    <th className="px-3 py-2.5 text-right">Overall Pass %</th>
                    <th className="px-3 py-2.5 text-right">Quality Pass %</th>
                    <th className="px-3 py-2.5 text-right">Mean %</th>
                    <th className="px-3 py-2.5 text-right">Absent %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.yearComparison.map((yr) => (
                    <tr key={yr.academicYear} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-bold text-slate-900">{yr.academicYear}</td>
                      <td className="px-3 py-2.5 text-right text-slate-600">
                        {yr.enrolledTotal} ({yr.enrolledM}/{yr.enrolledF})
                      </td>
                      <td className="px-3 py-2.5 text-right">{yr.satEntries}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-blue-800">
                        {yr.boysPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                        {yr.girlsPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                        {yr.overallPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right">{yr.qualityPassRate}%</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{yr.meanScore}%</td>
                      <td className="px-3 py-2.5 text-right text-slate-600">{yr.absentRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 2. Same-Grade Term-by-Gender Performance Comparison */}
      {data && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-slate-900">
              Same-Grade Term-by-Gender Comparison &mdash; {data.selectedGrade || 'All Grades'} (
              {data.selectedTermYear})
            </h3>
            <span className="text-xs text-slate-500">
              Term 1 &middot; Term 2 &middot; Term 3 (Boys vs Girls)
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed">
            {data.termGenderNarrative}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <div className="lg:col-span-2 p-4 rounded-xl border border-slate-200 bg-white">
              <TermGenderChart data={data.gradeTermGender} />
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1e3a8a]">
                <Compass className="w-4 h-4" />
                <span>Gender &amp; Term Action Points</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                {data.termGenderGuidance.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left tabular-nums">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2.5">Term</th>
                  <th className="px-3 py-2.5 text-right">Boys Sat</th>
                  <th className="px-3 py-2.5 text-right">Girls Sat</th>
                  <th className="px-3 py-2.5 text-right">Boys Pass %</th>
                  <th className="px-3 py-2.5 text-right">Girls Pass %</th>
                  <th className="px-3 py-2.5 text-right">Boys Mean %</th>
                  <th className="px-3 py-2.5 text-right">Girls Mean %</th>
                  <th className="px-3 py-2.5 text-right">Boys Abs %</th>
                  <th className="px-3 py-2.5 text-right">Girls Abs %</th>
                  <th className="px-3 py-2.5 text-right">Gender Parity Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.gradeTermGender.map((row) => (
                  <tr key={row.term} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-bold text-slate-900">{row.term}</td>
                    <td className="px-3 py-2.5 text-right">{row.boysSat}</td>
                    <td className="px-3 py-2.5 text-right">{row.girlsSat}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-blue-800">
                      {row.satEntries > 0 ? `${row.boysPassRate}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                      {row.satEntries > 0 ? `${row.girlsPassRate}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {row.satEntries > 0 ? `${row.boysMeanScore}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {row.satEntries > 0 ? `${row.girlsMeanScore}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {row.satEntries > 0 ? `${row.boysAbsentRate}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {row.satEntries > 0 ? `${row.girlsAbsentRate}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">
                      {row.satEntries > 0
                        ? row.genderGap > 0
                          ? `Girls +${row.genderGap} pp`
                          : row.genderGap < 0
                          ? `Boys +${Math.abs(row.genderGap)} pp`
                          : 'Balanced (0 pp)'
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
