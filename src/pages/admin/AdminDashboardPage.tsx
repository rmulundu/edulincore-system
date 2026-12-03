import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  History,
  LayoutDashboard,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { SuperAdminSetupPanel } from '../../components/SuperAdminSetupPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession } from '../../types/edulincore.ts';
import { AdminAnalyticsPage } from './AdminAnalyticsPage.tsx';
import { AdminComplianceChecksPage } from './AdminComplianceChecksPage.tsx';
import { AdminDemoHubPanel } from './AdminDemoHubPanel.tsx';
import { AdminDirectoryAuditPage } from './AdminDirectoryAuditPage.tsx';
import { AdminLeadershipPage } from './AdminLeadershipPage.tsx';
import { AdminSchoolsPanel } from './AdminSchoolsPanel.tsx';

interface AdminDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface AdminDashboardResponse {
  stats: {
    activeSchools: number;
    suspendedSchools: number;
    removedSchools: number;
    nonCompliantSchools: number;
    warningSchools: number;
    totalSchools: number;
    teachersCount: number;
    studentsCount: number;
    parentsCount: number;
    headteachersCount: number;
    schoolItCount: number;
    adminsCount: number;
    districtAdminsCount?: number;
    peoCount?: number;
    debsCount?: number;
    pendingResets: number;
  };
  recentLogs: Array<{
    id: number;
    adminName: string;
    action: string;
    targetName: string | null;
    details: string | null;
    createdAt: string;
  }>;
}

export function AdminDashboardPage({ session, onLogout }: AdminDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const res = await apiRequest<AdminDashboardResponse>('/api/admin/dashboard', {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PortalShell
      session={session}
      portalLabel="Super Admin"
      navItems={[
        { id: 'overview', label: 'Platform Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'analytics', label: 'Result Analysis', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'schools', label: 'Schools Registry', icon: <Building2 className="w-4 h-4" /> },
        { id: 'checks', label: 'Compliance Checks', icon: <ShieldAlert className="w-4 h-4" /> },
        { id: 'leadership', label: 'PEO, District Admins & Leaders', icon: <UserCog className="w-4 h-4" /> },
        { id: 'demo_hub', label: 'Demo Links & Requests', icon: <Share2 className="w-4 h-4" /> },
        { id: 'directory', label: 'Super Admins & Audit', icon: <Users className="w-4 h-4" /> },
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

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <SuperAdminSetupPanel mode="banner" onDataChanged={load} />

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
                EduLinCore Super Admin Control Center
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Highest national platform authority: multi-province oversight, PEO &amp; District
                System Admin provisioning, and school compliance. Free open access for all schools.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('checks')}
                className="px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                Run Compliance Checks &rarr;
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Result Analysis
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('demo_hub')}
                className="px-4 py-2 rounded-lg border border-blue-200 bg-blue-50 text-[#1e3a8a] text-xs font-semibold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                Client Demo Links
              </button>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                aria-label="Refresh admin overview"
                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {loading && !data ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                <div key={k} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <StaggerGroup className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
              {[
                {
                  label: 'Active Schools',
                  val: data?.stats.activeSchools ?? 0,
                  tone: 'text-[#1e3a8a]',
                  tab: 'schools',
                },
                {
                  label: 'Suspended / Removed',
                  val: `${data?.stats.suspendedSchools ?? 0} / ${data?.stats.removedSchools ?? 0}`,
                  tone: 'text-red-700',
                  tab: 'schools',
                },
                {
                  label: 'Non-Compliant Schools',
                  val: data?.stats.nonCompliantSchools ?? 0,
                  tone: 'text-amber-700',
                  tab: 'checks',
                },
                {
                  label: 'Students Enrolled',
                  val: data?.stats.studentsCount ?? 0,
                  tone: 'text-[#1e3a8a]',
                  tab: 'analytics',
                },
                {
                  label: 'PEO / Dist Admins / DEBS',
                  val: `${data?.stats.peoCount ?? 0} / ${data?.stats.districtAdminsCount ?? 0} / ${data?.stats.debsCount ?? 0}`,
                  tone: 'text-slate-900',
                  tab: 'leadership',
                },
                {
                  label: 'Teaching Staff',
                  val: data?.stats.teachersCount ?? 0,
                  tone: 'text-emerald-700',
                  tab: 'analytics',
                },
                {
                  label: 'Parents Linked',
                  val: data?.stats.parentsCount ?? 0,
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
                    className="edulin-interactive w-full text-left h-full bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-4 shadow-xs cursor-pointer"
                  >
                    <div className="text-[11px] font-bold uppercase text-slate-500">{kpi.label}</div>
                    <div className={`text-xl font-extrabold mt-1 ${kpi.tone}`}>{kpi.val}</div>
                  </button>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* National Governance & Free Access Summary */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#1e3a8a]" />
                    <span>National Leadership &amp; Open Access</span>
                  </h2>
                  <span className="text-xs font-bold text-emerald-700">Free Platform Mode</span>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  All registered schools have unrestricted access with no subscription fees or
                  payment approvals required.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">Headteachers</div>
                    <div className="text-lg font-extrabold text-[#1e3a8a] mt-0.5">
                      {data?.stats.headteachersCount ?? 0}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">School IT Officers</div>
                    <div className="text-lg font-extrabold text-[#1e3a8a] mt-0.5">
                      {data?.stats.schoolItCount ?? 0}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">Super Admins</div>
                    <div className="text-lg font-extrabold text-[#1e3a8a] mt-0.5">
                      {data?.stats.adminsCount ?? 0}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">PEO Officers</div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {data?.stats.peoCount ?? 0}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">District Admins</div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {data?.stats.districtAdminsCount ?? 0}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">DEBS Officers</div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {data?.stats.debsCount ?? 0}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveTab('schools')}
                  className="px-3.5 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer"
                >
                  Register / Manage Schools &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('leadership')}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Provision Officers
                </button>
              </div>
            </div>

            {/* Recent System Commands */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <History className="w-5 h-5 text-[#1e3a8a]" />
                  <span>Recent Admin Commands</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('directory')}
                  className="text-xs font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Full Audit Log &rarr;
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {(data?.recentLogs || []).map((log) => (
                  <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900">
                        {log.action}{' '}
                        {log.targetName && (
                          <span className="font-normal text-slate-600">
                            &mdash; {log.targetName}
                          </span>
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
                    Administrative commands will appear here automatically.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && <AdminAnalyticsPage />}
      {activeTab === 'schools' && <AdminSchoolsPanel onChanged={load} />}
      {activeTab === 'checks' && <AdminComplianceChecksPage onChanged={load} />}
      {activeTab === 'leadership' && <AdminLeadershipPage onChanged={load} />}
      {activeTab === 'demo_hub' && <AdminDemoHubPanel />}
      {activeTab === 'directory' && <AdminDirectoryAuditPage onChanged={load} />}
    </PortalShell>
  );
}
