import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';

interface PeoSubjectBenchmark {
  subjectName: string;
  shortName: string;
  schoolsCount: number;
  sat: number;
  absent: number;
  mSat: number;
  fSat: number;
  qualityPassRate: number;
  overallPassRate: number;
  meanScore: number;
  weakCampusesCount: number;
}

interface PeoSubjectHotspot {
  subjectName: string;
  shortName: string;
  schoolId: number;
  schoolName: string;
  district: string;
  passRate: number;
  meanScore: number;
}

interface PeoSubjectsResponse {
  effectiveProvince: string;
  districts: string[];
  filterOptions: { years: string[] };
  benchmarks: PeoSubjectBenchmark[];
  hotspots: PeoSubjectHotspot[];
}

interface PeoSubjectsDiagnosticsPageProps {
  onIssueDirective?: (prefill: {
    district?: string;
    schoolId?: number;
    title: string;
    category: string;
    directiveText: string;
  }) => void;
}

export function PeoSubjectsDiagnosticsPage({ onIssueDirective }: PeoSubjectsDiagnosticsPageProps) {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState('Consolidated');
  const [district, setDistrict] = useState('');

  const [data, setData] = useState<PeoSubjectsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ academicYear: year, term, assessmentType });
      if (district) qs.set('district', district);
      const res = await apiRequest<PeoSubjectsResponse>(`/api/peo/subjects?${qs.toString()}`, {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load provincial subject benchmarks.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, assessmentType, district]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#1e3a8a]">
            Provincial Subject Benchmarks &amp; Weak Subject Hotspots
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Identify curriculum bottlenecks across {data?.effectiveProvince || 'the province'} and
            dispatch subject remediation directives directly to DEBS or schools.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="peo-sub-dist" className="block text-[11px] font-semibold text-slate-600 mb-1">
              District
            </label>
            <select
              id="peo-sub-dist"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
            >
              <option value="">All Districts</option>
              {(data?.districts || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="peo-sub-year" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Year
            </label>
            <select
              id="peo-sub-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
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
            <label htmlFor="peo-sub-term" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Term
            </label>
            <select
              id="peo-sub-term"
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
          </div>
          <div>
            <label htmlFor="peo-sub-assess" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Assessment
            </label>
            <select
              id="peo-sub-assess"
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
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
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

      {/* Benchmarks Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1e3a8a]" />
            <h2 className="font-bold text-slate-900 text-sm">
              Provincial Subject Standing ({data?.benchmarks.length ?? 0} Subjects)
            </h2>
          </div>
          <span className="text-xs text-slate-500">Ordered by lowest overall pass rate first</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">Subject</th>
                <th className="px-3 py-2.5 text-right">Schools</th>
                <th className="px-3 py-2.5 text-right">Sat (M / F)</th>
                <th className="px-3 py-2.5 text-right">Absent</th>
                <th className="px-3 py-2.5 text-right">Quality Pass %</th>
                <th className="px-3 py-2.5 text-right">Overall Pass %</th>
                <th className="px-3 py-2.5 text-right">Mean Score %</th>
                <th className="px-3 py-2.5 text-right">Campuses &lt;65%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.benchmarks || []).map((b) => (
                <tr key={b.subjectName} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-bold text-slate-900">
                    {b.subjectName} <span className="text-slate-400 font-normal">({b.shortName})</span>
                  </td>
                  <td className="px-3 py-2.5 text-right">{b.schoolsCount}</td>
                  <td className="px-3 py-2.5 text-right">
                    {b.sat} ({b.mSat}/{b.fSat})
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600">{b.absent}</td>
                  <td className="px-3 py-2.5 text-right">{b.qualityPassRate}%</td>
                  <td
                    className={`px-3 py-2.5 text-right font-extrabold ${
                      b.overallPassRate < 50
                        ? 'text-red-700'
                        : b.overallPassRate < 65
                        ? 'text-amber-700'
                        : 'text-[#1e3a8a]'
                    }`}
                  >
                    {b.overallPassRate}%
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold">{b.meanScore}%</td>
                  <td className="px-3 py-2.5 text-right font-bold text-rose-700">
                    {b.weakCampusesCount}
                  </td>
                </tr>
              ))}
              {(!data?.benchmarks || data.benchmarks.length === 0) && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No subject marks recorded for {term} {year}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Weak Subject Hotspots */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-slate-900 text-sm">
              Weak Subject Hotspots Below 65% ({data?.hotspots.length ?? 0} Flags)
            </h2>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {(data?.hotspots || []).map((h) => (
            <div
              key={`${h.schoolId}-${h.subjectName}`}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50"
            >
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  {h.subjectName} &middot; {h.schoolName}
                </div>
                <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  {h.district} District &middot;{' '}
                  <span className="font-bold text-red-700">Pass {h.passRate}%</span> &middot; Mean{' '}
                  {h.meanScore}%
                </div>
              </div>
              {onIssueDirective && (
                <button
                  type="button"
                  onClick={() =>
                    onIssueDirective({
                      district: h.district,
                      schoolId: h.schoolId,
                      category: 'curriculum_remediation',
                      title: `${h.subjectName} Remediation Plan — ${h.schoolName}`,
                      directiveText: `Provincial subject audit for ${term} ${year} flagged ${h.subjectName} at ${h.schoolName} (${h.district} District) with a ${h.passRate}% pass rate (Mean ${h.meanScore}%). Submit a departmental remedial teaching schedule and weekly continuous assessment plan.`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1e3a8a] text-[#1e3a8a] hover:bg-blue-50 text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-center"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Issue Directive</span>
                </button>
              )}
            </div>
          ))}
          {(!data?.hotspots || data.hotspots.length === 0) && (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              All provincial schools are currently at or above 65% pass rate in recorded subjects.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
