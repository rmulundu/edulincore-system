import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { TERMS } from '../../lib/grading.ts';

interface ComplianceSchoolRow {
  schoolId: number;
  schoolName: string;
  schoolCode: string | null;
  district: string;
  schoolLevel: string;
  isSuspended: boolean;
  gradeSetupDone: boolean;
  complianceStatus: string;
  enrolledM: number;
  enrolledF: number;
  absentM: number;
  absentF: number;
  absentRate: number;
  overallAssessmentStatus: string;
  test1Completion: number;
  test2Completion: number;
  eotCompletion: number;
}

interface PeoComplianceResponse {
  effectiveProvince: string;
  districts: string[];
  filterOptions: { years: string[] };
  summary: {
    totalSchools: number;
    administeredCount: number;
    partialCount: number;
    notAdministeredCount: number;
    setupCompleteCount: number;
    suspendedCount: number;
  };
  schools: ComplianceSchoolRow[];
}

function CompletionBar({ pct }: { pct: number }) {
  const color = pct >= 85 ? 'bg-emerald-600' : pct >= 40 ? 'bg-amber-500' : 'bg-rose-600';
  return (
    <div className="flex items-center gap-2 min-w-[90px]">
      <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <span className="text-[11px] font-semibold text-slate-700 w-9 text-right">{pct}%</span>
    </div>
  );
}

interface PeoPolicyCompliancePageProps {
  onIssueDirective?: (prefill: {
    district?: string;
    schoolId?: number;
    title: string;
    category: string;
    directiveText: string;
  }) => void;
}

export function PeoPolicyCompliancePage({ onIssueDirective }: PeoPolicyCompliancePageProps) {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [district, setDistrict] = useState('');

  const [data, setData] = useState<PeoComplianceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ academicYear: year, term });
      if (district) qs.set('district', district);
      const res = await apiRequest<PeoComplianceResponse>(`/api/peo/compliance?${qs.toString()}`, {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load policy & exam compliance audit.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, district]);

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
            Policy Implementation &amp; Exam Administration Audit
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Verify school grading setup compliance, Test 1 / Test 2 / End of Term assessment
            completion, and boys vs girls absenteeism hotspots across{' '}
            {data?.effectiveProvince || 'the province'}.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="peo-comp-dist" className="block text-[11px] font-semibold text-slate-600 mb-1">
              District
            </label>
            <select
              id="peo-comp-dist"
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
            <label htmlFor="peo-comp-year" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Year
            </label>
            <select
              id="peo-comp-year"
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
            <label htmlFor="peo-comp-term" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Term
            </label>
            <select
              id="peo-comp-term"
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

      {/* Summary Grid */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 tabular-nums">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold text-slate-500">Administered</div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1">
              {data.summary.administeredCount}
            </div>
            <div className="text-[11px] text-slate-500">of {data.summary.totalSchools} schools</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold text-slate-500">Partial Submission</div>
            <div className="text-2xl font-extrabold text-amber-700 mt-1">
              {data.summary.partialCount}
            </div>
            <div className="text-[11px] text-slate-500">Needs follow-up</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold text-slate-500">Not Administered</div>
            <div className="text-2xl font-extrabold text-red-700 mt-1">
              {data.summary.notAdministeredCount}
            </div>
            <div className="text-[11px] text-slate-500">Zero exam entries</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold text-slate-500">Setup Complete</div>
            <div className="text-2xl font-extrabold text-[#1e3a8a] mt-1">
              {data.summary.setupCompleteCount}
            </div>
            <div className="text-[11px] text-slate-500">Grades &amp; subjects ready</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold text-slate-500">Suspended Campuses</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {data.summary.suspendedCount}
            </div>
            <div className="text-[11px] text-slate-500">Account holds</div>
          </div>
        </div>
      )}

      {/* Compliance & Assessment Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-[#1e3a8a]" />
          <h2 className="font-bold text-slate-900 text-sm">
            School Assessment Completion &amp; Absenteeism Audit ({term} {year})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">School</th>
                <th className="px-3 py-2.5">District</th>
                <th className="px-3 py-2.5">Compliance</th>
                <th className="px-3 py-2.5">Test 1</th>
                <th className="px-3 py-2.5">Test 2</th>
                <th className="px-3 py-2.5">End of Term</th>
                <th className="px-3 py-2.5 text-right">Absent (M / F)</th>
                <th className="px-3 py-2.5 text-right">Absent %</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.schools || []).map((s) => (
                <tr key={s.schoolId} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-bold text-slate-900">
                    {s.schoolName}
                    {s.isSuspended && (
                      <span className="ml-2 text-red-700 font-semibold">&middot; Suspended</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">{s.district}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`font-semibold ${
                        s.overallAssessmentStatus === 'Administered'
                          ? 'text-emerald-700'
                          : s.overallAssessmentStatus === 'Partial'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {s.overallAssessmentStatus}
                    </span>
                    <div className="text-[11px] text-slate-500">
                      {s.gradeSetupDone ? 'Setup Ready' : 'Setup Pending'}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <CompletionBar pct={s.test1Completion} />
                  </td>
                  <td className="px-3 py-2.5">
                    <CompletionBar pct={s.test2Completion} />
                  </td>
                  <td className="px-3 py-2.5">
                    <CompletionBar pct={s.eotCompletion} />
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600">
                    {s.absentM} / {s.absentF}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-bold ${
                      s.absentRate >= 10 ? 'text-red-700' : 'text-slate-700'
                    }`}
                  >
                    {s.absentRate}%
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {onIssueDirective && (s.overallAssessmentStatus !== 'Administered' || s.absentRate >= 10) && (
                      <button
                        type="button"
                        onClick={() =>
                          onIssueDirective({
                            district: s.district,
                            schoolId: s.schoolId,
                            category: 'exam_compliance',
                            title: `Assessment & Attendance Compliance — ${s.schoolName}`,
                            directiveText: `PEO compliance check for ${term} ${year} recorded status "${s.overallAssessmentStatus}" (Test 1: ${s.test1Completion}%, Test 2: ${s.test2Completion}%, End of Term: ${s.eotCompletion}%) and absenteeism at ${s.absentRate}% at ${s.schoolName}. Ensure all assessment marks are uploaded and absenteeism follow-up is logged.`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#1e3a8a] text-[#1e3a8a] hover:bg-blue-50 font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <ShieldAlert className="w-3 h-3" />
                        <span>Directive</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {(!data?.schools || data.schools.length === 0) && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    No schools found matching the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
