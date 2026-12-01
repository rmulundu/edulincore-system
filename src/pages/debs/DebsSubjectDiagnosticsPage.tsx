import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';

interface DebsSubjectDiagnosticsProps {
  onFollowupCreated: () => void;
}

interface SubjectsResponse {
  effectiveDistrict: string;
  filters: {
    years: string[];
    grades: string[];
    districts: string[];
  };
  availableSubjects: string[];
  subjectBenchmarks: Array<{
    subjectName: string;
    schoolsOfferingCount: number;
    totalSat: number;
    totalAbs: number;
    districtPassRate: number;
    districtMeanScore: number;
    schools: Array<{
      schoolId: number;
      schoolName: string;
      gradeLevel: string;
      sat: number;
      pass2Rate: number;
      meanScore: number;
      absentRate: number;
    }>;
  }>;
  poorlyPerforming: Array<{
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    district: string | null;
    gradeLevel: string;
    subjectName: string;
    shortName: string;
    sat: number;
    absent: number;
    absentRate: number;
    pass1Rate: number;
    pass2Rate: number;
    failCount: number;
    meanScore: number;
    severity: 'critical' | 'warning';
  }>;
}

export function DebsSubjectDiagnosticsPage({
  onFollowupCreated,
}: DebsSubjectDiagnosticsProps) {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState('Consolidated');
  const [gradeLevel, setGradeLevel] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [threshold, setThreshold] = useState('50');
  const [data, setData] = useState<SubjectsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!idToken) return;
      setLoading(true);
      setErr('');
      try {
        const params = new URLSearchParams({
          academicYear: year,
          term,
          assessmentType,
          threshold,
        });
        if (gradeLevel) params.set('gradeLevel', gradeLevel);
        if (subjectName) params.set('subjectName', subjectName);

        const res = await apiRequest<SubjectsResponse>(
          `/api/debs/subjects?${params.toString()}`,
          { token: idToken, signal }
        );
        setData(res);
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErr(e instanceof Error ? e.message : 'Unable to load subject diagnostics.');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [idToken, year, term, assessmentType, gradeLevel, subjectName, threshold]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const issueFollowup = async (item: SubjectsResponse['poorlyPerforming'][number]) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest('/api/debs/followups', {
        method: 'POST',
        token: idToken,
        body: {
          schoolId: item.schoolId,
          academicYear: year,
          term,
          category: 'poor_subject_performance',
          subjectOrGrade: `${item.subjectName} (${item.gradeLevel})`,
          priority: item.severity === 'critical' ? 'critical' : 'high',
          notes: `District intervention required: ${item.subjectName} in ${item.gradeLevel} recorded ${item.pass2Rate}% overall pass rate (Mean: ${item.meanScore}%, ${item.failCount} failed). Submit remedial plan.`,
        },
      });
      setMsg(`Follow-up directive issued to ${item.schoolName} for ${item.subjectName}.`);
      onFollowupCreated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to issue follow-up directive.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Weak Subjects &amp; Subject Results
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Spot subjects scoring below the pass mark and compare subject pass rates across schools.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          <select
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
          >
            <option value="">All Grades</option>
            {(data?.filters.grades || []).map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
          >
            <option value="">All Subjects</option>
            {(data?.availableSubjects || []).map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
          <select
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold text-red-700"
          >
            <option value="40">Flag &lt; 40%</option>
            <option value="50">Flag &lt; 50%</option>
            <option value="60">Flag &lt; 60%</option>
          </select>
        </div>
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{err}</span>
          <button
            type="button"
            onClick={() => load()}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {msg}
        </div>
      )}

      {loading && !data ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Analyzing subject pass rates across schools...
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Poorly Performing Subjects Alert Table */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <h2 className="font-bold text-slate-900 text-sm">
                  Underperforming Subjects Below {threshold}% ({data.poorlyPerforming.length})
                </h2>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2.5">Severity</th>
                    <th className="text-left px-3 py-2.5">School</th>
                    <th className="text-left px-3 py-2.5">Grade</th>
                    <th className="text-left px-3 py-2.5">Subject</th>
                    <th className="text-right px-3 py-2.5">Sat</th>
                    <th className="text-right px-3 py-2.5">Failed</th>
                    <th className="text-right px-3 py-2.5">Pass %</th>
                    <th className="text-right px-3 py-2.5">Mean %</th>
                    <th className="text-right px-4 py-2.5">Intervention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.poorlyPerforming.map((item) => (
                    <tr
                      key={`${item.schoolId}-${item.gradeLevel}-${item.subjectName}`}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-3 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            item.severity === 'critical'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.severity}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-900">{item.schoolName}</td>
                      <td className="px-3 py-2.5">{item.gradeLevel}</td>
                      <td className="px-3 py-2.5 font-semibold">{item.subjectName}</td>
                      <td className="px-3 py-2.5 text-right">{item.sat}</td>
                      <td className="px-3 py-2.5 text-right text-red-700 font-bold">
                        {item.failCount}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-red-700">
                        {item.pass2Rate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold">{item.meanScore}%</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => issueFollowup(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1e3a8a] text-white text-[11px] font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                        >
                          <Send className="w-3 h-3" />
                          <span>Send Follow-Up</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {data.poorlyPerforming.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-emerald-700 font-semibold">
                        No subjects scored below {threshold}% for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cross-School Subject Benchmarks */}
          <div className="space-y-3">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1e3a8a]" />
              <span>District Subject Benchmarks (Lowest Pass Rate First)</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.subjectBenchmarks.map((b) => (
                <div key={b.subjectName} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{b.subjectName}</div>
                      <div className="text-[11px] text-slate-500">
                        Offered in {b.schoolsOfferingCount} school(s) &middot; {b.totalSat} sat
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div
                        className={`text-lg font-extrabold ${
                          b.districtPassRate < Number(threshold) ? 'text-red-700' : 'text-[#1e3a8a]'
                        }`}
                      >
                        {b.districtPassRate}%
                      </div>
                      <div className="text-[11px] text-slate-500">Mean: {b.districtMeanScore}%</div>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {b.schools.map((se) => (
                      <div
                        key={`${se.schoolId}-${se.gradeLevel}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-700 truncate">
                          {se.schoolName} ({se.gradeLevel})
                        </span>
                        <span
                          className={`font-bold tabular-nums shrink-0 ${
                            se.pass2Rate < Number(threshold) ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {se.pass2Rate}% (Mean {se.meanScore}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
