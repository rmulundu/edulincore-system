import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession, PricingPlan } from '../../types/edulincore.ts';
import { HeadteacherAnalyticsPage } from './HeadteacherAnalyticsPage.tsx';
import {
  BillingInvoice,
  HeadteacherBillingPanel,
  PaymentSubmissionItem,
} from './HeadteacherBillingPanel.tsx';
import { HeadteacherOperationsPage, OpsSubTab } from './HeadteacherOperationsPage.tsx';
import { HeadteacherResultsPage } from './HeadteacherResultsPage.tsx';

interface HeadteacherDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface HeadteacherData {
  school: { schoolName: string; schoolCode: string | null; schoolLevel: string; district: string | null };
  pricingPlan: PricingPlan | null;
  billing: {
    totalDue: number;
    totalPaid: number;
    balance: number;
    paymentPercentage: number;
    paymentStatus: string;
  };
  recentPayments: BillingInvoice[];
  paymentSubmissions: PaymentSubmissionItem[];
  counts: {
    students: number;
    teachers: number;
    classes: number;
    subjects: number;
    schoolIt: number;
    parents: number;
  };
  latestPeriod: { academicYear: string; term: string };
  academicPulse: {
    overallPassRate: number;
    qualityPassRate: number;
    meanScore: number;
    absentRate: number;
    malePassRate: number;
    femalePassRate: number;
    overallAssessmentStatus: 'Administered' | 'Partial' | 'Not Administered';
    poorSubjectsCount: number;
    gradeSummaries: Array<{
      gradeLevel: string;
      enrolledTotal: number;
      overallPassRate: number;
      qualityPassRate: number;
      meanScore: number;
      absentRate: number;
    }>;
    subjectSummaries: Array<{
      subjectName: string;
      gradeLevel: string;
      pass2Rate: number;
      meanScore: number;
      absentRate: number;
    }>;
    assessmentCoverage: Array<{
      assessmentType: string;
      status: string;
      completionRate: number;
      recordedMarks: number;
      expectedMarks: number;
    }>;
  } | null;
  debsFollowups: Array<{
    id: number;
    subjectOrGrade: string | null;
    priority: string;
    status: string;
    notes: string;
  }>;
}

