import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { TERMS } from '../../lib/grading.ts';

interface SchoolsResponse {
  effectiveDistrict: string;
  filters: { years: string[] };
  summary: {
    totalLinked: number;
    activeCount: number;
    suspendedCount: number;
    setupCompleteCount: number;
  };
  schools: Array<{
    id: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    district: string | null;
    province: string | null;
    isSuspended: number;
    complianceStatus: string;
    gradeSetupDone: boolean;
    enrolledM: number;
    enrolledF: number;
    enrolledTotal: number;
    teachersCount: number;
    subjectsConfiguredCount: number;
    overallAssessmentStatus: string;
    overallPassRate: number;
    absentRate: number;
  }>;
}

export function DebsSchoolsRegistryPage() {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [data, setData] = useState<SchoolsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ academicYear: year, term });
      const res = await apiRequest<SchoolsResponse>(
        `/api/debs/schools?${params.toString()}`,
        { token: idToken }
      );
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load linked schools.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.schools || []).filter((s) => {
      if (statusFilter === 'active' && s.isSuspended === 1) return false;
      if (statusFilter === 'suspended' && s.isSuspended === 0) return false;
      if (!q) return true;
      return (
        s.schoolName.toLowerCase().includes(q) ||
        (s.schoolCode || '').toLowerCase().includes(q) ||
        (s.district || '').toLowerCase().includes(q)
      );
    });
  }, [data, query, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            District Schools ({data?.summary.totalLinked ?? 0})
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View all schools in {data?.effectiveDistrict || 'District'}, including staffing,
            subjects set up, and account status.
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

      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Schools Linked', val: data.summary.totalLinked, cls: 'text-[#1e3a8a]' },
            { label: 'Active Institutions', val: data.summary.activeCount, cls: 'text-emerald-700' },
            { label: 'Suspended Institutions', val: data.summary.suspendedCount, cls: 'text-red-700' },
            { label: 'Grade Setup Complete', val: data.summary.setupCompleteCount, cls: 'text-blue-700' },
          ].map((k) => (
            <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <div className="text-[11px] font-bold uppercase text-slate-500">{k.label}</div>
              <div className={`text-3xl font-extrabold tabular-nums mt-1 ${k.cls}`}>{k.val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#1e3a8a]" />
            <span>District Institutions ({filtered.length})</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search school or code..."
                className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-48"
              />
            </div>
          </div>
        </div>

        {loading && !data ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading linked schools...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <th className="text-left px-3 py-2.5">School Name</th>
                  <th className="text-left px-3 py-2.5">Code / Level</th>
                  <th className="text-left px-3 py-2.5">District</th>
                  <th className="text-right px-2.5 py-2.5">Enrolled (M/F)</th>
                  <th className="text-right px-2.5 py-2.5">Teachers</th>
                  <th className="text-right px-2.5 py-2.5">Subjects</th>
                  <th className="text-left px-3 py-2.5">Assessments</th>
                  <th className="text-right px-2.5 py-2.5">Pass %</th>
                  <th className="text-left px-3 py-2.5">System Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-bold text-slate-900">{s.schoolName}</td>
                    <td className="px-3 py-2.5 capitalize">
                      {s.schoolCode || '—'} &middot; {s.schoolLevel}
                    </td>
                    <td className="px-3 py-2.5">{s.district || '—'}</td>
                    <td className="px-2.5 py-2.5 text-right">
                      {s.enrolledTotal} ({s.enrolledM}/{s.enrolledF})
                    </td>
                    <td className="px-2.5 py-2.5 text-right">{s.teachersCount}</td>
                    <td className="px-2.5 py-2.5 text-right">{s.subjectsConfiguredCount}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          s.overallAssessmentStatus === 'Administered'
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.overallAssessmentStatus === 'Partial'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {s.overallAssessmentStatus}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-bold text-[#1e3a8a]">
                      {s.overallPassRate}%
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          s.isSuspended === 1
                            ? 'bg-red-100 text-red-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {s.isSuspended === 1 ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      No linked schools match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
