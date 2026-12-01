import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  History,
  LayoutDashboard,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { ResultComparisonAnalyticsSection } from '../../components/ResultComparisonAnalyticsSection.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession } from '../../types/edulincore.ts';
import { DistrictAdminDirectoryPanel } from './DistrictAdminDirectoryPanel.tsx';
import { DistrictAdminLeadershipPanel } from './DistrictAdminLeadershipPanel.tsx';
import { DistrictAdminSchoolsPanel } from './DistrictAdminSchoolsPanel.tsx';

interface DistrictAdminDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface ReadinessItem {
  schoolId: number;
  schoolName: string;
  schoolCode: string | null;
  schoolLevel: string;
  isSuspended: number;
  complianceStatus: string;
  complianceNotes: string | null;
  recommendedStatus: 'compliant' | 'warning' | 'non_compliant';
  headteachersCount: number;
  schoolItCount: number;
  teachersCount: number;
  studentsCount: number;
  subjectsCount: number;
  pendingResetsCount: number;
  gradeSetupDone: boolean;
  issues: Array<{ severity: 'critical' | 'warning'; area: string; message: string }>;
}

interface DistrictDashboardResponse {
  officer: {
    id: number;
    fullName: string;
    email: string;
    district: string;
    province: string | null;
    officeTitle: string;
    isDemo: boolean;
  };
  stats: {
    totalSchools: number;
    activeSchools: number;
    suspendedSchools: number;
    nonCompliantSchools: number;
    warningSchools: number;
    debsCount: number;
    headteachersCount: number;
    schoolItCount: number;
    teachersCount: number;
    studentsCount: number;
    parentsCount: number;
    pendingResets: number;
  };
  readinessSummary: ReadinessItem[];
  recentLogs: Array<{
    id: number;
    adminName: string;
    action: string;
    targetName: string | null;
    details: string | null;
    createdAt: string;
  }>;
}

