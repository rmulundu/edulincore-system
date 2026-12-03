import { useCallback, useEffect, useState } from 'react';
import { BarChart3, CheckSquare, ClipboardList, LayoutDashboard } from 'lucide-react';
import { AlertBanner, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { isPrimaryGrade } from '../../lib/grading.ts';
import { PortalSession } from '../../types/edulincore.ts';
import { MarksEntryWorkspace } from './marks/MarksEntryWorkspace.tsx';
import { TeacherAnalysisReportPage } from './reports/TeacherAnalysisReportPage.tsx';
import { TeacherProgressSheetPage } from './reports/TeacherProgressSheetPage.tsx';

interface TeacherDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

export interface TeacherAssignmentItem {
  id: number;
  gradeLevel: string;
  className: string;
  subjectId: number;
  subjectName: string;
  shortName: string;
  section?: 'primary' | 'secondary';
}

export function TeacherDashboardPage({ session, onLogout }: TeacherDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [operatingLevel, setOperatingLevel] = useState<'primary' | 'secondary'>('secondary');
  const [assignments, setAssignments] = useState<TeacherAssignmentItem[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<TeacherAssignmentItem | null>(null);
  const [years, setYears] = useState<string[]>(['2026']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{
        operatingLevel: 'primary' | 'secondary';
        assignments: TeacherAssignmentItem[];
        years: string[];
      }>('/api/teacher/dashboard', { token: idToken });
      setOperatingLevel(res.operatingLevel);
      setAssignments(res.assignments || []);
      setYears(res.years?.length ? res.years : ['2026']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const openForAssignment = (assignment: TeacherAssignmentItem, tab: 'marks' | 'progress' | 'analysis') => {
    setSelectedAssignment(assignment);
    setActiveTab(tab);
  };

  const resolvedMarksMode: 'primary' | 'secondary' = selectedAssignment
    ? isPrimaryGrade(selectedAssignment.gradeLevel)
      ? 'primary'
      : 'secondary'
    : operatingLevel;

  return (
    <PortalShell
      session={session}
      portalLabel="Teacher Academic Portal"
      navItems={[
        { id: 'overview', label: 'My Classes & Subjects', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'marks', label: 'Enter Marks', icon: <CheckSquare className="w-4 h-4" /> },
        { id: 'progress', label: 'Progress Sheet', icon: <ClipboardList className="w-4 h-4" /> },
        { id: 'analysis', label: 'Class Analysis', icon: <BarChart3 className="w-4 h-4" /> },
      ]}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
    >
      <AlertBanner
        visible={Boolean(error)}
        className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-3"
      >
        <span>{error}</span>
        <button
          type="button"
          onClick={load}
          className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          Retry
        </button>
      </AlertBanner>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
                Welcome, <span className="uppercase">{session.profile.fullName}</span>
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {session.schoolName} &middot; Section &amp; Grading:{' '}
                <span className="font-bold uppercase text-[#1e3a8a]">
                  {operatingLevel === 'primary'
                    ? 'Primary Section (Div 1–4)'
                    : 'Secondary Section (ECZ 1–9)'}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!selectedAssignment && assignments.length > 0) {
                  setSelectedAssignment(assignments[0]);
                }
                setActiveTab('marks');
              }}
              className="edulin-btn min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1e3a8a] text-white text-sm font-bold hover:bg-blue-950 cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Marks Entry &rarr;
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-3 tabular-nums">
              Assigned Subjects &amp; Class Streams ({assignments.length})
            </h2>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-36 rounded-xl border border-slate-200 bg-slate-50 animate-pulse p-5"
                  />
                ))}
              </div>
            ) : assignments.length === 0 ? (
              <p className="text-sm text-slate-500">
                No class/subject assignments found yet. Contact your Senior School IT Officer.
              </p>
            ) : (
              <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {assignments.map((a) => {
                  const sectionType =
                    a.section || (isPrimaryGrade(a.gradeLevel) ? 'primary' : 'secondary');
                  return (
                    <StaggerItem key={a.id}>
                      <div className="edulin-interactive h-full p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase text-[#1e3a8a]">
                              {a.gradeLevel} {a.className}
                            </span>
                            <span
                              className={`text-xs font-bold uppercase ${
                                sectionType === 'primary' ? 'text-amber-800' : 'text-[#1e3a8a]'
                              }`}
                            >
                              {sectionType}
                            </span>
                          </div>
                          <div className="text-base font-extrabold text-slate-900 mt-1">
                            {a.subjectName}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => openForAssignment(a, 'marks')}
                            className="edulin-btn min-h-[40px] px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                          >
                            Enter Marks
                          </button>
                          <button
                            type="button"
                            onClick={() => openForAssignment(a, 'progress')}
                            className="edulin-btn min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                          >
                            Progress
                          </button>
                          <button
                            type="button"
                            onClick={() => openForAssignment(a, 'analysis')}
                            className="edulin-btn min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                          >
                            Analysis
                          </button>
                        </div>
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerGroup>
            )}
          </div>
        </div>
      )}

      {activeTab === 'marks' && (
        <MarksEntryWorkspace
          mode={resolvedMarksMode}
          assignments={assignments}
          years={years}
          initialAssignment={selectedAssignment}
        />
      )}

      {activeTab === 'progress' && (
        <TeacherProgressSheetPage
          assignments={assignments}
          years={years}
          operatingLevel={operatingLevel}
          initialAssignment={selectedAssignment}
          onOpenTab={setActiveTab}
        />
      )}

      {activeTab === 'analysis' && (
        <TeacherAnalysisReportPage
          assignments={assignments}
          years={years}
          operatingLevel={operatingLevel}
          initialAssignment={selectedAssignment}
          onOpenTab={setActiveTab}
        />
      )}
    </PortalShell>
  );
}
