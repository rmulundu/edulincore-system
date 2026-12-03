import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, BookOpen, Calendar, Download, GraduationCap, TrendingUp } from 'lucide-react';
import { AlertBanner } from '../../components/MotionPrimitives.tsx';
import { PortalShell } from '../../components/PortalShell.tsx';
import { PrintableReportCard } from '../../components/PrintableReportCard.tsx';
import { ResultComparisonAnalyticsSection } from '../../components/ResultComparisonAnalyticsSection.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession, StudentReportCard } from '../../types/edulincore.ts';

interface StudentDashboardPageProps {
  session: PortalSession;
  onLogout: () => void;
}

interface EnrollmentRow {
  id: number;
  academicYear: string;
  gradeLevel: string;
  className: string;
}

export function StudentDashboardPage({ session, onLogout }: StudentDashboardPageProps) {
  const { idToken } = useAuth();
  const [activeTab, setActiveTab] = useState('report');
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedTerm, setSelectedTerm] = useState('Term 1');
  const [reportCard, setReportCard] = useState<StudentReportCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const hydratedRef = useRef(false);

  const loadData = useCallback(
    async (year: string, term: string) => {
      if (!idToken) return;
      setLoading(true);
      setError('');
      try {
        const queryYear = hydratedRef.current ? year : '';
        const params = new URLSearchParams({ term });
        if (queryYear) params.set('academicYear', queryYear);
        const res = await apiRequest<{
          enrollments: EnrollmentRow[];
          reportCard: StudentReportCard | null;
        }>(`/api/student/dashboard?${params.toString()}`, { token: idToken });
        setEnrollments(res.enrollments || []);
        setReportCard(res.reportCard);
        if (!hydratedRef.current) {
          hydratedRef.current = true;
          if (res.enrollments?.length && !res.enrollments.some((e) => e.academicYear === year)) {
            setSelectedYear(res.enrollments[0].academicYear);
            return;
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load student results.');
      } finally {
        setLoading(false);
      }
    },
    [idToken]
  );

  useEffect(() => {
    loadData(selectedYear, selectedTerm);
  }, [loadData, selectedYear, selectedTerm]);

  const years = Array.from(
    new Set(enrollments.map((e) => e.academicYear).concat(enrollments.length ? [] : [selectedYear]))
  ).sort((a, b) => b.localeCompare(a));

  return (
    <PortalShell
      session={session}
      portalLabel="Student Portal"
      navItems={[
        { id: 'report', label: 'My Report Card', icon: <Award className="w-4 h-4" /> },
        { id: 'analysis', label: 'Result Analysis', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'enrollments', label: 'Enrollment History', icon: <GraduationCap className="w-4 h-4" /> },
      ]}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
    >
      <AlertBanner
        visible={Boolean(error)}
        className="no-print mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3"
      >
        <span>{error}</span>
        <button
          type="button"
          onClick={() => loadData(selectedYear, selectedTerm)}
          className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          Retry
        </button>
      </AlertBanner>

      {activeTab === 'report' && (
        <div className="space-y-5">
          {/* Controls Header */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
            <div>
              <h1 className="text-xl font-extrabold text-[#1e3a8a]">
                Welcome, <span className="uppercase">{session.profile.fullName}</span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Student ID:{' '}
                <span className="font-semibold text-slate-700 tabular-nums">
                  {session.profile.studentIdNumber}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                <label htmlFor="student-year-select" className="text-xs font-semibold text-slate-600">
                  Year:
                </label>
                <select
                  id="student-year-select"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white tabular-nums"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label htmlFor="student-term-select" className="text-xs font-semibold text-slate-600">
                  Term:
                </label>
                <select
                  id="student-term-select"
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
              Loading your official academic report card...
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
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                No enrollment or report data found for {selectedYear} ({selectedTerm}).
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('enrollments')}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#1e3a8a] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                View Enrollment History &rarr;
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'analysis' && (
        <ResultComparisonAnalyticsSection
          endpoint="/api/student/analytics/comparison"
          title="My Academic Year Comparison & Grade Term-by-Gender Benchmark"
          subtitle="Review your 2025–2026 personal progression alongside anonymized grade cohort performance."
        />
      )}

      {activeTab === 'enrollments' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-lg font-extrabold text-[#1e3a8a] mb-4">Academic Enrollment History</h2>
          {enrollments.length === 0 ? (
            <p className="text-sm text-slate-500">
              No enrollment history recorded yet. Contact your Senior School IT Officer if this looks unexpected.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
                    <th className="text-left px-4 py-2.5">Academic Year</th>
                    <th className="text-left px-4 py-2.5">Grade Level</th>
                    <th className="text-left px-4 py-2.5">Class Stream</th>
                  </tr>
                </thead>
                <tbody>
                  {enrollments.map((enr) => (
                    <tr key={enr.id} className="border-b border-slate-100">
                      <td className="px-4 py-3 font-semibold">{enr.academicYear}</td>
                      <td className="px-4 py-3">{enr.gradeLevel}</td>
                      <td className="px-4 py-3">{enr.className}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}
