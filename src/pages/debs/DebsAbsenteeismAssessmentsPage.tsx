import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardList, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { TERMS } from '../../lib/grading.ts';

import type { DebsGenderAbsenteeismTotals } from '../../types/edulincore.ts';

interface DebsAbsenteeismAssessmentsProps {
  onFollowupCreated: () => void;
}

interface CoverageCell {
  assessmentType: string;
  status: 'Administered' | 'Partial' | 'Not Administered';
  recordedMarks: number;
  expectedMarks: number;
  completionRate: number;
  subjectsCovered: number;
  expectedSubjects: number;
  missingAreas: string[];
}

interface AuditResponse {
  effectiveDistrict: string;
  filters: { years: string[] };
  selected: { academicYear: string; term: string; absentThreshold: number };
  genderAbsenteeismTotals?: DebsGenderAbsenteeismTotals;
  schoolsAudit: Array<{
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
    enrolledTotal: number;
    satEntries: number;
    absentM: number;
    absentF: number;
    boysAbsentRate: number;
    girlsAbsentRate: number;
    absentEntries: number;
    absentRate: number;
    highAbsenteeismFlag: boolean;
    overallAssessmentStatus: 'Administered' | 'Partial' | 'Not Administered';
    test1: CoverageCell;
    test2: CoverageCell;
    endOfTerm: CoverageCell;
    highAbsentSubjects: Array<{
      gradeLevel: string;
      subjectName: string;
      absentCount: number;
      absentRate: number;
    }>;
  }>;
  recommendations: Array<{
    schoolId: number;
    schoolName: string;
    category: 'assessment_missing' | 'high_absenteeism' | 'poor_subject_performance';
    priority: 'critical' | 'high';
    subjectOrGrade: string;
    reason: string;
  }>;
}

