import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Download, Printer } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.tsx';
import { apiRequest } from '../../../lib/api.ts';
import { getMarkScheduleRemark } from '../../../lib/grading.ts';
import { StudentReportCard } from '../../../types/edulincore.ts';

interface FiltersData {
  years: string[];
  grades: string[];
  classesByGrade: Record<string, string[]>;
}

interface SubjectMeta {
  subjectId: number;
  subjectName: string;
  shortName: string;
}

export function ItScoreSheetPage() {
  const { idToken } = useAuth();
  const [filters, setFilters] = useState<FiltersData>({
    years: ['2026'],
    grades: [],
    classesByGrade: {},
  });
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [grade, setGrade] = useState('');
  const [className, setClassName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [schoolName, setSchoolName] = useState('UNKNOWN SCHOOL');
  const [isPrimary, setIsPrimary] = useState(false);
  const [subjects, setSubjects] = useState<SubjectMeta[]>([]);
  const [reports, setReports] = useState<StudentReportCard[]>([]);

  useEffect(() => {
    if (!idToken) return;
    apiRequest<FiltersData>('/api/it/reports/filters', { token: idToken })
      .then((res) => {
        const cleanGrades = (res.grades || []).filter((x) => x.trim() !== '77');
        setFilters({ ...res, grades: cleanGrades });
        const y = res.years[0] || '2026';
        const g = cleanGrades[0] || '';
        const c = (g && res.classesByGrade[g]?.[0]) || '';
        setYear(y);
        setGrade(g);
        setClassName(c);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load schedule filters.'));
  }, [idToken]);

  const loadScoreSheet = useCallback(async () => {
    if (!idToken || !grade || !className) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        academicYear: year,
        term,
        gradeLevel: grade,
        className,
      });
      const res = await apiRequest<{
        school?: { schoolName: string };
        isPrimary: boolean;
        subjects: SubjectMeta[];
        studentReports: StudentReportCard[];
      }>(`/api/it/reports/scoresheets?${params.toString()}`, { token: idToken });
      setSchoolName(res.school?.schoolName || 'UNKNOWN SCHOOL');
      setIsPrimary(Boolean(res.isPrimary));
      setSubjects(res.subjects || []);
      setReports(res.studentReports || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load mark schedule.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, grade, className]);

  useEffect(() => {
    loadScoreSheet();
  }, [loadScoreSheet]);

  const availableClasses = filters.classesByGrade[grade] || [];

  // Determine which assessment sub-columns (T1, T2, END) have actual recorded values
  const activeCols = {
    T1: reports.some((r) => r.subjects.some((s) => s.test1 !== '-' && s.test1 !== '')),
    T2: reports.some((r) => r.subjects.some((s) => s.test2 !== '-' && s.test2 !== '')),
    END: reports.some((r) => r.subjects.some((s) => s.endOfTerm !== '-' && s.endOfTerm !== '')),
  };
  const anyMarksRecorded = activeCols.T1 || activeCols.T2 || activeCols.END;
  const colSpanPerSub = Math.max(
    1,
    [activeCols.T1, activeCols.T2, activeCols.END].filter(Boolean).length
  );
  const maxPossibleTotal = subjects.length * 100;

  // Rank descending by overall average (matching scoresheets_193a8ad7.php)
  const rankedStudents = [...reports].sort(
    (a, b) => (b.overallAverage ?? -1) - (a.overallAverage ?? -1)
  );

  const assessedReports = reports.filter((r) => typeof r.overallAverage === 'number');
  const classMeanAverage =
    assessedReports.length > 0
      ? Math.round(
          (assessedReports.reduce((acc, r) => acc + (r.overallAverage ?? 0), 0) /
            assessedReports.length) *
            10
        ) / 10
      : 0;

  const gaugeColor =
    classMeanAverage < 50
      ? 'bg-[#ff1744]'
      : classMeanAverage < 70
        ? 'bg-[#ff9100]'
        : 'bg-[#00e676]';

  const sectionLabel = isPrimary ? 'PRIMARY SECTION' : 'SECONDARY SECTION';

  const exportCsv = () => {
    if (!rankedStudents.length) return;
    const headers = ['SN', 'Student ID', 'Pupil Name', 'Gender'];
    for (const s of subjects) {
      const code = (s.shortName || s.subjectName).toUpperCase();
      if (activeCols.T1) headers.push(`${code} T1`);
      if (activeCols.T2) headers.push(`${code} T2`);
      if (activeCols.END) headers.push(`${code} END`);
    }
    headers.push('TOTAL OBTAINED', 'OUT OF', 'AV %', 'RANK', 'REMARKS');

    let rankNum = 1;
    const lines = [headers.join(',')];
    rankedStudents.forEach((st, idx) => {
      const hasMarks = (st.subjectsAssessed ?? 0) > 0;
      const row: string[] = [
        String(idx + 1),
        `"${st.studentIdNumber}"`,
        `"${st.fullName.toUpperCase()}"`,
        st.gender.charAt(0).toUpperCase(),
      ];
      for (const s of subjects) {
        const subMark = st.subjects.find((x) => x.subjectId === s.subjectId);
        if (activeCols.T1) row.push(subMark?.test1 ?? '-');
        if (activeCols.T2) row.push(subMark?.test2 ?? '-');
        if (activeCols.END) row.push(subMark?.endOfTerm ?? '-');
      }
      row.push(
        hasMarks ? String(st.totalMarks ?? 0) : '-',
        hasMarks ? String(maxPossibleTotal) : '-',
        hasMarks && st.overallAverage !== null ? `${st.overallAverage}%` : '-',
        hasMarks ? String(rankNum++) : '-',
        getMarkScheduleRemark(st.overallAverage, isPrimary)
      );
      lines.push(row.join(','));
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MarkSchedule_${grade}_${className}_${term}_${year}.csv`.replace(/\s+/g, '_');
    a.click();
    URL.revokeObjectURL(url);
  };

  let rankCounter = 1;

  return (
    <div className="space-y-5">
      {/* Configuration Filter Card (exact scoresheets_193a8ad7.php structure) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
          <h2 className="text-base font-bold text-[#2563eb]">Mark Schedule Configuration</h2>
          {anyMarksRecorded && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>EXPORT CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PRINT SCHEDULE</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 items-end">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              GRADE LEVEL
            </label>
            <select
              value={grade}
              onChange={(e) => {
                const nextGrade = e.target.value;
                setGrade(nextGrade);
                setClassName(filters.classesByGrade[nextGrade]?.[0] || '');
              }}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="">Select Grade</option>
              {filters.grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              CLASS
            </label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              {availableClasses.length === 0 ? (
                <option value="">No classes available</option>
              ) : (
                availableClasses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              YEAR
            </label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              {(filters.years.length ? filters.years : ['2026']).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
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

          <div className="col-span-2">
            <button
              type="button"
              onClick={loadScoreSheet}
              className="w-full px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              GENERATE SCHEDULE
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="no-print p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadScoreSheet}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!grade || !className ? (
        <div className="no-print bg-sky-50 border border-sky-200 rounded-xl p-6 text-center text-sm font-medium text-sky-900">
          Please select a valid Grade, Class, Academic Year, and Term configuration to generate the official mark schedule.
        </div>
      ) : loading ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Compiling class mark schedule...
        </div>
      ) : !anyMarksRecorded ? (
        <div className="no-print bg-amber-50 border-2 border-dashed border-amber-500 rounded-xl p-6 text-center shadow-xs">
          <div className="inline-flex items-center gap-2 text-base font-bold text-amber-900 mb-1">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>No Marks Recorded Yet</span>
          </div>
          <p className="text-xs text-slate-600">
            No assessment marks have been entered for{' '}
            <strong>
              {grade} - {className}
            </strong>{' '}
            for{' '}
            <strong>
              {term} ({year})
            </strong>
            . The mark schedule table is hidden until teachers submit marks.
          </p>
        </div>
      ) : (
        <div className="report-times-paper bg-white p-4 sm:p-6 rounded-xl border border-slate-200 print:border-none print:p-0">
          {/* Performance Gauge (Screen Only) */}
          <div className="no-print text-center mb-5">
            <div className="inline-block border-2 border-black rounded-xl p-4 min-w-[290px] sm:min-w-[340px] bg-white shadow-xs">
              <div className="text-[11px] font-bold text-slate-600 uppercase">
                OVERALL CLASS PERFORMANCE MEAN AVERAGE
              </div>
              <div className="bg-slate-200 h-6 rounded-full overflow-hidden my-2 border border-slate-400">
                <div
                  className={`h-full transition-all duration-700 ${gaugeColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, classMeanAverage))}%` }}
                />
              </div>
              <div className="text-2xl font-extrabold text-black">{classMeanAverage}%</div>
              {classMeanAverage < 50 && (
                <div className="mt-2 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded blink-alert">
                  PERFORMANCE WARNING: CLASS AVERAGE IS BELOW 50%!
                </div>
              )}
            </div>
          </div>

          {/* Official Template Header Layout */}
          <div className="text-center mb-3">
            <div className="text-sm font-bold mb-0.5">MINISTRY OF EDUCATION</div>
            <h3 className="text-lg font-extrabold uppercase tracking-wide mb-0.5">MARK SCHEDULE</h3>
            <div className="text-sm font-bold mb-2">
              SCHOOL NAME: {schoolName.toUpperCase()}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 border border-black px-3 py-2 bg-slate-100 print:bg-white text-[12px] font-bold">
              <div className="text-left">GRADE: {grade}</div>
              <div className="text-left">CLASS: {className}</div>
              <div className="sm:text-center">TERM: {term}</div>
              <div className="sm:text-center">TYPE: {sectionLabel}</div>
              <div className="sm:text-right">YEAR: {year}</div>
            </div>
          </div>

          {/* Bordered Mark Schedule Table */}
          <div className="overflow-x-auto border-2 border-black bg-white mt-3">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#f2f2f2]">
                  <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold w-9">
                    SN
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-black px-2 py-1.5 font-bold text-left min-w-[200px]"
                  >
                    PUPILS DETAILS
                    <br />
                    PUPIL&apos;S NAME
                  </th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold w-10">
                    GDR
                  </th>
                  {subjects.map((sub) => (
                    <th
                      key={sub.subjectId}
                      colSpan={colSpanPerSub}
                      className="border border-black px-1.5 py-1 font-bold text-center whitespace-nowrap"
                    >
                      {(sub.shortName || sub.subjectName).toUpperCase()}
                    </th>
                  ))}
                  <th
                    colSpan={5}
                    className="border border-black px-2 py-1 font-bold text-center bg-slate-200"
                  >
                    PERFORMANCE
                  </th>
                </tr>
                <tr className="bg-[#f2f2f2]">
                  {subjects.map((sub) => (
                    <FragmentSubHeaders
                      key={sub.subjectId}
                      activeCols={activeCols}
                    />
                  ))}
                  <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-14">
                    TOTAL OBTAINED
                  </th>
                  <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-12">
                    OUT OF
                  </th>
                  <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-14">
                    AV %
                  </th>
                  <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-12">
                    RANK
                  </th>
                  <th className="border border-black px-2 py-1 font-bold bg-slate-200 w-28">
                    REMARKS
                  </th>
                </tr>
              </thead>
              <tbody>
                {rankedStudents.map((st, idx) => {
                  const hasStudentMarks = (st.subjectsAssessed ?? 0) > 0;
                  const rankDisplay = hasStudentMarks ? rankCounter++ : '-';
                  return (
                    <tr key={st.enrollmentId} className="hover:bg-slate-50">
                      <td className="border border-black px-1.5 py-1 text-center">{idx + 1}</td>
                      <td className="border border-black px-2 py-1 text-left font-bold whitespace-nowrap">
                        {st.fullName.toUpperCase()}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-center">
                        {st.gender.charAt(0).toUpperCase() || '-'}
                      </td>
                      {subjects.map((sub) => {
                        const sm = st.subjects.find((x) => x.subjectId === sub.subjectId);
                        return (
                          <FragmentSubCells
                            key={sub.subjectId}
                            activeCols={activeCols}
                            t1={sm?.test1 ?? '-'}
                            t2={sm?.test2 ?? '-'}
                            end={sm?.endOfTerm ?? '-'}
                          />
                        );
                      })}
                      <td className="border border-black px-1.5 py-1 text-center font-bold">
                        {hasStudentMarks ? st.totalMarks : '-'}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-center text-slate-600">
                        {hasStudentMarks ? maxPossibleTotal : '-'}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-center font-bold bg-slate-50">
                        {hasStudentMarks && st.overallAverage !== null
                          ? `${st.overallAverage}%`
                          : '-'}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-center font-bold">
                        {rankDisplay}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-center text-[10px] font-bold">
                        {getMarkScheduleRemark(st.overallAverage, isPrimary)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Signatures & Generation Timestamp */}
          <div className="mt-10 text-center text-xs">
            <div className="grid grid-cols-3 gap-6">
              <div className="border-t-2 border-black pt-1.5 font-bold">
                Class Teacher&apos;s Signature
              </div>
              <div />
              <div className="border-t-2 border-black pt-1.5 font-bold">
                HEAD TEACHER / STAMP
              </div>
            </div>
            <div className="text-left mt-6 text-[11px] text-slate-600">
              Generated on: {new Date().toLocaleDateString('en-GB')} | EduLinCore Management System
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FragmentSubHeaders({
  activeCols,
}: {
  activeCols: { T1: boolean; T2: boolean; END: boolean };
}) {
  return (
    <>
      {activeCols.T1 && (
        <th className="border border-black px-1 py-1 font-bold w-9">T1</th>
      )}
      {activeCols.T2 && (
        <th className="border border-black px-1 py-1 font-bold w-9">T2</th>
      )}
      {activeCols.END && (
        <th className="border border-black px-1 py-1 font-bold w-11">END</th>
      )}
    </>
  );
}

function FragmentSubCells({
  activeCols,
  t1,
  t2,
  end,
}: {
  activeCols: { T1: boolean; T2: boolean; END: boolean };
  t1: string;
  t2: string;
  end: string;
}) {
  return (
    <>
      {activeCols.T1 && (
        <td className="border border-black px-1 py-1 text-center">{t1}</td>
      )}
      {activeCols.T2 && (
        <td className="border border-black px-1 py-1 text-center">{t2}</td>
      )}
      {activeCols.END && (
        <td className="border border-black px-1 py-1 text-center">{end}</td>
      )}
    </>
  );
}
