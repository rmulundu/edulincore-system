import { useCallback, useEffect, useRef, useState } from 'react';
import { Layers, Printer } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';

interface CompareGradesResponse {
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
    gradeLevel: string;
  };
  comparisons: Array<{
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
    gradeLevel: string;
    enrolledM: number;
    enrolledF: number;
    enrolledTotal: number;
    satEntries: number;
    absentEntries: number;
    absentRate: number;
    malePassRate: number;
    femalePassRate: number;
    qualityPassRate: number;
    overallPassRate: number;
    meanScore: number;
    subjectsAssessedCount: number;
    subjectsList: string[];
    topSubject: { subjectName: string; passRate: number; meanScore: number } | null;
    weakestSubject: { subjectName: string; passRate: number; meanScore: number } | null;
  }>;
}

export function DebsGradeComparisonPage() {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState('Consolidated');
  const [gradeLevel, setGradeLevel] = useState('');
  const [data, setData] = useState<CompareGradesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const skipGradeSyncRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!idToken) return;
    if (skipGradeSyncRef.current !== null && skipGradeSyncRef.current === gradeLevel) {
      skipGradeSyncRef.current = null;
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        academicYear: year,
        term,
        assessmentType,
      });
      if (gradeLevel) params.set('gradeLevel', gradeLevel);

      const res = await apiRequest<CompareGradesResponse>(
        `/api/debs/compare-grades?${params.toString()}`,
        { token: idToken }
      );
      setData(res);
      if (!gradeLevel && res.selected.gradeLevel) {
        skipGradeSyncRef.current = res.selected.gradeLevel;
        setGradeLevel(res.selected.gradeLevel);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to compare grade levels.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, assessmentType, gradeLevel]);

  useEffect(() => {
    load();
  }, [load]);

  const activeGrade = gradeLevel || data?.selected.gradeLevel || '';

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">Compare Schools by Grade</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare schools in the same grade even when they offer different subjects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeGrade}
            onChange={(e) => setGradeLevel(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold text-[#1e3a8a]"
          >
            {(data?.filters.grades || []).map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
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
            onClick={load}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Benchmarking schools for {activeGrade}...
        </div>
      ) : data ? (
        <div className="space-y-5">
          {/* Visual Horizontal Bar Benchmark */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#1e3a8a]" />
              <span>
                {activeGrade || 'Grade'} Cohort Comparison ({term} {year})
              </span>
            </h2>

            {data.comparisons.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No schools in {data.effectiveDistrict} have learner enrollments for {activeGrade} in{' '}
                {year}.
              </div>
            ) : (
              <div className="space-y-3">
                {data.comparisons.map((c, idx) => (
                  <div key={c.schoolId} className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                      <div className="font-bold text-slate-900">
                        #{idx + 1} {c.schoolName}{' '}
                        <span className="font-normal text-slate-500">
                          ({c.subjectsAssessedCount} subjects assessed &middot; {c.enrolledTotal} learners)
                        </span>
                      </div>
                      <div className="font-bold text-[#1e3a8a] tabular-nums">
                        Overall: {c.overallPassRate}% &middot; Quality: {c.qualityPassRate}% &middot; Mean: {c.meanScore}%
                      </div>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className="h-full bg-[#1e3a8a] rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, c.overallPassRate)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Detailed Grade Comparison Table */}
          {data.comparisons.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900 text-sm">
                Detailed Cohort Metrics &amp; Subject Spread ({activeGrade})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                      <th className="text-left px-3 py-2.5">School</th>
                      <th className="text-right px-2.5 py-2.5">Enrolled (M/F)</th>
                      <th className="text-right px-2.5 py-2.5">Sat</th>
                      <th className="text-right px-2.5 py-2.5">Absent %</th>
                      <th className="text-right px-2.5 py-2.5">Male Pass</th>
                      <th className="text-right px-2.5 py-2.5">Female Pass</th>
                      <th className="text-right px-2.5 py-2.5">Quality %</th>
                      <th className="text-right px-2.5 py-2.5">Overall %</th>
                      <th className="text-right px-2.5 py-2.5">Mean %</th>
                      <th className="text-left px-3 py-2.5">Strongest Subject</th>
                      <th className="text-left px-3 py-2.5">Weakest Subject</th>
                      <th className="text-left px-3 py-2.5">Subjects Offered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.comparisons.map((c) => (
                      <tr key={c.schoolId} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-bold text-slate-900">{c.schoolName}</td>
                        <td className="px-2.5 py-2.5 text-right">
                          {c.enrolledTotal} ({c.enrolledM}/{c.enrolledF})
                        </td>
                        <td className="px-2.5 py-2.5 text-right">{c.satEntries}</td>
                        <td className="px-2.5 py-2.5 text-right text-rose-700 font-semibold">
                          {c.absentRate}%
                        </td>
                        <td className="px-2.5 py-2.5 text-right">{c.malePassRate}%</td>
                        <td className="px-2.5 py-2.5 text-right">{c.femalePassRate}%</td>
                        <td className="px-2.5 py-2.5 text-right text-blue-700 font-semibold">
                          {c.qualityPassRate}%
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                          {c.overallPassRate}%
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold text-emerald-700">
                          {c.meanScore}%
                        </td>
                        <td className="px-3 py-2.5 text-emerald-700 font-semibold">
                          {c.topSubject
                            ? `${c.topSubject.subjectName} (${c.topSubject.passRate}%)`
                            : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-red-700 font-semibold">
                          {c.weakestSubject
                            ? `${c.weakestSubject.subjectName} (${c.weakestSubject.passRate}%)`
                            : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 max-w-[200px]">
                          {c.subjectsList.join(', ') || '—'}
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