export function DebsAbsenteeismAssessmentsPage({
  onFollowupCreated,
}: DebsAbsenteeismAssessmentsProps) {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [absentThreshold, setAbsentThreshold] = useState('10');
  const [data, setData] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const params = new URLSearchParams({
        academicYear: year,
        term,
        absentThreshold,
      });

      const res = await apiRequest<AuditResponse>(
        `/api/debs/absenteeism-assessments?${params.toString()}`,
        { token: idToken }
      );
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load absenteeism and assessment audit.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, absentThreshold]);

  useEffect(() => {
    load();
  }, [load]);

  const dispatchFollowup = async (rec: AuditResponse['recommendations'][number]) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest('/api/debs/followups', {
        method: 'POST',
        token: idToken,
        body: {
          schoolId: rec.schoolId,
          academicYear: year,
          term,
          category: rec.category,
          subjectOrGrade: rec.subjectOrGrade,
          priority: rec.priority,
          notes: rec.reason,
        },
      });
      setMsg(`Follow-up directive dispatched to ${rec.schoolName}.`);
      onFollowupCreated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to dispatch follow-up.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Attendance &amp; Exam Submission Monitor
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Check which schools have entered Test 1, Test 2, and End of Term marks, track absent
            learners, and send follow-ups.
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
            value={absentThreshold}
            onChange={(e) => setAbsentThreshold(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-bold text-rose-700"
          >
            <option value="5">Absenteeism Flag &ge; 5%</option>
            <option value="10">Absenteeism Flag &ge; 10%</option>
            <option value="15">Absenteeism Flag &ge; 15%</option>
          </select>
        </div>
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{err}</span>
          <button
            type="button"
            onClick={load}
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
          Auditing assessment administration and absenteeism across schools...
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Gender in Absenteeism Summary Strip */}
          {data.genderAbsenteeismTotals && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-rose-200 rounded-xl p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-rose-800">
                  Boys Absenteeism ({term} {year})
                </div>
                <div className="text-2xl font-extrabold text-rose-900 tabular-nums mt-1">
                  {data.genderAbsenteeismTotals.boysAbsentRate}%
                </div>
                <div className="text-xs text-slate-600 mt-1 tabular-nums">
                  {data.genderAbsenteeismTotals.boysAbsent} absent entries (Enrolled:{' '}
                  {data.genderAbsenteeismTotals.boysEnrolled})
                </div>
              </div>
              <div className="bg-white border border-sky-200 rounded-xl p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-[#0e4f68]">
                  Girls Absenteeism ({term} {year})
                </div>
                <div className="text-2xl font-extrabold text-[#0e4f68] tabular-nums mt-1">
                  {data.genderAbsenteeismTotals.girlsAbsentRate}%
                </div>
                <div className="text-xs text-slate-600 mt-1 tabular-nums">
                  {data.genderAbsenteeismTotals.girlsAbsent} absent entries (Enrolled:{' '}
                  {data.genderAbsenteeismTotals.girlsEnrolled})
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-slate-600">
                  Gender Absenteeism Gap
                </div>
                <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                  {Math.abs(data.genderAbsenteeismTotals.absentGap) < 0.2
                    ? 'Equal (0.0%)'
                    : data.genderAbsenteeismTotals.absentGap > 0
                      ? `+${data.genderAbsenteeismTotals.absentGap}% Girls higher`
                      : `+${Math.abs(data.genderAbsenteeismTotals.absentGap)}% Boys higher`}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Flagged threshold: &ge; {absentThreshold}%
                </div>
              </div>
            </div>
          )}

          {/* Assessment Administration Compliance Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#1e3a8a]" />
              <h2 className="font-bold text-slate-900 text-sm">
                Test &amp; Exam Submission Status ({term} {year})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2.5">School</th>
                    <th className="text-right px-2.5 py-2.5">Enrolled</th>
                    <th className="text-left px-3 py-2.5">Test 1</th>
                    <th className="text-left px-3 py-2.5">Test 2</th>
                    <th className="text-left px-3 py-2.5">End of Term</th>
                    <th className="text-right px-3 py-2.5">Absent (B / G / T)</th>
                    <th className="text-right px-3 py-2.5">B % / G %</th>
                    <th className="text-right px-3 py-2.5">Overall %</th>
                    <th className="text-left px-3 py-2.5">Missing Areas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.schoolsAudit.map((s) => {
                    const missingList = Array.from(
                      new Set([
                        ...s.test1.missingAreas.map((m) => `T1 ${m}`),
                        ...s.test2.missingAreas.map((m) => `T2 ${m}`),
                        ...s.endOfTerm.missingAreas.map((m) => `END ${m}`),
                      ])
                    ).slice(0, 4);

                    return (
                      <tr key={s.schoolId} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{s.schoolName}</div>
                          <div className="text-[11px] text-slate-500 capitalize">
                            {s.schoolLevel} &middot; {s.overallAssessmentStatus}
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 text-right">{s.enrolledTotal}</td>
                        <td className="px-3 py-2.5"><CoveragePill cell={s.test1} /></td>
                        <td className="px-3 py-2.5"><CoveragePill cell={s.test2} /></td>
                        <td className="px-3 py-2.5"><CoveragePill cell={s.endOfTerm} /></td>
                        <td className="px-3 py-2.5 text-right">
                          {s.absentM} / {s.absentF} / <strong>{s.absentEntries}</strong>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-slate-700">
                          <span className="text-[#e60000]">{s.boysAbsentRate}%</span> /{' '}
                          <span className="text-[#0e4f68]">{s.girlsAbsentRate}%</span>
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-bold ${
                            s.highAbsenteeismFlag ? 'text-rose-700' : 'text-slate-700'
                          }`}
                        >
                          {s.absentRate}%
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-slate-600 max-w-[220px]">
                          {missingList.length > 0 ? missingList.join('; ') : 'All Covered'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Auto-Recommended Follow-Ups */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>
                    Suggested School Follow-Ups ({data.recommendations.length})
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Automatically flagged from missing tests, high absenteeism, and low subject
                  scores
                </p>
              </div>
            </div>

            {data.recommendations.length === 0 ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>All district schools meet assessment and attendance thresholds.</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {data.recommendations.map((rec, idx) => (
                  <div
                    key={`${rec.schoolId}-${rec.category}-${idx}`}
                    className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 max-w-2xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            rec.priority === 'critical'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {rec.priority}
                        </span>
                        <span className="font-bold text-slate-900 text-xs">{rec.schoolName}</span>
                        <span className="text-xs text-[#1e3a8a] font-semibold">
                          &middot; {rec.subjectOrGrade}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{rec.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dispatchFollowup(rec)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Follow-Up</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CoveragePill({ cell }: { cell: CoverageCell }) {
  const cls =
    cell.status === 'Administered'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : cell.status === 'Partial'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-red-50 text-red-700 border-red-200';
  return (
    <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${cls}`}>
      {cell.status} ({cell.completionRate}%)
    </span>
  );
}
