import { useCallback, useEffect, useState } from 'react';
import { Building2, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { TERMS } from '../../lib/grading.ts';

interface PeoRegistrySchool {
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
  meanScore: number;
  absentRate: number;
}

interface PeoSchoolsResponse {
  effectiveProvince: string;
  districts: string[];
  schools: PeoRegistrySchool[];
}

export function PeoSchoolsRegistryPage() {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [district, setDistrict] = useState('');
  const [schoolLevel, setSchoolLevel] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');

  const [data, setData] = useState<PeoSchoolsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ academicYear: year, term });
      if (district) qs.set('district', district);
      if (schoolLevel) qs.set('schoolLevel', schoolLevel);
      if (status) qs.set('status', status);
      const res = await apiRequest<PeoSchoolsResponse>(`/api/peo/schools?${qs.toString()}`, {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load provincial schools registry.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, district, schoolLevel, status]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = (data?.schools || []).filter((s) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      s.schoolName.toLowerCase().includes(q) ||
      (s.schoolCode || '').toLowerCase().includes(q) ||
      (s.district || '').toLowerCase().includes(q)
    );
  });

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
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#1e3a8a]">
              Provincial Schools Registry
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Directory and academic standing of all schools operating in{' '}
              {data?.effectiveProvince || 'your'} Province.
            </p>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label htmlFor="peo-reg-search" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Search School or Code
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                id="peo-reg-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="School name, code, district..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="peo-reg-dist" className="block text-[11px] font-semibold text-slate-600 mb-1">
              District
            </label>
            <select
              id="peo-reg-dist"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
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
            <label htmlFor="peo-reg-level" className="block text-[11px] font-semibold text-slate-600 mb-1">
              School Level
            </label>
            <select
              id="peo-reg-level"
              value={schoolLevel}
              onChange={(e) => setSchoolLevel(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="">All Levels</option>
              <option value="primary">Primary</option>
              <option value="secondary">Secondary</option>
              <option value="combined">Combined</option>
            </select>
          </div>

          <div>
            <label htmlFor="peo-reg-status" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Account Status
            </label>
            <select
              id="peo-reg-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="peo-reg-year" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Year
              </label>
              <select
                id="peo-reg-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>
            </div>
            <div>
              <label htmlFor="peo-reg-term" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Term
              </label>
              <select
                id="peo-reg-term"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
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

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#1e3a8a]" />
          <h2 className="font-bold text-slate-900 text-sm">
            Registered Campuses ({filtered.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">School</th>
                <th className="px-3 py-2.5">District</th>
                <th className="px-3 py-2.5">Level</th>
                <th className="px-3 py-2.5 text-right">Learners (M / F)</th>
                <th className="px-3 py-2.5 text-right">Teachers</th>
                <th className="px-3 py-2.5 text-right">Subjects</th>
                <th className="px-3 py-2.5 text-right">Pass %</th>
                <th className="px-3 py-2.5 text-right">Mean %</th>
                <th className="px-3 py-2.5 text-right">Absent %</th>
                <th className="px-3 py-2.5">Standing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5">
                    <div className="font-bold text-slate-900">{s.schoolName}</div>
                    <div className="text-[11px] text-slate-500">{s.schoolCode || 'No EMIS Code'}</div>
                  </td>
                  <td className="px-3 py-2.5">{s.district || 'Unassigned'}</td>
                  <td className="px-3 py-2.5 capitalize">{s.schoolLevel}</td>
                  <td className="px-3 py-2.5 text-right">
                    {s.enrolledTotal} ({s.enrolledM}/{s.enrolledF})
                  </td>
                  <td className="px-3 py-2.5 text-right">{s.teachersCount}</td>
                  <td className="px-3 py-2.5 text-right">{s.subjectsConfiguredCount}</td>
                  <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                    {s.overallPassRate}%
                  </td>
                  <td className="px-3 py-2.5 text-right">{s.meanScore}%</td>
                  <td className="px-3 py-2.5 text-right text-rose-700">{s.absentRate}%</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`font-semibold ${
                        s.isSuspended === 1
                          ? 'text-red-700'
                          : s.gradeSetupDone
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {s.isSuspended === 1
                        ? 'Suspended'
                        : s.overallAssessmentStatus}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                    No schools match your filter criteria.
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
