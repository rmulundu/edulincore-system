import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, Filter, Layers, Printer, Settings2 } from 'lucide-react';
import { ResultComparisonAnalyticsSection } from '../../../components/ResultComparisonAnalyticsSection.tsx';
import { useAuth } from '../../../context/AuthContext.tsx';
import { apiRequest } from '../../../lib/api.ts';
import { ASSESSMENT_TYPES, isPrimaryGrade } from '../../../lib/grading.ts';
import type { AnalysisSubjectRow } from '../../../types/edulincore.ts';
import type { TeacherAssignmentItem } from '../TeacherDashboardPage.tsx';

interface TeacherAnalysisReportPageProps {
  assignments: TeacherAssignmentItem[];
  years: string[];
  operatingLevel: 'primary' | 'secondary';
  initialAssignment?: TeacherAssignmentItem | null;
  onOpenTab?: (tab: string) => void;
}

interface TeacherAnalysisResponse {
  school: { schoolName: string; district: string };
  teacherName: string;
  scheme: {
    labels: string[];
    passLabel1: string;
    passLabel2: string;
  };
  rows: AnalysisSubjectRow[];
}

export function TeacherAnalysisReportPage({
  assignments,
  years,
  operatingLevel,
  initialAssignment,
  onOpenTab,
}: TeacherAnalysisReportPageProps) {
  const { idToken } = useAuth();
  const [academicYear, setAcademicYear] = useState(years[0] || '2026');
  const [gradeLevel, setGradeLevel] = useState(
    initialAssignment?.gradeLevel || assignments[0]?.gradeLevel || ''
  );
  const [className, setClassName] = useState(
    initialAssignment?.className || assignments[0]?.className || ''
  );
  const [term, setTerm] = useState('Term 1');
  const [assessmentType, setAssessmentType] = useState<string>('Test 1');

  useEffect(() => {
    if (initialAssignment) {
      setGradeLevel(initialAssignment.gradeLevel);
      setClassName(initialAssignment.className);
    }
  }, [initialAssignment]);

  const [data, setData] = useState<TeacherAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const gradesList = useMemo(
    () => Array.from(new Set(assignments.map((a) => a.gradeLevel))),
    [assignments]
  );

  const classesList = useMemo(() => {
    const filtered = gradeLevel
      ? assignments.filter((a) => a.gradeLevel === gradeLevel)
      : assignments;
    return Array.from(new Set(filtered.map((a) => a.className)));
  }, [assignments, gradeLevel]);

  useEffect(() => {
    if (assignments.length === 0) return;
    if (!gradeLevel) setGradeLevel(assignments[0].gradeLevel);
    if (!className) setClassName(assignments[0].className);
  }, [assignments, gradeLevel, className]);

  useEffect(() => {
    if (classesList.length > 0 && !classesList.includes(className)) {
      setClassName(classesList[0]);
    }
  }, [classesList, className]);

  const generateReport = useCallback(async () => {
    if (!idToken || !gradeLevel || !className) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        academicYear,
        gradeLevel,
        className,
        term,
        assessmentType,
      });
      const res = await apiRequest<TeacherAnalysisResponse>(
        `/api/teacher/analysis?${params.toString()}`,
        { token: idToken }
      );
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load analysis report.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [idToken, academicYear, gradeLevel, className, term, assessmentType]);

  useEffect(() => {
    if (gradeLevel && className) {
      generateReport();
    }
  }, [gradeLevel, className, generateReport]);

  const activeSection: 'primary' | 'secondary' = gradeLevel
    ? isPrimaryGrade(gradeLevel)
      ? 'primary'
      : 'secondary'
    : operatingLevel;

  return (
    <div className="space-y-4">
      <div className="no-print">
        <ResultComparisonAnalyticsSection
          endpoint="/api/teacher/analytics/comparison"
          title="My Assigned Classes: Year Comparison (2025–2026) & Same-Grade Term-by-Gender Trends"
          subtitle="Review multi-year progression and Boys vs Girls Term 1–3 performance across your assigned grades and subjects."
        />
      </div>

      {/* FILTER CARD */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden no-print">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-white flex items-center gap-2">
          <Filter className="w-4 h-4 text-blue-600" />
          <h5 className="font-bold text-slate-900 text-sm">Analysis Filter Parameters</h5>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                ACADEMIC YEAR
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {(years.length ? years : ['2025', '2026', '2027']).map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                GRADE LEVEL
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="">Select Grade</option>
                {gradesList.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                CLASS STREAM
              </label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {classesList.length === 0 ? (
                  <option value="">No Classes</option>
                ) : (
                  classesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                TERM
              </label>
              <select
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                ASSESSMENT
              </label>
              <select
                value={assessmentType}
                onChange={(e) => setAssessmentType(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {ASSESSMENT_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <button
                type="button"
                onClick={generateReport}
                className="edulin-btn w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white text-sm font-bold shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Settings2 className="w-4 h-4 shrink-0" />
                <span>Generate</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap justify-between items-center gap-3 no-print">
        <span className="text-slate-600 text-xs sm:text-sm">
          Swipe horizontally on tables on smaller screens to view full grade breakdown details.
        </span>
        <div className="flex flex-wrap gap-2.5">
          {onOpenTab && (
            <button
              type="button"
              onClick={() => onOpenTab('progress')}
              className="edulin-btn min-h-[42px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#1e3a8a] bg-white text-[#1e3a8a] hover:bg-blue-50 text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Progress Sheet</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="edulin-btn min-h-[42px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3 no-print">
          <span>{error}</span>
          <button
            type="button"
            onClick={generateReport}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* PRINTABLE SHEET CONTAINER */}
      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-xs">
        {/* PRINT HEADER */}
        <div className="hidden print-only-block text-center mb-4">
          <div className="text-xs font-bold uppercase mb-0.5">
            MINISTRY OF EDUCATION - {activeSection.toUpperCase()} SECTION
          </div>
          <div className="text-xs font-bold uppercase mb-1">
            {data?.school.schoolName || 'EduLinCore Institution'}
          </div>
          <div className="text-sm font-bold underline mb-3">
            TEACHER PERFORMANCE ANALYSIS REPORT
          </div>

          <div className="flex flex-wrap justify-between text-[11px] border-b border-black pb-2 mb-1.5 gap-2">
            <div>
              <strong>DISTRICT:</strong> {data?.school.district || 'Lusaka District'}
            </div>
            <div>
              <strong>SCHOOL NAME:</strong> {data?.school.schoolName || 'EduLinCore Institution'}
            </div>
            <div>
              <strong>GRADE LEVEL:</strong> {gradeLevel || 'All'}
            </div>
            <div>
              <strong>CLASS:</strong> {className || 'None'}
            </div>
            <div>
              <strong>TERM:</strong> {term}
            </div>
            <div>
              <strong>ASSESSMENT TYPE:</strong> {assessmentType}
            </div>
            <div>
              <strong>YEAR:</strong> {academicYear}
            </div>
          </div>

          <div className="flex justify-end text-[11px] mt-1">
            <div>
              <strong>Generated By:</strong>{' '}
              <span className="uppercase">{data?.teacherName || 'Teacher'}</span>
            </div>
          </div>
        </div>

        {!gradeLevel || !className ? (
          <div className="p-4 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800 no-print">
            Please select both a Grade Level and a Class Stream above to generate the EduLinCore
            performance analysis report.
          </div>
        ) : loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Generating performance analysis report...
          </div>
        ) : data && data.rows.length > 0 ? (
          <>
            <h6 className="font-bold mt-1 mb-3 text-uppercase text-slate-900 text-sm flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-600 no-print" />
              <span>
                GRADE: {gradeLevel} | CLASS STREAM: {className} |{' '}
                {activeSection === 'primary' ? 'PRIMARY (DIV 1–4)' : 'SECONDARY (ECZ 1–9)'}
              </span>
            </h6>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[750px] border-collapse text-[11px] bg-white tabular-nums">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold uppercase">
                    <th rowSpan={2} className="border border-slate-300 px-2 py-1.5 text-center">
                      SUBJECT
                    </th>
                    <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center">
                      ENTERED
                    </th>
                    <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center">
                      SAT
                    </th>
                    <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center">
                      ABSENT
                    </th>
                    {data.scheme.labels.map((lbl) => (
                      <th
                        key={lbl}
                        colSpan={3}
                        className="border border-slate-300 px-2 py-1.5 text-center"
                      >
                        {lbl}
                      </th>
                    ))}
                    <th colSpan={2} className="border border-slate-300 px-2 py-1.5 text-center">
                      PASS RATES %
                    </th>
                  </tr>
                  <tr className="bg-slate-100 text-slate-800 font-bold uppercase">
                    <th className="border border-slate-300 px-1.5 py-1 text-center">M</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">F</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">T</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">M</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">F</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">T</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">M</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">F</th>
                    <th className="border border-slate-300 px-1.5 py-1 text-center">T</th>
                    {data.scheme.labels.map((lbl) => (
                      <Fragment key={lbl}>
                        <th className="border border-slate-300 px-1.5 py-1 text-center">M</th>
                        <th className="border border-slate-300 px-1.5 py-1 text-center">F</th>
                        <th className="border border-slate-300 px-1.5 py-1 text-center">T</th>
                      </Fragment>
                    ))}
                    <th className="border border-slate-300 px-2 py-1 text-center whitespace-nowrap">
                      {data.scheme.passLabel1}
                    </th>
                    <th className="border border-slate-300 px-2 py-1 text-center whitespace-nowrap">
                      {data.scheme.passLabel2}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr key={row.subjectId} className="hover:bg-slate-50">
                      <td className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold min-w-[130px] text-slate-900">
                        {row.subjectName}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                        {row.mEnt}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                        {row.fEnt}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center font-semibold">
                        {row.mEnt + row.fEnt}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                        {row.mSat}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                        {row.fSat}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center font-semibold">
                        {row.mSat + row.fSat}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                        {row.mAbs}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                        {row.fAbs}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1.5 text-center font-semibold">
                        {row.mAbs + row.fAbs}
                      </td>
                      {data.scheme.labels.map((lbl) => {
                        const cell = row.dist[lbl] ?? { m: 0, f: 0 };
                        return (
                          <Fragment key={lbl}>
                            <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                              {cell.m}
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1.5 text-center">
                              {cell.f}
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1.5 text-center font-semibold">
                              {cell.m + cell.f}
                            </td>
                          </Fragment>
                        );
                      })}
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-bold text-slate-900">
                        {row.pass1Rate}%
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-bold text-slate-900">
                        {row.pass2Rate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="p-6 text-center text-xs text-slate-500">
            No assigned subjects found for {gradeLevel} {className}.
          </div>
        )}

        {/* Print Footer Info */}
        <div className="hidden print-only-flex justify-between text-[9px] border-t border-slate-300 pt-1.5 mt-4">
          <span>Platform: edulincore.site</span>
          <span>Module: Teacher Performance Analysis</span>
        </div>
      </div>
    </div>
  );
}
