import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Download, Link2, TrendingUp, Users } from 'lucide-react';
import { AlertBanner } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { PrintableReportCard } from '../../components/PrintableReportCard.tsx';
import { ResultComparisonAnalyticsSection } from '../../components/ResultComparisonAnalyticsSection.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession, StudentReportCard } from '../../types/edulincore.ts';

interface ParentDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface ChildSummary {
  id: number;
  studentIdNumber: string;
  fullName: string;
  gender: string;
  gradeLevel: string;
  className: string;
  academicYear: string;
}

export function ParentDashboardPage({ session, onLogout }: ParentDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('performance');
  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number>(0);
  const [availableYears, setAvailableYears] = useState<string[]>(['2026']);
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedTerm, setSelectedTerm] = useState('Term 1');
  const [reportCard, setReportCard] = useState<StudentReportCard | null>(null);
  const [linkStudentId, setLinkStudentId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const skipSyncKeyRef = useRef<string | null>(null);

  const loadData = useCallback(
    async (studentId?: number, year?: string, term?: string) => {
      if (!idToken) return;
      const requestedKey = `${studentId || 0}|${year || ''}|${term || 'Term 1'}`;
      if (skipSyncKeyRef.current === requestedKey) {
        skipSyncKeyRef.current = null;
        return;
      }
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (studentId) params.set('studentId', String(studentId));
        if (year) params.set('academicYear', year);
        if (term) params.set('term', term);

        const res = await apiRequest<{
          children: ChildSummary[];
          availableYears?: string[];
          activeYear?: string;
          reportCard: StudentReportCard | null;
        }>(`/api/parent/dashboard?${params.toString()}`, { token: idToken });

        setChildren(res.children || []);
        const nextChildId = studentId || res.children?.[0]?.id || 0;
        const nextYear = res.activeYear || year || '2026';
        if (res.availableYears?.length) {
          setAvailableYears(res.availableYears);
        }
        setReportCard(res.reportCard);
        if ((!studentId && nextChildId) || (res.activeYear && res.activeYear !== year)) {
          skipSyncKeyRef.current = `${nextChildId}|${nextYear}|${term || 'Term 1'}`;
          if (!studentId && nextChildId) setSelectedChildId(nextChildId);
          if (res.activeYear && res.activeYear !== year) setSelectedYear(res.activeYear);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load parent dashboard.');
      } finally {
        setLoading(false);
      }
    },
    [idToken]
  );

  useEffect(() => {
    loadData(selectedChildId || undefined, selectedYear, selectedTerm);
  }, [loadData, selectedChildId, selectedYear, selectedTerm]);

  const handleLinkChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ student: { id: number; fullName: string } }>(
        '/api/parent/link-child',
        {
          method: 'POST',
          token: idToken,
          body: { studentIdNumber: linkStudentId },
        }
      );
      setMessage(`Linked ${res.student.fullName.toUpperCase()} to your parent account.`);
      setLinkStudentId('');
      setSelectedChildId(res.student.id);
      await loadData(res.student.id, selectedYear, selectedTerm);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not link student.');
    }
  };

  return (
    <PortalShell
      session={session}
      portalLabel="Parent & Guardian Portal"
      navItems={[
        { id: 'performance', label: 'Child Performance', icon: <Award className="w-4 h-4" /> },
        { id: 'analysis', label: 'Result Analysis', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'children', label: 'Linked Children', icon: <Users className="w-4 h-4" /> },
      ]}
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setError('');
        setMessage('');
        setActiveTab(tab);
      }}
      onLogout={onLogout}
    >
      <AlertBanner
        visible={Boolean(error)}
        className="no-print mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3"
      >
        <span>{error}</span>
        <button
          type="button"
          onClick={() => loadData(selectedChildId || undefined, selectedYear, selectedTerm)}
          className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          Retry
        </button>
      </AlertBanner>
      <AlertBanner
        visible={Boolean(message)}
        className="no-print mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
      >
        {message}
      </AlertBanner>

      {activeTab === 'performance' && (
        <div className="space-y-5">
          {/* Child Switcher & Controls */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-xs">
            <div>
              <h1 className="text-xl font-extrabold text-[#1e3a8a]">
                Guardian Academic Overview
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Monitor your child&apos;s term results, class position, and download official report cards.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {children.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <label htmlFor="parent-child-select" className="text-xs font-semibold text-slate-600">
                    Child:
                  </label>
                  <select
                    id="parent-child-select"
                    value={selectedChildId}
                    onChange={(e) => setSelectedChildId(Number(e.target.value))}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold bg-white"
                  >
                    {children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName.toUpperCase()} ({c.gradeLevel} {c.className})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <label htmlFor="parent-year-select" className="text-xs font-semibold text-slate-600">
                  Year:
                </label>
                <select
                  id="parent-year-select"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white tabular-nums"
                >
                  {Array.from(new Set(availableYears.concat([selectedYear])))
                    .sort((a, b) => b.localeCompare(a))
                    .map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label htmlFor="parent-term-select" className="text-xs font-semibold text-slate-600">
                  Term:
                </label>
                <select
                  id="parent-term-select"
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="Term 1">Term 1</option>
                  <option value="Term 2">Term 2</option>
                  <option value="Term 3">Term 3</option>
                </select>
              </div>
              {reportCard && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="edulin-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Report Card</span>
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Loading child academic report...
            </div>
          ) : reportCard ? (
            <PrintableReportCard
              report={reportCard}
              schoolNameFallback={session.schoolName}
              termLabel={selectedTerm}
              showPrintButton={false}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <div className="text-sm text-slate-600 font-medium">
                No linked children or term results found for {selectedYear} ({selectedTerm}).
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('children')}
                className="px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                Link a Child Now &rarr;
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'analysis' && (
        <div className="space-y-4">
          {children.length > 1 && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-600">
                Select linked child for longitudinal progress comparison:
              </div>
              <select
                aria-label="Select child for result comparison"
                value={selectedChildId}
                onChange={(e) => setSelectedChildId(Number(e.target.value))}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold bg-white"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName.toUpperCase()} ({c.gradeLevel} {c.className})
                  </option>
                ))}
              </select>
            </div>
          )}
          <ResultComparisonAnalyticsSection
            endpoint="/api/parent/analytics/comparison"
            extraQueryParams={selectedChildId ? { studentId: String(selectedChildId) } : undefined}
            title="Child Academic Progress & Grade Term-by-Gender Benchmark"
            subtitle="Track your child's year-on-year and term-by-term trajectory alongside anonymized grade cohort trends."
          />
        </div>
      )}

      {activeTab === 'children' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-[#1e3a8a] mb-4">Your Linked Children</h2>
            {children.length === 0 ? (
              <p className="text-sm text-slate-500">No children linked to your account yet.</p>
            ) : (
              <div className="space-y-3">
                {children.map((c) => (
                  <div
                    key={c.id}
                    className="edulin-interactive p-4 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-900 uppercase">{c.fullName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        ID: {c.studentIdNumber} • {c.gradeLevel} {c.className} ({c.academicYear})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChildId(c.id);
                        setActiveTab('performance');
                      }}
                      className="edulin-btn px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
                    >
                      View Results
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <Link2 className="w-5 h-5 text-[#1e3a8a]" />
              <h2 className="text-lg font-extrabold text-[#1e3a8a]">Link Another Child</h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Enter your child&apos;s official Student ID Number from {session.schoolName} to link
              them to your guardian dashboard.
            </p>
            <form onSubmit={handleLinkChild} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student ID Number
                </label>
                <input
                  type="text"
                  required
                  value={linkStudentId}
                  onChange={(e) => setLinkStudentId(e.target.value)}
                  placeholder="e.g. 2650093"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
              >
                Link Child to Account
              </button>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
