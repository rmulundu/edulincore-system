import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession } from '../../types/edulincore.ts';
import { ItAssistantsPanel } from './ItAssistantsPanel.tsx';
import { ItPeoplePanel } from './ItPeoplePanel.tsx';
import { ItAnalysisPage } from './reports/ItAnalysisPage.tsx';
import { ItReportCardsPage } from './reports/ItReportCardsPage.tsx';
import { ItScoreSheetPage } from './reports/ItScoreSheetPage.tsx';
import { ItSetupPanel } from './ItSetupPanel.tsx';

interface ItDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface ItDashboardData {
  school: { schoolName: string; schoolCode: string | null; schoolLevel: string; gradeSetupDone: number };
  currentOfficer?: { id: number; fullName: string; roleType: string } | null;
  counts: {
    grades: number;
    classes: number;
    subjects: number;
    teachers: number;
    students: number;
    parents: number;
    assignments: number;
    assistants?: number;
  };
}

export function ItDashboardPage({ session, onLogout }: ItDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<ItDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const res = await apiRequest<ItDashboardData>('/api/it/dashboard', { token: idToken });
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load IT dashboard.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const isAssistantIt =
    (data?.currentOfficer?.roleType ?? session.profile.roleType) === 'assistant';

  return (
    <PortalShell
      session={session}
      portalLabel={
        session.profile.roleLabel ||
        (isAssistantIt ? 'Assistant IT' : 'Senior School IT')
      }
      navItems={[
        { id: 'overview', label: 'IT Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'students', label: 'Students & Enrollment', icon: <GraduationCap className="w-4 h-4" /> },
        { id: 'teachers', label: 'Teachers & Assignments', icon: <UserCheck className="w-4 h-4" /> },
        { id: 'parents', label: 'Parents & Linking', icon: <Users className="w-4 h-4" /> },
        { id: 'setup', label: 'Grades, Classes & Subjects', icon: <Settings className="w-4 h-4" /> },
        { id: 'assistants', label: 'IT Team & Assistant IT', icon: <ShieldCheck className="w-4 h-4" /> },
        { id: 'reportcards', label: 'Generate Report Cards', icon: <Award className="w-4 h-4" /> },
        { id: 'scoresheets', label: 'Master Score Sheets', icon: <FileSpreadsheet className="w-4 h-4" /> },
        { id: 'analysis', label: 'Class Analysis', icon: <BookOpen className="w-4 h-4" /> },
      ]}
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setMsg('');
        setErr('');
        setActiveTab(tab);
      }}
      onLogout={onLogout}
    >
      <AlertBanner
        visible={Boolean(err)}
        className="no-print mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3"
      >
        <span>{err}</span>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          Retry
        </button>
      </AlertBanner>
      <AlertBanner
        visible={Boolean(msg)}
        className="no-print mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
      >
        {msg}
      </AlertBanner>

      {activeTab === 'overview' && loading && !data && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Loading School IT dashboard...
        </div>
      )}

      {activeTab === 'overview' && data && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
                {data?.school.schoolName || session.schoolName}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {isAssistantIt ? 'Assistant IT Workspace' : 'Senior School IT Administration Hub'}
                {' \u00b7 '}
                Code: {data?.school.schoolCode || 'N/A'} &middot; Free School Access
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('assistants')}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Assistant IT ({data?.counts.assistants ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reportcards')}
                className="px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                Open Report Cards &rarr;
              </button>
            </div>
          </div>

          <StaggerGroup className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {[
              { label: 'Students', val: data?.counts.students ?? 0, tab: 'students' },
              { label: 'Teachers', val: data?.counts.teachers ?? 0, tab: 'teachers' },
              { label: 'Parents', val: data?.counts.parents ?? 0, tab: 'parents' },
              { label: 'Assistant IT', val: data?.counts.assistants ?? 0, tab: 'assistants' },
              { label: 'Grade Levels', val: data?.counts.grades ?? 0, tab: 'setup' },
              { label: 'Classes', val: data?.counts.classes ?? 0, tab: 'setup' },
              { label: 'Subjects', val: data?.counts.subjects ?? 0, tab: 'setup' },
              { label: 'Teacher Class Assignments', val: data?.counts.assignments ?? 0, tab: 'teachers' },
            ].map((item) => (
              <StaggerItem key={item.label}>
                <button
                  type="button"
                  onClick={() => setActiveTab(item.tab)}
                  className="edulin-interactive edulin-btn w-full h-full bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-blue-400 cursor-pointer"
                >
                  <div className="text-[11px] font-bold uppercase text-slate-500">{item.label}</div>
                  <div className="text-2xl font-extrabold text-[#1e3a8a] tabular-nums mt-1">{item.val}</div>
                </button>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="font-bold text-slate-900 mb-3">Quick Launch Checklist</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm">
              {[
                { label: 'Configure Grade Levels', done: (data?.counts.grades ?? 0) > 0, tab: 'setup' },
                { label: 'Configure Class Streams', done: (data?.counts.classes ?? 0) > 0, tab: 'setup' },
                { label: 'Register Academic Subjects', done: (data?.counts.subjects ?? 0) > 0, tab: 'setup' },
                { label: 'Register & Assign Teachers', done: (data?.counts.assignments ?? 0) > 0, tab: 'teachers' },
                { label: 'Enroll Students', done: (data?.counts.students ?? 0) > 0, tab: 'students' },
                { label: 'Link Parents & Guardians', done: (data?.counts.parents ?? 0) > 0, tab: 'parents' },
                { label: 'Add Assistant IT (Optional)', done: (data?.counts.assistants ?? 0) > 0, tab: 'assistants' },
              ].map((step) => (
                <div
                  key={step.label}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-2.5">
                    {step.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span className="font-medium text-slate-800">{step.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab(step.tab)}
                    className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {step.done ? 'Manage' : 'Set Up'} &rarr;
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'setup' && <ItSetupPanel onChanged={load} />}
      {(activeTab === 'students' || activeTab === 'teachers' || activeTab === 'parents') && (
        <ItPeoplePanel section={activeTab} onChanged={load} />
      )}
      {activeTab === 'assistants' && <ItAssistantsPanel onChanged={load} />}
      {activeTab === 'reportcards' && <ItReportCardsPage />}
      {activeTab === 'scoresheets' && <ItScoreSheetPage />}
      {activeTab === 'analysis' && <ItAnalysisPage />}
    </PortalShell>
  );
}
