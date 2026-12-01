import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, Printer, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_SETTLE } from '../../components/MotionPrimitives.tsx';
import { ResultComparisonAnalyticsSection } from '../../components/ResultComparisonAnalyticsSection.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';

interface PeriodFilters {
  years: string[];
  grades: string[];
  periods: Array<{ academicYear: string; term: string }>;
}

interface TimelinePoint {
  label: string;
  academicYear: string;
  term: string;
  enrolledTotal: number;
  satEntries: number;
  absentEntries: number;
  absentRate: number;
  overallPassRate: number;
  qualityPassRate: number;
  meanScore: number;
  malePassRate: number;
  femalePassRate: number;
  poorSubjectsCount: number;
}

interface PeriodSnapshot {
  academicYear: string;
  term: string;
  assessmentType: string;
  enrolledTotal: number;
  satEntries: number;
  absentEntries: number;
  absentRate: number;
  overallPassRate: number;
  qualityPassRate: number;
  meanScore: number;
  malePassRate: number;
  femalePassRate: number;
}

interface CompareResponse {
  filters: PeriodFilters;
  periodA: PeriodSnapshot | null;
  periodB: PeriodSnapshot | null;
  deltas: {
    overallPassRate: number;
    qualityPassRate: number;
    meanScore: number;
    absentRate: number;
  } | null;
  subjectComparison: Array<{
    subjectName: string;
    periodA: { sat: number; passRate: number; qualityRate: number; meanScore: number; absentRate: number } | null;
    periodB: { sat: number; passRate: number; qualityRate: number; meanScore: number; absentRate: number } | null;
    passRateDelta: number | null;
    meanScoreDelta: number | null;
    absentRateDelta: number | null;
  }>;
  gradeComparison: Array<{
    gradeLevel: string;
    periodA: { overallPassRate: number; qualityPassRate: number; meanScore: number; satEntries: number } | null;
    periodB: { overallPassRate: number; qualityPassRate: number; meanScore: number; satEntries: number } | null;
    passRateDelta: number | null;
    meanScoreDelta: number | null;
  }>;
}