export function HeadteacherDashboardPage({ session, onLogout }: HeadteacherDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [operationsSubTab, setOperationsSubTab] = useState<OpsSubTab>('students');
  const [data, setData] = useState<HeadteacherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const openOperations = (subTab: OpsSubTab) => {
    setOperationsSubTab(subTab);
    setActiveTab('operations');
  };

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const res = await apiRequest<HeadteacherData>('/api/headteacher/dashboard', {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load executive dashboard.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const openFollowups = (data?.debsFollowups || []).filter((f) => f.status !== 'resolved');
  const weakSubjects = (data?.academicPulse?.subjectSummaries || [])
    .filter((s) => s.pass2Rate < 50)
    .sort((a, b) => a.pass2Rate - b.pass2Rate)
    .slice(0, 5);

  return (
    <PortalShell
      session={session}
      portalLabel="Headteacher Portal"
      navItems={[
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'analytics', label: 'Term Progress & Comparison', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'results', label: 'Consolidated Results', icon: <FileSpreadsheet className="w-4 h-4" /> },
        { id: 'operations', label: 'Students, Staff & IT', icon: <UserCog className="w-4 h-4" /> },
        { id: 'payments', label: 'School Billing', icon: <CreditCard className="w-4 h-4" /> },
      ]}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
    >
      <AlertBanner
        visible={Boolean(err)}
        className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3"
      >
        <span>{err}</span>
        <button
          type="button"
          onClick={load}
          className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
        >
          Retry
        </button>
      </AlertBanner>

      {activeTab === 'overview' && loading && !data && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Loading school overview...
        </div>
      )}

      {activeTab === 'overview' && (!loading || data) && (
        <div className="space-y-6">
          {/* School Identity Header */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
                {data?.school.schoolName || session.schoolName}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Code: {data?.school.schoolCode || 'N/A'} &bull; District:{' '}
                {data?.school.district || 'N/A'} &bull; Level:{' '}
                <span className="capitalize font-semibold">{data?.school.schoolLevel}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="px-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <span className="text-slate-500 block">Current Term</span>
                <span className="font-bold text-slate-900">
                  {data?.latestPeriod.term || 'Term 1'} {data?.latestPeriod.academicYear || '2026'}
                </span>
              </div>
              <div className="px-4 py-2 rounded-lg bg-blue-50 border border-blue-200 text-xs">
                <span className="text-slate-500 block">Account Status</span>
                <span className="font-bold text-[#1e3a8a]">
                  {data?.billing.paymentStatus || 'Checking...'}
                </span>
              </div>
            </div>
          </div>

          {/* DEBS Notice Alert Strip if open follow-ups exist */}
          {openFollowups.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">
                    {openFollowups.length} DEBS Follow-Up Notice(s) Need Attention
                  </span>
                  <div className="text-amber-800 mt-0.5">
                    Latest: {openFollowups[0].subjectOrGrade || 'Inspection'} &mdash;{' '}
                    {openFollowups[0].notes}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openOperations('debs')}
                className="px-3 py-1.5 rounded-lg bg-amber-800 text-white text-xs font-semibold hover:bg-amber-900 cursor-pointer whitespace-nowrap"
              >
                Respond to DEBS &rarr;
              </button>
            </div>
          )}

          {/* Institutional Counts */}
          <StaggerGroup className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Enrolled Students',
                value: data?.counts.students ?? 0,
                icon: <GraduationCap className="w-5 h-5 text-blue-700" />,
                action: () => openOperations('students'),
              },
              {
                label: 'Teaching Staff',
                value: data?.counts.teachers ?? 0,
                icon: <Users className="w-5 h-5 text-emerald-700" />,
                action: () => openOperations('staff'),
              },
              {
                label: 'School IT Officers',
                value: data?.counts.schoolIt ?? 0,
                icon: <UserCog className="w-5 h-5 text-amber-700" />,
                action: () => openOperations('school_it'),
              },
              {
                label: 'Subjects Configured',
                value: data?.counts.subjects ?? 0,
                icon: <BookOpen className="w-5 h-5 text-indigo-700" />,
                action: () => openOperations('staff'),
              },
            ].map((kpi) => (
              <StaggerItem key={kpi.label}>
                <button
                  type="button"
                  onClick={kpi.action}
                  className="edulin-interactive edulin-btn w-full h-full bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-left hover:border-blue-400 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase">{kpi.label}</span>
                    {kpi.icon}
                  </div>
                  <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
                    {kpi.value}
                  </div>
                </button>
              </StaggerItem>
            ))}
          </StaggerGroup>

          {/* Academic Pulse & Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#1e3a8a]" />
                    <span>Latest Term Results</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Summary for {data?.latestPeriod.term} {data?.latestPeriod.academicYear}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('analytics')}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer whitespace-nowrap"
                >
                  View Progression &amp; Compare &rarr;
                </button>
              </div>

              {data?.academicPulse ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] font-bold text-slate-500 uppercase">Overall Pass</div>
                      <div className="text-2xl font-extrabold text-[#1e3a8a] tabular-nums mt-1">
                        {data.academicPulse.overallPassRate}%
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] font-bold text-slate-500 uppercase">Quality Pass</div>
                      <div className="text-2xl font-extrabold text-blue-600 tabular-nums mt-1">
                        {data.academicPulse.qualityPassRate}%
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] font-bold text-slate-500 uppercase">Mean Score</div>
                      <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                        {data.academicPulse.meanScore}%
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] font-bold text-slate-500 uppercase">Absenteeism</div>
                      <div className="text-2xl font-extrabold text-rose-700 tabular-nums mt-1">
                        {data.academicPulse.absentRate}%
                      </div>
                    </div>
                  </div>

                  {/* Grade Breakdown Table */}
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-xs border-collapse tabular-nums">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                          <th className="text-left px-3 py-2">Grade Level</th>
                          <th className="text-right px-3 py-2">Enrolled</th>
                          <th className="text-right px-3 py-2">Absent %</th>
                          <th className="text-right px-3 py-2">Quality %</th>
                          <th className="text-right px-3 py-2">Overall Pass %</th>
                          <th className="text-right px-3 py-2">Mean %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.academicPulse.gradeSummaries.map((g) => (
                          <tr key={g.gradeLevel}>
                            <td className="px-3 py-2 font-bold text-slate-900">{g.gradeLevel}</td>
                            <td className="px-3 py-2 text-right">{g.enrolledTotal}</td>
                            <td className="px-3 py-2 text-right text-rose-700">{g.absentRate}%</td>
                            <td className="px-3 py-2 text-right text-blue-700 font-semibold">
                              {g.qualityPassRate}%
                            </td>
                            <td className="px-3 py-2 text-right font-extrabold text-[#1e3a8a]">
                              {g.overallPassRate}%
                            </td>
                            <td className="px-3 py-2 text-right">{g.meanScore}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center text-xs text-slate-500">
                  No marks recorded yet for this period.
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <h2 className="font-bold text-slate-900 text-base">School Summary</h2>

              {data?.academicPulse && (
                <>
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase text-slate-500">
                      Assessment Coverage ({data.latestPeriod.term})
                    </div>
                    {data.academicPulse.assessmentCoverage.map((cov) => (
                      <div
                        key={cov.assessmentType}
                        className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                      >
                        <span className="font-semibold text-slate-800">{cov.assessmentType}</span>
                        <span
                          className={`font-semibold text-xs tabular-nums ${
                            cov.status === 'Administered'
                              ? 'text-emerald-700'
                              : cov.status === 'Partial'
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {cov.status} ({cov.completionRate}%)
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-[11px] font-bold uppercase text-slate-500 mb-2">
                      Subjects Requiring Attention (&lt;50%)
                    </div>
                    {weakSubjects.length === 0 ? (
                      <div className="text-xs text-emerald-700 font-semibold">
                        All assessed subjects are at or above 50% pass rate.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {weakSubjects.map((ws) => (
                          <div
                            key={`${ws.gradeLevel}-${ws.subjectName}`}
                            className="flex items-center justify-between text-xs p-2 rounded bg-red-50 border border-red-200 text-red-800"
                          >
                            <span className="font-semibold">
                              {ws.subjectName} ({ws.gradeLevel})
                            </span>
                            <span className="font-bold tabular-nums">{ws.pass2Rate}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('results')}
                  className="w-full py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
                >
                  Open Consolidated Results &rarr;
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openOperations('students')}
                    className="py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    Enroll Student
                  </button>
                  <button
                    type="button"
                    onClick={() => openOperations('school_it')}
                    className="py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    Add School IT
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Subscription Summary Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-slate-900 text-sm">Subscription Balance Summary</h2>
              <button
                type="button"
                onClick={() => setActiveTab('payments')}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Manage Billing &rarr;
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 block">Total Billed</span>
                <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                  ZMW {(data?.billing.totalDue ?? 0).toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 block">Total Paid</span>
                <span className="text-lg font-extrabold text-emerald-700 tabular-nums">
                  ZMW {(data?.billing.totalPaid ?? 0).toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 block">Outstanding Balance</span>
                <span className="text-lg font-extrabold text-red-600 tabular-nums">
                  ZMW {(data?.billing.balance ?? 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && <HeadteacherAnalyticsPage />}

      {activeTab === 'results' && <HeadteacherResultsPage />}

      {activeTab === 'operations' && (
        <HeadteacherOperationsPage
          initialSubTab={operationsSubTab}
          onRefreshDashboard={load}
        />
      )}

      {activeTab === 'payments' && data && (
        <HeadteacherBillingPanel
          isDemo={Boolean(session.isDemo)}
          pricingPlan={data.pricingPlan}
          billing={data.billing}
          recentPayments={data.recentPayments}
          paymentSubmissions={data.paymentSubmissions}
          onRefresh={load}
        />
      )}
    </PortalShell>
  );
}
