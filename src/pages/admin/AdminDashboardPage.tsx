import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  History,
  LayoutDashboard,
  RefreshCw,
  Share2,
  ShieldAlert,
  TrendingUp,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { SuperAdminSetupPanel } from '../../components/SuperAdminSetupPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession } from '../../types/edulincore.ts';
import { AdminAnalyticsPage } from './AdminAnalyticsPage.tsx';
import { AdminBillingPanel } from './AdminBillingPanel.tsx';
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
    totalDue: number;
    totalPaid: number;
    outstandingBalance: number;
    pendingSubmissionsCount: number;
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
  submissions: Array<{
    id: number;
    schoolId: number;
    schoolName: string;
    amount: number;
    transactionReference: string;
    paymentDate: string | null;
    verificationStatus: string;
    verificationNotes: string | null;
  }>;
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
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');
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

  const verifySubmission = async (id: number, status: 'approved' | 'rejected') => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/payment-submissions/${id}/verify`, {
        method: 'POST',
        token: idToken,
        body: { status, notes: notesById[id] || '' },
      });
      setMsg(`Payment proof marked as ${status}.`);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Verification failed.');
    }
  };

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
        { id: 'billing', label: 'Billing & Plans', icon: <CreditCard className="w-4 h-4" /> },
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
      <AlertBanner
        visible={Boolean(msg)}
        className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
      >
        {msg}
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
                System Admin provisioning, school compliance, and licensing billing.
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
                  label: 'Total Collected',
                  val: `ZMW ${(data?.stats.totalPaid ?? 0).toLocaleString()}`,
                  tone: 'text-emerald-700',
                  tab: 'billing',
                },
                {
                  label: 'Outstanding Balance',
                  val: `ZMW ${(data?.stats.outstandingBalance ?? 0).toLocaleString()}`,
                  tone: 'text-red-600',
                  tab: 'billing',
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
            {/* Payment Proof Queue */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#1e3a8a]" />
                  <span>Payment Verification Queue</span>
                </h2>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {data?.stats.pendingSubmissionsCount ?? 0} pending
                </span>
              </div>

              <div className="space-y-3">
                {(data?.submissions || []).map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm">{sub.schoolName}</span>
                      <span
                        className={`text-xs font-bold capitalize ${
                          sub.verificationStatus === 'approved'
                            ? 'text-emerald-700'
                            : sub.verificationStatus === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        &bull; {sub.verificationStatus}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 tabular-nums">
                      Amount: <span className="font-bold">ZMW {sub.amount}</span> &middot; Ref:{' '}
                      <span className="font-mono">{sub.transactionReference}</span> &middot; Date:{' '}
                      {sub.paymentDate || '—'}
                    </div>
                    {sub.verificationStatus === 'pending' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={notesById[sub.id] || ''}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="Verification note"
                          className="flex-1 min-w-[140px] px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => verifySubmission(sub.id, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => verifySubmission(sub.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {(!data?.submissions || data.submissions.length === 0) && (
                  <div className="text-center py-6 text-xs text-slate-500">
                    No payment verification submissions yet.
                  </div>
                )}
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
      {activeTab === 'billing' && <AdminBillingPanel onChanged={load} />}
      {activeTab === 'demo_hub' && <AdminDemoHubPanel />}
      {activeTab === 'directory' && <AdminDirectoryAuditPage onChanged={load} />}
    </PortalShell>
  );
}
