import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownUp,
  Building2,
  Download,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, TERMS } from '../../lib/grading.ts';
import { PeoDistrictComparisonItem } from '../../types/edulincore.ts';

interface DistrictDetail {
  district: string;
  debsOfficer: {
    fullName: string;
    email: string;
    phoneNumber: string;
  } | null;
  league: PeoDistrictComparisonItem | null;
  schools: Array<{
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    schoolLevel: string;
    isSuspended: number;
    enrolledTotal: number;
    satEntries: number;
    absentRate: number;
    malePassRate: number;
    femalePassRate: number;
    overallPassRate: number;
    qualityPassRate: number;
    meanScore: number;
    overallAssessmentStatus: string;
    poorSubjectsCount: number;
  }>;
  weakestSubjects: Array<{
    subjectName: string;
    shortName: string;
    sat: number;
    passRate: number;
    meanScore: number;
  }>;
}

interface PeoDistrictsResponse {
  effectiveProvince: string;
  districts: string[];
  selectedDistrict: string;
  filterOptions: {
    years: string[];
    grades: string[];
  };
  districtLeague: PeoDistrictComparisonItem[];
  districtDetails: DistrictDetail[];
}

function DistrictGroupedBarChart({ data }: { data: PeoDistrictComparisonItem[] }) {
  if (data.length === 0) return null;

  const w = 680;
  const h = 240;
  const padL = 44;
  const padR = 16;
  const padT = 22;
  const padB = 40;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const groupW = plotW / Math.max(1, data.length);
  const barW = Math.min(26, Math.max(14, (groupW * 0.65) / 3));

  const yPos = (pct: number) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
        <span>District Performance Benchmark (%)</span>
        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#1e3a8a]" />
            <span>Overall Pass %</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-teal-600" />
            <span>Quality Pass %</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
            <span>Mean Score %</span>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Provincial District Performance Comparison Chart"
        className="w-full h-auto max-h-[260px] overflow-visible"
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

        {data.map((d, idx) => {
          const centerX = padL + idx * groupW + groupW / 2;
          const totalW = barW * 3 + 10;
          const startX = centerX - totalW / 2;

          const bars = [
            { label: 'Overall Pass', val: d.overallPassRate, color: '#1e3a8a' },
            { label: 'Quality Pass', val: d.qualityPassRate, color: '#0d9488' },
            { label: 'Mean Score', val: d.meanScore, color: '#f59e0b' },
          ];

          return (
            <g key={d.district}>
              {bars.map((b, bIdx) => {
                const x = startX + bIdx * (barW + 5);
                const y = yPos(b.val);
                const barH = Math.max(2, padT + plotH - y);
                return (
                  <g key={b.label}>
                    <rect x={x} y={y} width={barW} height={barH} rx={3} fill={b.color}>
                      <title>{`${d.district} ${b.label}: ${b.val}%`}</title>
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
                y={h - 14}
                textAnchor="middle"
                className="fill-slate-800 text-[11px] font-bold"
              >
                {d.district} ({d.schoolsCount} sch)
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface PeoDistrictsComparisonPageProps {
  onIssueDirective?: (district: string) => void;
}

export function PeoDistrictsComparisonPage({ onIssueDirective }: PeoDistrictsComparisonPageProps) {
  const { idToken } = useAuth();
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState('Consolidated');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [sortBy, setSortBy] = useState<'overallPassRate' | 'meanScore' | 'absentRate' | 'enrolledTotal'>(
    'overallPassRate'
  );
  const [sortAsc, setSortAsc] = useState(false);

  const [data, setData] = useState<PeoDistrictsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        academicYear: year,
        term,
        assessmentType,
      });
      if (selectedDistrict) qs.set('district', selectedDistrict);
      const res = await apiRequest<PeoDistrictsResponse>(`/api/peo/districts?${qs.toString()}`, {
        token: idToken,
      });
      setData(res);
      if (!selectedDistrict && res.selectedDistrict) {
        setSelectedDistrict(res.selectedDistrict);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load provincial district comparison.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, assessmentType, selectedDistrict]);

  useEffect(() => {
    load();
  }, [load]);

  const sortedLeague = [...(data?.districtLeague || [])].sort((a, b) => {
    const diff = a[sortBy] - b[sortBy];
    return sortAsc ? diff : -diff;
  });

  const activeDetail =
    data?.districtDetails.find((d) => d.district === selectedDistrict) ||
    data?.districtDetails[0] ||
    null;

  const exportCsv = () => {
    if (!sortedLeague.length) return;
    const headers = [
      'Rank',
      'District',
      'Schools',
      'Active Schools',
      'Enrolled Total',
      'Boys Pass %',
      'Girls Pass %',
      'Gender Parity Gap (pp)',
      'Overall Pass %',
      'Quality Pass %',
      'Mean Score %',
      'Absent %',
      'Exam Completion %',
      'Priority Level',
    ];
    const rows = sortedLeague.map((d) =>
      [
        d.rank,
        `"${d.district.replace(/"/g, '""')}"`,
        d.schoolsCount,
        d.activeSchoolsCount,
        d.enrolledTotal,
        d.boysPassRate,
        d.girlsPassRate,
        d.genderParityGap,
        d.overallPassRate,
        d.qualityPassRate,
        d.meanScore,
        d.absentRate,
        d.assessmentCompletionRate,
        `"${d.priorityLevel}"`,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `peo-district-comparison-${year}-${term.replace(/\s+/g, '')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(col);
      setSortAsc(col === 'absentRate');
    }
  };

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
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#1e3a8a]">
            District Comparison Matrix &amp; Drill-Down
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Compare all DEBS jurisdictions across {data?.effectiveProvince || 'your'} Province to
            prioritize policy supervision and resource allocation.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-end gap-2.5">
          <div>
            <label htmlFor="peo-dist-year" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Academic Year
            </label>
            <select
              id="peo-dist-year"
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
            <label htmlFor="peo-dist-term" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Term
            </label>
            <select
              id="peo-dist-term"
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
            <label htmlFor="peo-dist-assess" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Assessment
            </label>
            <select
              id="peo-dist-assess"
              value={assessmentType}
              onChange={(e) => setAssessmentType(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
            >
              <option value="Consolidated">Consolidated Term Average</option>
              {ASSESSMENT_TYPES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            disabled={!sortedLeague.length}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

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

      {/* District Chart */}
      {sortedLeague.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <DistrictGroupedBarChart data={sortedLeague} />
        </div>
      )}

      {/* Sortable League Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-slate-900 text-sm">
            District Policy Standing League Table ({sortedLeague.length} Districts)
          </h2>
          <span className="text-xs text-slate-500">Click any district row to inspect schools</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">Rank</th>
                <th className="px-3 py-2.5">District</th>
                <th className="px-3 py-2.5 text-right">Schools</th>
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('enrolledTotal')}
                    className="inline-flex items-center gap-1 hover:text-[#1e3a8a] cursor-pointer"
                  >
                    <span>Enrolled</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">Boys Pass %</th>
                <th className="px-3 py-2.5 text-right">Girls Pass %</th>
                <th className="px-3 py-2.5 text-right">Gender Gap</th>
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('overallPassRate')}
                    className="inline-flex items-center gap-1 hover:text-[#1e3a8a] cursor-pointer"
                  >
                    <span>Overall Pass %</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">Quality %</th>
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('meanScore')}
                    className="inline-flex items-center gap-1 hover:text-[#1e3a8a] cursor-pointer"
                  >
                    <span>Mean %</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('absentRate')}
                    className="inline-flex items-center gap-1 hover:text-[#1e3a8a] cursor-pointer"
                  >
                    <span>Absent %</span>
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">Completion</th>
                <th className="px-3 py-2.5">Policy Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedLeague.map((d) => {
                const isSelected = activeDetail?.district === d.district;
                const statusColor =
                  d.priorityLevel === 'Strong'
                    ? 'text-emerald-700'
                    : d.priorityLevel === 'Priority Intervention'
                    ? 'text-red-700'
                    : 'text-amber-700';
                const dotColor =
                  d.priorityLevel === 'Strong'
                    ? 'bg-emerald-600'
                    : d.priorityLevel === 'Priority Intervention'
                    ? 'bg-red-600'
                    : 'bg-amber-600';

                return (
                  <tr
                    key={d.district}
                    onClick={() => setSelectedDistrict(d.district)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-3 py-2.5 font-bold text-slate-600">#{d.rank}</td>
                    <td className="px-3 py-2.5 font-extrabold text-[#1e3a8a]">{d.district}</td>
                    <td className="px-3 py-2.5 text-right">
                      {d.schoolsCount}
                      {d.suspendedSchoolsCount > 0 ? ` (${d.suspendedSchoolsCount} susp)` : ''}
                    </td>
                    <td className="px-3 py-2.5 text-right">{d.enrolledTotal}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-blue-800">
                      {d.boysPassRate}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                      {d.girlsPassRate}%
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {d.genderParityGap > 0
                        ? `Girls +${d.genderParityGap} pp`
                        : d.genderParityGap < 0
                        ? `Boys +${Math.abs(d.genderParityGap)} pp`
                        : '0 pp'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                      {d.overallPassRate}%
                    </td>
                    <td className="px-3 py-2.5 text-right">{d.qualityPassRate}%</td>
                    <td className="px-3 py-2.5 text-right font-semibold">{d.meanScore}%</td>
                    <td className="px-3 py-2.5 text-right text-rose-700 font-semibold">
                      {d.absentRate}%
                    </td>
                    <td className="px-3 py-2.5 text-right">{d.assessmentCompletionRate}%</td>
                    <td className={`px-3 py-2.5 font-bold ${statusColor}`}>
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                        <span>{d.priorityLevel}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
              {sortedLeague.length === 0 && (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-slate-500">
                    No district performance records found for {term} {year}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive District Drill-Down */}
      {activeDetail && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <Building2 className="w-4 h-4" />
                <span>District Jurisdiction Drill-Down</span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                {activeDetail.district} District Office
              </h2>
              {activeDetail.debsOfficer ? (
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      DEBS:{' '}
                      <span className="uppercase">{activeDetail.debsOfficer.fullName}</span>
                    </span>
                  </span>
                  <span>&middot; {activeDetail.debsOfficer.email}</span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>{activeDetail.debsOfficer.phoneNumber}</span>
                  </span>
                </div>
              ) : (
                <p className="text-xs text-amber-700 mt-1">
                  No active DEBS officer account assigned to this district yet.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="peo-drill-select" className="sr-only">
                Select District to Inspect
              </label>
              <select
                id="peo-drill-select"
                value={activeDetail.district}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
              >
                {data?.districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>

              {onIssueDirective && (
                <button
                  type="button"
                  onClick={() => onIssueDirective(activeDetail.district)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Issue Directive to {activeDetail.district}</span>
                </button>
              )}
            </div>
          </div>

          {/* Weakest Subjects in Selected District */}
          {activeDetail.weakestSubjects.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                Subjects Requiring District Attention
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {activeDetail.weakestSubjects.map((sub) => (
                  <div
                    key={sub.subjectName}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50 tabular-nums"
                  >
                    <div className="text-xs font-bold text-slate-900 truncate">{sub.subjectName}</div>
                    <div className="flex items-center justify-between mt-1.5 text-xs">
                      <span
                        className={`font-extrabold ${
                          sub.passRate < 50 ? 'text-red-700' : 'text-[#1e3a8a]'
                        }`}
                      >
                        Pass {sub.passRate}%
                      </span>
                      <span className="text-slate-600">Mean {sub.meanScore}%</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{sub.sat} candidate entries</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Schools inside District */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left tabular-nums">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2.5">School Name</th>
                  <th className="px-3 py-2.5">Level</th>
                  <th className="px-3 py-2.5 text-right">Enrolled</th>
                  <th className="px-3 py-2.5 text-right">Boys Pass %</th>
                  <th className="px-3 py-2.5 text-right">Girls Pass %</th>
                  <th className="px-3 py-2.5 text-right">Overall Pass %</th>
                  <th className="px-3 py-2.5 text-right">Mean %</th>
                  <th className="px-3 py-2.5 text-right">Absent %</th>
                  <th className="px-3 py-2.5">Exam Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeDetail.schools.map((s) => (
                  <tr key={s.schoolId} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-bold text-slate-900">
                      {s.schoolName}
                      {s.isSuspended === 1 && (
                        <span className="ml-2 text-xs font-semibold text-red-700">
                          &middot; Suspended
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 capitalize">{s.schoolLevel}</td>
                    <td className="px-3 py-2.5 text-right">{s.enrolledTotal}</td>
                    <td className="px-3 py-2.5 text-right text-blue-800 font-semibold">
                      {s.malePassRate}%
                    </td>
                    <td className="px-3 py-2.5 text-right text-emerald-700 font-semibold">
                      {s.femalePassRate}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-extrabold text-[#1e3a8a]">
                      {s.overallPassRate}%
                    </td>
                    <td className="px-3 py-2.5 text-right">{s.meanScore}%</td>
                    <td className="px-3 py-2.5 text-right text-rose-700">{s.absentRate}%</td>
                    <td className="px-3 py-2.5">{s.overallAssessmentStatus}</td>
                  </tr>
                ))}
                {activeDetail.schools.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                      No schools registered in {activeDetail.district}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