export function HeadteacherAnalyticsPage() {
  const { idToken } = useAuth();
  const [filters, setFilters] = useState<PeriodFilters>({
    years: ['2026', '2025'],
    grades: [],
    periods: [],
  });
  const [assessmentFilter, setAssessmentFilter] = useState('Consolidated');
  const [gradeFilter, setGradeFilter] = useState('');
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [loadingProg, setLoadingProg] = useState(false);

  // Side-by-Side Comparison State
  const [yearA, setYearA] = useState('2025');
  const [termA, setTermA] = useState('Term 3');
  const [assessmentA, setAssessmentA] = useState('Consolidated');
  const [yearB, setYearB] = useState('2026');
  const [termB, setTermB] = useState('Term 1');
  const [assessmentB, setAssessmentB] = useState('Consolidated');
  const [compareData, setCompareData] = useState<CompareResponse | null>(null);
  const [loadingComp, setLoadingComp] = useState(false);
  const initializedCompareRef = useRef(false);
  const [error, setError] = useState('');

  const loadProgression = useCallback(
    async (signal?: AbortSignal) => {
      if (!idToken) return;
      setLoadingProg(true);
      setError('');
      try {
        const params = new URLSearchParams({ assessmentType: assessmentFilter });
        if (gradeFilter) params.set('gradeLevel', gradeFilter);
        const res = await apiRequest<{ filters: PeriodFilters; timeline: TimelinePoint[] }>(
          `/api/headteacher/analytics/progression?${params.toString()}`,
          { token: idToken, signal }
        );
        setFilters(res.filters);
        setTimeline(res.timeline || []);

        if (!initializedCompareRef.current && res.filters.periods.length > 0) {
          const latest = res.filters.periods[res.filters.periods.length - 1];
          const prev =
            res.filters.periods.length > 1
              ? res.filters.periods[res.filters.periods.length - 2]
              : latest;
          setYearA(prev.academicYear);
          setTermA(prev.term);
          setYearB(latest.academicYear);
          setTermB(latest.term);
          initializedCompareRef.current = true;
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setError(e instanceof Error ? e.message : 'Unable to load school progression.');
      } finally {
        if (!signal?.aborted) setLoadingProg(false);
      }
    },
    [idToken, assessmentFilter, gradeFilter]
  );

  const loadComparison = useCallback(
    async (signal?: AbortSignal) => {
      if (!idToken) return;
      setLoadingComp(true);
      setError('');
      try {
        const params = new URLSearchParams({
          yearA,
          termA,
          assessmentA,
          yearB,
          termB,
          assessmentB,
        });
        if (gradeFilter) params.set('gradeLevel', gradeFilter);
        const res = await apiRequest<CompareResponse>(
          `/api/headteacher/analytics/compare?${params.toString()}`,
          { token: idToken, signal }
        );
        setCompareData(res);
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setError(e instanceof Error ? e.message : 'Unable to compare periods.');
      } finally {
        if (!signal?.aborted) setLoadingComp(false);
      }
    },
    [idToken, yearA, termA, assessmentA, yearB, termB, assessmentB, gradeFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProgression(controller.signal);
    return () => controller.abort();
  }, [loadProgression]);

  useEffect(() => {
    const controller = new AbortController();
    loadComparison(controller.signal);
    return () => controller.abort();
  }, [loadComparison]);

  const yearsOptions = filters.years.length ? filters.years : ['2026', '2025'];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            School Performance Progression &amp; Comparison
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track longitudinal pass rates, mean scores, absenteeism, and compare any two terms or
            academic years.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by grade level"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
          >
            <option value="">All Grade Levels</option>
            {filters.grades.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by assessment type"
            value={assessmentFilter}
            onChange={(e) => setAssessmentFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
          >
            <option value="Consolidated">Consolidated Term Average</option>
            {ASSESSMENT_TYPES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Brief</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              loadProgression();
              loadComparison();
            }}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      <ResultComparisonAnalyticsSection
        endpoint="/api/headteacher/analytics/comparison"
        title="School Year Comparison (2025–2026) & Same-Grade Term-by-Gender Trends"
        subtitle="Decision-making overview comparing school academic years alongside Term 1–3 gender trends within each grade."
      />

      {/* Longitudinal Progression Chart & Timeline */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
              <TrendingUp className="w-4 h-4 text-[#1e3a8a]" />
              <span>Multi-Term Academic Trajectory</span>
            </h2>
            <p className="text-xs text-slate-500">
              Overall Pass %, Quality Pass %, and Mean Score across recorded academic periods
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#1e3a8a]">
              <span className="w-3 h-1.5 rounded bg-[#1e3a8a] inline-block" />
              Overall Pass %
            </span>
            <span className="inline-flex items-center gap-1.5 text-blue-600">
              <span className="w-3 h-1.5 rounded bg-blue-500 inline-block" />
              Quality Pass %
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="w-3 h-1.5 rounded bg-emerald-600 inline-block" />
              Mean Score %
            </span>
          </div>
        </div>

        {loadingProg ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Computing historical progression...
          </div>
        ) : timeline.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No historical mark records found for the selected filter.
          </div>
        ) : (
          <>
            <ProgressionChart data={timeline} />
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2">Academic Period</th>
                    <th className="text-right px-3 py-2">Enrolled</th>
                    <th className="text-right px-3 py-2">Sat Entries</th>
                    <th className="text-right px-3 py-2">Absent %</th>
                    <th className="text-right px-3 py-2">Male Pass %</th>
                    <th className="text-right px-3 py-2">Female Pass %</th>
                    <th className="text-right px-3 py-2">Quality %</th>
                    <th className="text-right px-3 py-2">Overall Pass %</th>
                    <th className="text-right px-3 py-2">Mean %</th>
                    <th className="text-right px-3 py-2">Weak Subjects</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {timeline.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-bold text-slate-900">{row.label}</td>
                      <td className="px-3 py-2.5 text-right">{row.enrolledTotal}</td>
                      <td className="px-3 py-2.5 text-right">{row.satEntries}</td>
                      <td className="px-3 py-2.5 text-right text-rose-700 font-semibold">
                        {row.absentRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right">{row.malePassRate}%</td>
                      <td className="px-3 py-2.5 text-right">{row.femalePassRate}%</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-blue-700">
                        {row.qualityPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                        {row.overallPassRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-emerald-700">
                        {row.meanScore}%
                      </td>
                      <td className="px-3 py-2.5 text-right">{row.poorSubjectsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Period A vs Period B Comparator */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Term-to-Term &amp; Year-to-Year Comparison
            </h2>
            <p className="text-xs text-slate-500">
              Benchmark Baseline Period (A) against Target Period (B) across grades and subjects
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadComparison()}
            disabled={loadingComp}
            className="no-print px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loadingComp ? 'Refreshing...' : 'Refresh Comparison'}
          </button>
        </div>

        <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div className="text-xs font-bold uppercase text-slate-600">Baseline Period (A)</div>
            <div className="grid grid-cols-3 gap-2">
              <select
                aria-label="Baseline period year"
                value={yearA}
                onChange={(e) => setYearA(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {yearsOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                aria-label="Baseline period term"
                value={termA}
                onChange={(e) => setTermA(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                aria-label="Baseline period assessment"
                value={assessmentA}
                onChange={(e) => setAssessmentA(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="Consolidated">Consolidated</option>
                {ASSESSMENT_TYPES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-blue-50/50 border border-blue-200 space-y-2">
            <div className="text-xs font-bold uppercase text-[#1e3a8a]">Comparison Period (B)</div>
            <div className="grid grid-cols-3 gap-2">
              <select
                aria-label="Comparison period year"
                value={yearB}
                onChange={(e) => setYearB(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {yearsOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                aria-label="Comparison period term"
                value={termB}
                onChange={(e) => setTermB(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                aria-label="Comparison period assessment"
                value={assessmentB}
                onChange={(e) => setAssessmentB(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="Consolidated">Consolidated</option>
                {ASSESSMENT_TYPES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loadingComp ? (
          <div className="py-8 text-center text-xs text-slate-500">Running comparative analysis...</div>
        ) : compareData?.periodA && compareData?.periodB && compareData.deltas ? (
          <div className="space-y-5">
            {/* Delta KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <DeltaCard
                label="Overall Pass Rate"
                valA={`${compareData.periodA.overallPassRate}%`}
                valB={`${compareData.periodB.overallPassRate}%`}
                delta={compareData.deltas.overallPassRate}
              />
              <DeltaCard
                label="Quality Pass Rate"
                valA={`${compareData.periodA.qualityPassRate}%`}
                valB={`${compareData.periodB.qualityPassRate}%`}
                delta={compareData.deltas.qualityPassRate}
              />
              <DeltaCard
                label="School Mean Score"
                valA={`${compareData.periodA.meanScore}%`}
                valB={`${compareData.periodB.meanScore}%`}
                delta={compareData.deltas.meanScore}
              />
              <DeltaCard
                label="Absenteeism Rate"
                valA={`${compareData.periodA.absentRate}%`}
                valB={`${compareData.periodB.absentRate}%`}
                delta={compareData.deltas.absentRate}
                invertGood
              />
            </div>

            {/* Grade-Level & Subject Side-by-Side Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div>
                <h3 className="text-xs font-bold uppercase text-slate-700 mb-2">
                  Comparison by Grade Level
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                        <th className="text-left px-3 py-2">Grade</th>
                        <th className="text-right px-2.5 py-2">A Pass %</th>
                        <th className="text-right px-2.5 py-2">B Pass %</th>
                        <th className="text-right px-2.5 py-2">Pass Delta</th>
                        <th className="text-right px-2.5 py-2">Mean Delta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {compareData.gradeComparison.map((g) => (
                        <tr key={g.gradeLevel}>
                          <td className="px-3 py-2 font-bold text-slate-900">{g.gradeLevel}</td>
                          <td className="px-2.5 py-2 text-right">
                            {g.periodA ? `${g.periodA.overallPassRate}%` : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right font-semibold">
                            {g.periodB ? `${g.periodB.overallPassRate}%` : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <DeltaBadge delta={g.passRateDelta} />
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <DeltaBadge delta={g.meanScoreDelta} />
                          </td>
                        </tr>
                      ))}
                      {compareData.gradeComparison.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-3 py-5 text-center text-slate-500">
                            No grade records to compare.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-700 mb-2">
                  Comparison by Subject
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                        <th className="text-left px-3 py-2">Subject</th>
                        <th className="text-right px-2.5 py-2">A Pass %</th>
                        <th className="text-right px-2.5 py-2">B Pass %</th>
                        <th className="text-right px-2.5 py-2">Pass Delta</th>
                        <th className="text-right px-2.5 py-2">Mean Delta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {compareData.subjectComparison.map((s) => (
                        <tr key={s.subjectName}>
                          <td className="px-3 py-2 font-bold text-slate-900">{s.subjectName}</td>
                          <td className="px-2.5 py-2 text-right">
                            {s.periodA ? `${s.periodA.passRate}%` : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right font-semibold">
                            {s.periodB ? `${s.periodB.passRate}%` : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <DeltaBadge delta={s.passRateDelta} />
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <DeltaBadge delta={s.meanScoreDelta} />
                          </td>
                        </tr>
                      ))}
                      {compareData.subjectComparison.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-3 py-5 text-center text-slate-500">
                            No subject marks available for comparison.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-500">
            Select two academic periods above to compare performance.
          </div>
        )}
      </div>
    </div>
  );
}

function DeltaCard({
  label,
  valA,
  valB,
  delta,
  invertGood = false,
}: {
  label: string;
  valA: string;
  valB: string;
  delta: number;
  invertGood?: boolean;
}) {
  const positive = delta > 0;
  const good = invertGood ? delta <= 0 : delta >= 0;
  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
      <div className="text-[11px] font-bold uppercase text-slate-500">{label}</div>
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{valB}</span>
        <span
          className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
            delta === 0
              ? 'text-slate-600'
              : good
              ? 'text-emerald-700'
              : 'text-red-700'
          }`}
        >
          {delta > 0 ? (
            <ArrowUpRight className="w-3.5 h-3.5" />
          ) : delta < 0 ? (
            <ArrowDownRight className="w-3.5 h-3.5" />
          ) : (
            <Minus className="w-3 h-3" />
          )}
          {positive ? `+${delta}%` : `${delta}%`}
        </span>
      </div>
      <div className="text-[11px] text-slate-500 mt-1 tabular-nums">Baseline (A): {valA}</div>
    </div>
  );
}

function DeltaBadge({ delta }: { delta: number | null }) {
  if (delta === null) return <span className="text-slate-400">—</span>;
  const cls =
    delta > 0
      ? 'text-emerald-700 font-bold'
      : delta < 0
      ? 'text-red-700 font-bold'
      : 'text-slate-500';
  return <span className={cls}>{delta > 0 ? `+${delta}%` : `${delta}%`}</span>;
}

function ProgressionChart({ data }: { data: TimelinePoint[] }) {
  const height = 190;
  const padL = 36;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const innerH = height - padT - padB;
  const stepX = data.length > 1 ? Math.max(110, Math.floor(560 / (data.length - 1))) : 240;
  const width = Math.max(460, padL + padR + Math.max(1, data.length - 1) * stepX);

  const getX = (idx: number) =>
    data.length === 1 ? width / 2 : padL + idx * ((width - padL - padR) / (data.length - 1));
  const getY = (val: number) => padT + innerH - (Math.max(0, Math.min(100, val)) / 100) * innerH;

  const linePath = (getter: (d: TimelinePoint) => number) =>
    data
      .map((d, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(getter(d)).toFixed(1)}`)
      .join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[420px] h-[200px]"
        role="img"
        aria-label="School performance progression across terms"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                {tick}%
              </text>
            </g>
          );
        })}

        {data.length > 1 && (
          <>
            <motion.path
              d={linePath((d) => d.overallPassRate)}
              fill="none"
              stroke="#1e3a8a"
              strokeWidth="2.5"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.45, ease: EASE_SETTLE }}
            />
            <motion.path
              d={linePath((d) => d.qualityPassRate)}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.06, ease: EASE_SETTLE }}
            />
            <motion.path
              d={linePath((d) => d.meanScore)}
              fill="none"
              stroke="#059669"
              strokeWidth="2"
              strokeDasharray="5 3"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.12, ease: EASE_SETTLE }}
            />
          </>
        )}

        {data.map((d, idx) => {
          const x = getX(idx);
          const yOvr = getY(d.overallPassRate);
          const yQual = getY(d.qualityPassRate);
          const yMean = getY(d.meanScore);
          return (
            <motion.g
              key={d.label}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, delay: idx * 0.05, ease: EASE_SETTLE }}
            >
              <circle cx={x} cy={yOvr} r={4} fill="#1e3a8a" />
              <text x={x} y={Math.max(11, yOvr - 7)} textAnchor="middle" fontSize="9" fontWeight="700" fill="#1e3a8a">
                {d.overallPassRate}%
              </text>
              <circle cx={x} cy={yQual} r={3.5} fill="#3b82f6" />
              <circle cx={x} cy={yMean} r={3.5} fill="#059669" />
              <text x={x} y={height - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
                {d.label}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}