export function DistrictAdminDashboardPage({
  session,
  onLogout,
}: DistrictAdminDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<DistrictDashboardResponse | null>(null);
  const [checks, setChecks] = useState<ReadinessItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningChecks, setRunningChecks] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const [dash, comp] = await Promise.all([
        apiRequest<DistrictDashboardResponse>('/api/district-admin/dashboard', { token: idToken }),
        apiRequest<{ checks: ReadinessItem[] }>('/api/district-admin/compliance', {
          token: idToken,
        }),
      ]);
      setData(dash);
      setChecks(comp.checks || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load District System Admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const runReadinessChecks = async () => {
    setRunningChecks(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ checks: ReadinessItem[] }>(
        '/api/district-admin/compliance/run',
        { method: 'POST', token: idToken, body: {} }
      );
      setChecks(res.checks || []);
      setMsg(`Readiness checks completed for ${res.checks?.length ?? 0} district school(s).`);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to run district readiness check.');
    } finally {
      setRunningChecks(false);
    }
  };

  const districtLabel = data?.officer.district || session.district || 'District';

  return (
    <PortalShell
      session={session}
      portalLabel={`${districtLabel} · District System Admin`}
      navItems={[
        { id: 'overview', label: 'District Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'analytics', label: 'Result Analysis', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'schools', label: 'District Schools', icon: <Building2 className="w-4 h-4" /> },
        {
          id: 'compliance',
          label: 'Readiness Checks',
          icon: <ShieldAlert className="w-4 h-4" />,
        },
        {
          id: 'leadership',
          label: 'DEBS & School Leaders',
          icon: <UserCog className="w-4 h-4" />,
        },
        { id: 'directory', label: 'Users, Resets & Audit', icon: <Users className="w-4 h-4" /> },
      ]}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
    >
      <AlertBanner
        visible={Boolean(err)}
        className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-xs text-red-700"
      >
        <span>{err}</span>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-semibold cursor-pointer"
        >
          Retry
        </button>
      </AlertBanner>
      <AlertBanner
        visible={Boolean(msg)}
        className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
      >
        {msg}
      </AlertBanner>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
                {districtLabel} District System Administration
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Technical &amp; administrative governance scoped strictly to {districtLabel}{' '}
                District schools, DEBS officers, and school staff accounts.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('schools')}
                className="px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                Manage District Schools &rarr;
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('leadership')}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                DEBS &amp; Leaders
              </button>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                aria-label="Refresh district admin overview"
                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <StaggerGroup className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            {[
              {
                label: 'Active Schools',
                val: data?.stats.activeSchools ?? 0,
                tone: 'text-[#1e3a8a]',
                tab: 'schools',
              },
              {
                label: 'Suspended Schools',
                val: data?.stats.suspendedSchools ?? 0,
                tone: 'text-red-700',
                tab: 'schools',
              },
              {
                label: 'Readiness Alerts',
                val: (data?.stats.nonCompliantSchools ?? 0) + (data?.stats.warningSchools ?? 0),
                tone: 'text-amber-700',
                tab: 'compliance',
              },
              {
                label: 'DEBS Officers',
                val: data?.stats.debsCount ?? 0,
                tone: 'text-[#1e3a8a]',
                tab: 'leadership',
              },
              {
                label: 'Headteachers / School IT',
                val: `${data?.stats.headteachersCount ?? 0} / ${data?.stats.schoolItCount ?? 0}`,
                tone: 'text-slate-900',
                tab: 'leadership',
              },
              {
                label: 'Teachers / Parents',
                val: `${data?.stats.teachersCount ?? 0} / ${data?.stats.parentsCount ?? 0}`,
                tone: 'text-slate-900',
                tab: 'directory',
              },
              {
                label: 'District Students',
                val: data?.stats.studentsCount ?? 0,
                tone: 'text-[#1e3a8a]',
                tab: 'analytics',
              },
              {
                label: 'Pending Resets',
                val: data?.stats.pendingResets ?? 0,
                tone: 'text-amber-700',
                tab: 'directory',
              },
            ].map((kpi) => (
              <StaggerItem key={kpi.label}>
                <button
                  type="button"
                  onClick={() => setActiveTab(kpi.tab)}
                  className="edulin-interactive w-full text-left h-full bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-4 cursor-pointer"
                >
                  <div className="text-[11px] font-bold uppercase text-slate-500">{kpi.label}</div>
                  <div className={`text-xl font-extrabold mt-1 ${kpi.tone}`}>{kpi.val}</div>
                </button>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                  <ShieldAlert className="w-4 h-4 text-[#1e3a8a]" />
                  <span>District School Setup Readiness</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('compliance')}
                  className="text-xs font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Full Checks &rarr;
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {(data?.readinessSummary || []).map((item) => (
                  <div key={item.schoolId} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{item.schoolName}</div>
                      <div className="text-[11px] text-slate-500">
                        HT: {item.headteachersCount} · IT: {item.schoolItCount} · Subjects:{' '}
                        {item.subjectsCount} · Setup: {item.gradeSetupDone ? 'Ready' : 'Pending'}
                      </div>
                    </div>
                    <span
                      className={`font-bold shrink-0 ${
                        item.recommendedStatus === 'compliant'
                          ? 'text-emerald-700'
                          : item.recommendedStatus === 'warning'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {item.recommendedStatus === 'compliant'
                        ? 'Ready'
                        : item.recommendedStatus === 'warning'
                        ? 'Warning'
                        : 'Incomplete'}
                    </span>
                  </div>
                ))}
                {(!data?.readinessSummary || data.readinessSummary.length === 0) && (
                  <div className="text-center py-6 text-xs text-slate-500">
                    No schools registered in {districtLabel} District yet.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                  <History className="w-4 h-4 text-[#1e3a8a]" />
                  <span>Recent District Admin Actions</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('directory')}
                  className="text-xs font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Audit Log &rarr;
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {(data?.recentLogs || []).map((log) => (
                  <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900">
                        {log.action}
                        {log.targetName && (
                          <span className="font-normal text-slate-600"> — {log.targetName}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        By {log.adminName}
                        {log.details ? ` · ${log.details}` : ''}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap tabular-nums">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
                {(!data?.recentLogs || data.recentLogs.length === 0) && (
                  <div className="text-center py-6 text-xs text-slate-500">
                    District administrative actions will appear here automatically.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <ResultComparisonAnalyticsSection
          endpoint="/api/district-admin/analytics/comparison"
          title={`${districtLabel} District Year & Term-by-Gender Result Analysis`}
          subtitle="Compare 2025–2026 academic trajectories and Term 1–3 gender outcomes across schools in your district."
        />
      )}

      {activeTab === 'schools' && <DistrictAdminSchoolsPanel onChanged={load} />}

      {activeTab === 'compliance' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold text-[#1e3a8a]">
                {districtLabel} Readiness &amp; Compliance Checks
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit school leadership coverage, Senior/Assistant IT setup, curriculum readiness,
                and pending password resets across {districtLabel} District.
              </p>
            </div>
            <button
              type="button"
              disabled={runningChecks}
              onClick={runReadinessChecks}
              className="px-4 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{runningChecks ? 'Running Audit...' : 'Run District Readiness Check'}</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="divide-y divide-slate-100">
              {checks.map((c) => (
                <div key={c.schoolId} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {c.schoolName}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          · {c.schoolLevel} · Code {c.schoolCode || '—'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        Headteachers: {c.headteachersCount} · School IT: {c.schoolItCount} ·
                        Teachers: {c.teachersCount} · Students: {c.studentsCount} · Subjects:{' '}
                        {c.subjectsCount}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        c.recommendedStatus === 'compliant'
                          ? 'text-emerald-700'
                          : c.recommendedStatus === 'warning'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {c.recommendedStatus === 'compliant'
                        ? 'Compliant'
                        : c.recommendedStatus === 'warning'
                        ? 'Needs Attention'
                        : 'Non-Compliant'}
                    </span>
                  </div>
                  {c.issues.length > 0 && (
                    <ul className="text-xs text-slate-700 space-y-1 pt-1">
                      {c.issues.map((iss, idx) => (
                        <li key={idx}>
                          <strong
                            className={
                              iss.severity === 'critical' ? 'text-red-700' : 'text-amber-700'
                            }
                          >
                            {iss.area}:
                          </strong>{' '}
                          {iss.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              {checks.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500">
                  No schools found in {districtLabel} District.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'leadership' && <DistrictAdminLeadershipPanel onChanged={load} />}
      {activeTab === 'directory' && <DistrictAdminDirectoryPanel onChanged={load} />}
    </PortalShell>
  );
}
