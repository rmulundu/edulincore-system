import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Filter, Printer } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.tsx';
import { apiRequest } from '../../../lib/api.ts';
import { ASSESSMENT_TYPES, isPrimaryGrade } from '../../../lib/grading.ts';
import type { TeacherAssignmentItem } from '../TeacherDashboardPage.tsx';

interface TeacherProgressSheetPageProps {
  assignments: TeacherAssignmentItem[];
  years: string[];
  operatingLevel: 'primary' | 'secondary';
  initialAssignment?: TeacherAssignmentItem | null;
  onOpenTab?: (tab: string) => void;
}

interface ProgressRow {
  enrollmentId: number;
  studentId: number;
  studentIdNumber: string;
  fullName: string;
  gender: string;
  singleScoreDisplay: string;
  singleGrade: string;
  singleRemark: string;
}

interface ProgressResponse {
  school: { schoolName: string; district: string };
  teacherName: string;
  subjectName: string;
  isPrimary: boolean;
  rows: ProgressRow[];
}

export function TeacherProgressSheetPage({
  assignments,
  years,
  operatingLevel,
  initialAssignment,
  onOpenTab,
}: TeacherProgressSheetPageProps) {
  const { idToken } = useAuth();
  const [academicYear, setAcademicYear] = useState(years[0] || '2026');
  const [term, setTerm] = useState('Term 1');
  const [gradeLevel, setGradeLevel] = useState(
    initialAssignment?.gradeLevel || assignments[0]?.gradeLevel || ''
  );
  const [className, setClassName] = useState(
    initialAssignment?.className || assignments[0]?.className || ''
  );
  const [subjectId, setSubjectId] = useState<string>(
    initialAssignment?.subjectId
      ? String(initialAssignment.subjectId)
      : assignments[0]?.subjectId
        ? String(assignments[0].subjectId)
        : ''
  );
  const [assessmentType, setAssessmentType] = useState<string>('Test 1');

  useEffect(() => {
    if (initialAssignment) {
      setGradeLevel(initialAssignment.gradeLevel);
      setClassName(initialAssignment.className);
      setSubjectId(String(initialAssignment.subjectId));
    }
  }, [initialAssignment]);

  const [data, setData] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const uniqueGrades = useMemo(
    () => Array.from(new Set(assignments.map((a) => a.gradeLevel))),
    [assignments]
  );

  const filteredAssignments = useMemo(
    () => (gradeLevel ? assignments.filter((a) => a.gradeLevel === gradeLevel) : assignments),
    [assignments, gradeLevel]
  );

  const uniqueClasses = useMemo(
    () => Array.from(new Set(filteredAssignments.map((a) => a.className))),
    [filteredAssignments]
  );

  const uniqueSubjects = useMemo(() => {
    const map = new Map<number, string>();
    for (const a of filteredAssignments) {
      if (!className || a.className === className) {
        map.set(a.subjectId, a.subjectName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [filteredAssignments, className]);

  useEffect(() => {
    if (assignments.length === 0) return;
    if (!gradeLevel) {
      setGradeLevel(assignments[0].gradeLevel);
    }
    if (!className) {
      setClassName(assignments[0].className);
    }
    if (!subjectId) {
      setSubjectId(String(assignments[0].subjectId));
    }
  }, [assignments, gradeLevel, className, subjectId]);

  useEffect(() => {
    if (uniqueClasses.length > 0 && !uniqueClasses.includes(className)) {
      setClassName(uniqueClasses[0]);
    }
  }, [uniqueClasses, className]);

  useEffect(() => {
    if (uniqueSubjects.length > 0 && !uniqueSubjects.some((s) => String(s.id) === subjectId)) {
      setSubjectId(String(uniqueSubjects[0].id));
    }
  }, [uniqueSubjects, subjectId]);

  const ready = Boolean(
    academicYear && term && gradeLevel && className && subjectId && assessmentType
  );

  const loadProgress = useCallback(async () => {
    if (!idToken || !ready) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        academicYear,
        term,
        gradeLevel,
        className,
        subjectId,
        assessmentType,
      });
      const res = await apiRequest<ProgressResponse>(
        `/api/teacher/progress?${params.toString()}`,
        { token: idToken }
      );
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load progress sheet.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [idToken, ready, academicYear, term, gradeLevel, className, subjectId, assessmentType]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const subjectDisplay =
    data?.subjectName ||
    assignments.find((a) => String(a.subjectId) === subjectId)?.subjectName ||
    'General Subject';

  const activeSection: 'primary' | 'secondary' = data
    ? data.isPrimary
      ? 'primary'
      : 'secondary'
    : gradeLevel
      ? isPrimaryGrade(gradeLevel)
        ? 'primary'
        : 'secondary'
      : operatingLevel;

  return (
    <div className="space-y-6">
      {/* Filter Controls Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 no-print">
        <div className="flex items-center space-x-2.5 mb-4 pb-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs">
            <Filter className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">Select Progress Sheet Parameters</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Academic Year
            </label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {(years.length ? years : ['2025', '2026', '2027']).map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Term</label>
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Term 1">Term 1</option>
              <option value="Term 2">Term 2</option>
              <option value="Term 3">Term 3</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Grade Level
            </label>
            <select
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Choose Grade...</option>
              {uniqueGrades.map((gl) => (
                <option key={gl} value={gl}>
                  {gl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Class Stream
            </label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Choose Class...</option>
              {uniqueClasses.map((cl) => (
                <option key={cl} value={cl}>
                  {cl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Assigned Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Choose Subject...</option>
              {uniqueSubjects.map((sub) => (
                <option key={sub.id} value={String(sub.id)}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Assessment Type
            </label>
            <select
              value={assessmentType}
              onChange={(e) => setAssessmentType(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {ASSESSMENT_TYPES.map((at) => (
                <option key={at} value={at}>
                  {at}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3 no-print">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadProgress}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Progress Sheet Output View */}
      {ready ? (
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap justify-end gap-2.5 no-print">
            {onOpenTab && (
              <button
                type="button"
                onClick={() => onOpenTab('analysis')}
                className="edulin-btn min-h-[42px] bg-indigo-50 hover:bg-indigo-100 text-[#1e3a8a] border border-indigo-200 px-4 py-2.5 rounded-xl text-sm font-semibold transition inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Analysis View</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="edulin-btn min-h-[42px] bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Print Sheet</span>
            </button>
          </div>

          <div className="text-center space-y-1 pb-4 border-b border-slate-200">
            <h4 className="text-xs sm:text-sm font-bold uppercase text-slate-500 tracking-wider">
              MINISTRY OF EDUCATION - {activeSection.toUpperCase()} SECTION
            </h4>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-800 uppercase tracking-tight">
              PROGRESS SHEET
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl text-xs border border-slate-100">
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">District</span>
              <span className="font-semibold text-slate-800">
                {data?.school.district || 'Lusaka District'}
              </span>
            </div>
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">
                School Name
              </span>
              <span className="font-semibold text-slate-800">
                {data?.school.schoolName || 'EduLinCore Institution'}
              </span>
            </div>
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">
                Grade Level
              </span>
              <span className="font-semibold text-slate-800">{gradeLevel}</span>
            </div>
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">
                Class Stream
              </span>
              <span className="font-semibold text-slate-800">{className}</span>
            </div>
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">Term</span>
              <span className="font-semibold text-slate-800">{term}</span>
            </div>
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">
                Assessment Type
              </span>
              <span className="font-semibold text-slate-800">{assessmentType}</span>
            </div>
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">
                Academic Year
              </span>
              <span className="font-semibold text-slate-800 tabular-nums">{academicYear}</span>
            </div>
          </div>

          <div className="text-sm font-bold text-slate-800">
            SUBJECT:{' '}
            <span className="font-normal underline decoration-indigo-300 underline-offset-4 ml-1">
              {subjectDisplay}
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse tabular-nums">
              <thead>
                <tr className="bg-slate-50 text-slate-400 text-[11px] uppercase tracking-wider font-bold border-b border-slate-200">
                  <th className="px-4 py-3 text-center w-16">S/N</th>
                  <th className="px-4 py-3">
                    {activeSection === 'primary' ? "Pupil's Full Name" : "Student's Full Name"}
                  </th>
                  <th className="px-4 py-3 text-center w-24">Gender</th>
                  <th className="px-4 py-3 text-center w-28">Score</th>
                  <th className="px-4 py-3 text-center w-24">Grade</th>
                  <th className="px-4 py-3 text-center">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-600">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                      Loading progress sheet records...
                    </td>
                  </tr>
                ) : !data || data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                      No student enrollment records found matching these parameters.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((row, idx) => (
                    <tr key={row.enrollmentId} className="hover:bg-slate-50/50 transition">
                      <td className="px-4 py-3 text-center text-slate-400 font-medium">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 uppercase">{row.fullName}</td>
                      <td className="px-4 py-3 text-center uppercase">{row.gender}</td>
                      <td className="px-4 py-3 text-center font-bold text-slate-800">
                        {row.singleScoreDisplay}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-indigo-600">
                        {row.singleGrade}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-500">{row.singleRemark}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-between text-xs text-slate-400">
            <span>Platform: edulincore.site</span>
            <span>
              Module: {activeSection === 'primary' ? 'Primary (Div 1–4)' : 'Secondary (ECZ 1–9)'}{' '}
              Progress Sheet
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-xs text-slate-500">
          Select Academic Year, Term, Grade Level, Class Stream, Subject, and Assessment Type to
          generate the Progress Sheet.
        </div>
      )}
    </div>
  );
}
