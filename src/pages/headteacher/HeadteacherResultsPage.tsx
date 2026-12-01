import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, Download, FileSpreadsheet, IdCard, Printer, RotateCcw, Search } from 'lucide-react';
import { PrintableReportCard } from '../../components/PrintableReportCard.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { ASSESSMENT_TYPES, getMarkScheduleRemark, TERMS } from '../../lib/grading.ts';
import { ItAnalysisClassTable, StudentReportCard } from '../../types/edulincore.ts';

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

interface AnalysisResponse {
  school?: { schoolName: string; district?: string | null };
  academicYear: string;
  term: string;
  gradeLevel: string;
  className: string;
  assessmentType: string;
  scheme: { labels: string[]; passLabel1: string; passLabel2: string };
  overallPassRate: number;
  qualityPassRate: number;
  chartData: Array<{ subject: string; passRate: number }>;
  classTables: ItAnalysisClassTable[];
}

export function HeadteacherResultsPage() {
  const { idToken } = useAuth();
  const [subTab, setSubTab] = useState<'schedule' | 'analysis' | 'cards'>('schedule');
  const [filters, setFilters] = useState<FiltersData>({
    years: ['2026'],
    grades: [],
    classesByGrade: {},
  });

  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [grade, setGrade] = useState('');
  const [className, setClassName] = useState('ALL');
  const [assessmentType, setAssessmentType] = useState<string>('End of Term Test');
  const [termCloses, setTermCloses] = useState('');
  const [nextTerm, setNextTerm] = useState('');
  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  // Consolidated Schedule & Cards Data
  const [schoolName, setSchoolName] = useState('SCHOOL');
  const [isPrimary, setIsPrimary] = useState(false);
  const [subjects, setSubjects] = useState<SubjectMeta[]>([]);
  const [reports, setReports] = useState<StudentReportCard[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!idToken) return;
    apiRequest<FiltersData>('/api/headteacher/reports/filters', { token: idToken })
      .then((res) => {
        setFilters(res);
        setYear(res.years[0] || '2026');
        const valid = res.grades.filter((g) => g.trim() !== '77');
        setGrade(valid[0] || res.grades[0] || '');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load result filters.'));
  }, [idToken]);

  const loadData = useCallback(async () => {
    if (!idToken || !grade) return;
    setLoading(true);
    setError('');
    try {
      if (subTab === 'schedule' || subTab === 'cards') {
        const params = new URLSearchParams({
          academicYear: year,
          term,
          gradeLevel: grade,
          className: className || 'ALL',
        });
        const res = await apiRequest<{
          school?: { schoolName: string };
          isPrimary: boolean;
          subjects: SubjectMeta[];
          studentReports: StudentReportCard[];
        }>(`/api/headteacher/reports/consolidated?${params.toString()}`, { token: idToken });
        setSchoolName(res.school?.schoolName || 'SCHOOL');
        setIsPrimary(Boolean(res.isPrimary));
        setSubjects(res.subjects || []);
        setReports(res.studentReports || []);
      } else {
        const params = new URLSearchParams({
          academicYear: year,
          gradeLevel: grade,
          assessmentType,
        });
        if (className && className !== 'ALL') params.set('className', className);
        if (term) params.set('term', term);
        const res = await apiRequest<AnalysisResponse>(
          `/api/headteacher/reports/analysis?${params.toString()}`,
          { token: idToken }
        );
        setAnalysis(res);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load consolidated results.');
    } finally {
      setLoading(false);
    }
  }, [idToken, subTab, year, term, grade, className, assessmentType]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const validGrades = filters.grades.filter((g) => g.trim() !== '77');
  const availableClasses = filters.classesByGrade[grade] || [];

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

  const rankedStudents = [...reports].sort(
    (a, b) => (b.overallAverage ?? -1) - (a.overallAverage ?? -1)
  );
  const assessedReports = reports.filter((r) => typeof r.overallAverage === 'number');
  const meanAvg =
    assessedReports.length > 0
      ? Math.round(
          (assessedReports.reduce((acc, r) => acc + (r.overallAverage ?? 0), 0) /
            assessedReports.length) *
            10
        ) / 10
      : 0;

  const filteredCards = appliedSearch.trim()
    ? reports.filter(
        (r) =>
          r.fullName.toLowerCase().includes(appliedSearch.trim().toLowerCase()) ||
          r.studentIdNumber.toLowerCase().includes(appliedSearch.trim().toLowerCase())
      )
    : reports;

  const exportCsv = () => {
    if (!rankedStudents.length) return;
    const headers = ['SN', 'Student ID', 'Pupil Name', 'Class', 'Gender'];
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
        `"${st.className}"`,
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
    a.download = `Consolidated_${grade}_${className}_${term}_${year}.csv`.replace(/\s+/g, '_');
    a.click();
    URL.revokeObjectURL(url);
  };

  let rankCounter = 1;

  return (
    <div className="space-y-5">
      {/* Header + Sub-View Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Consolidated Results &amp; Official Reports
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect consolidated grade-wide mark schedules, official subject analysis, and printable
            learner report cards.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setSubTab('schedule')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'schedule' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Consolidated Schedule</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('analysis')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'analysis' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Performance Analysis</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'cards' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <IdCard className="w-3.5 h-3.5" />
            <span>Report Cards</span>
          </button>
        </div>
      </div>

      {/* Shared Configuration Filter Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
          <div>
            <label htmlFor="ht-res-grade" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              GRADE LEVEL
            </label>
            <select
              id="ht-res-grade"
              value={grade}
              onChange={(e) => {
                setGrade(e.target.value);
                setClassName('ALL');
              }}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="">Select Grade</option>
              {validGrades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ht-res-class" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              CLASS STREAM
            </label>
            <select
              id="ht-res-class"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="ALL">All Classes (Consolidated)</option>
              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ht-res-year" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">YEAR</label>
            <select
              id="ht-res-year"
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
            <label htmlFor="ht-res-term" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">TERM</label>
            <select
              id="ht-res-term"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              {TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {subTab === 'analysis' ? (
            <div>
              <label htmlFor="ht-res-assessment" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                ASSESSMENT
              </label>
              <select
                id="ht-res-assessment"
                value={assessmentType}
                onChange={(e) => setAssessmentType(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {ASSESSMENT_TYPES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          ) : subTab === 'cards' ? (
            <div className="flex gap-2 col-span-1">
              <div className="w-full">
                <label htmlFor="ht-res-closes" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  TERM CLOSES
                </label>
                <input
                  id="ht-res-closes"
                  type="date"
                  value={termCloses}
                  onChange={(e) => setTermCloses(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>
          ) : (
            <div />
          )}

          <div className="flex gap-2">
            {subTab === 'schedule' && anyMarksRecorded && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                document.body.classList.remove('print-single');
                window.print();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{subTab === 'cards' ? 'Print All' : 'Print'}</span>
            </button>
          </div>
        </div>

        {subTab === 'cards' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100 items-end">
            <div className="md:col-span-3">
              <label htmlFor="ht-res-next" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                NEXT TERM OPENS
              </label>
              <input
                id="ht-res-next"
                type="date"
                value={nextTerm}
                onChange={(e) => setNextTerm(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div className="md:col-span-9">
              <label htmlFor="ht-res-search" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                SEARCH LEARNER
              </label>
              <div className="flex gap-2">
                <input
                  id="ht-res-search"
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setAppliedSearch(searchText);
                  }}
                  placeholder="Type student name or Student ID..."
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={() => setAppliedSearch(searchText)}
                  className="px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Filter</span>
                </button>
                {appliedSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchText('');
                      setAppliedSearch('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="no-print p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!grade ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Select a Grade Level above to inspect consolidated results.
        </div>
      ) : loading ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Compiling consolidated academic records...
        </div>
      ) : subTab === 'schedule' ? (
        !anyMarksRecorded ? (
          <div className="no-print bg-amber-50 border-2 border-dashed border-amber-400 rounded-xl p-6 text-center">
            <div className="inline-flex items-center gap-2 text-base font-bold text-amber-900 mb-1">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span>No Marks Recorded Yet</span>
            </div>
            <p className="text-xs text-slate-600">
              No assessment marks have been entered for {grade} ({className === 'ALL' ? 'All Classes' : className}) in {term} {year}.
            </p>
          </div>
        ) : (
          <div className="report-times-paper bg-white p-4 sm:p-6 rounded-xl border border-slate-200 print:border-none print:p-0">
            <div className="no-print text-center mb-5">
              <div className="inline-block border-2 border-black rounded-xl p-4 min-w-[300px] bg-white shadow-xs">
                <div className="text-[11px] font-bold text-slate-600 uppercase">
                  CONSOLIDATED MEAN AVERAGE ({grade} &middot; {className === 'ALL' ? 'ALL CLASSES' : className})
                </div>
                <div className="bg-slate-200 h-5 rounded-full overflow-hidden my-2 border border-slate-400">
                  <div
                    className={`h-full ${
                      meanAvg < 50 ? 'bg-[#ff1744]' : meanAvg < 70 ? 'bg-[#ff9100]' : 'bg-[#00e676]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, meanAvg))}%` }}
                  />
                </div>
                <div className="text-2xl font-extrabold text-black tabular-nums">{meanAvg}%</div>
              </div>
            </div>

            <div className="text-center mb-3">
              <div className="text-sm font-bold mb-0.5">MINISTRY OF EDUCATION</div>
              <h3 className="text-lg font-extrabold uppercase tracking-wide mb-0.5">
                CONSOLIDATED MARK SCHEDULE
              </h3>
              <div className="text-sm font-bold mb-2">SCHOOL NAME: {schoolName.toUpperCase()}</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 border border-black px-3 py-2 bg-slate-100 print:bg-white text-[12px] font-bold">
                <div className="text-left">GRADE: {grade}</div>
                <div className="text-left">CLASS: {className === 'ALL' ? 'ALL STREAMS' : className}</div>
                <div className="sm:text-center">TERM: {term}</div>
                <div className="sm:text-center">
                  TYPE: {isPrimary ? 'PRIMARY SECTION' : 'SECONDARY SECTION'}
                </div>
                <div className="sm:text-right">YEAR: {year}</div>
              </div>
            </div>

            <div className="overflow-x-auto border-2 border-black bg-white mt-3">
              <table className="w-full border-collapse text-[11px] tabular-nums">
                <thead>
                  <tr className="bg-[#f2f2f2]">
                    <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold w-9">
                      SN
                    </th>
                    <th rowSpan={2} className="border border-black px-2 py-1.5 font-bold text-left min-w-[185px]">
                      PUPIL&apos;S NAME
                    </th>
                    {className === 'ALL' && (
                      <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold w-14">
                        CLS
                      </th>
                    )}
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
                    <th colSpan={5} className="border border-black px-2 py-1 font-bold text-center bg-slate-200">
                      PERFORMANCE
                    </th>
                  </tr>
                  <tr className="bg-[#f2f2f2]">
                    {subjects.map((sub) => (
                      <SubHeaders key={sub.subjectId} activeCols={activeCols} />
                    ))}
                    <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-14">TOT</th>
                    <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-12">OUT OF</th>
                    <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-14">AV %</th>
                    <th className="border border-black px-1.5 py-1 font-bold bg-slate-200 w-12">RANK</th>
                    <th className="border border-black px-2 py-1 font-bold bg-slate-200 w-24">REMARKS</th>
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
                        {className === 'ALL' && (
                          <td className="border border-black px-1.5 py-1 text-center">
                            {st.className}
                          </td>
                        )}
                        <td className="border border-black px-1.5 py-1 text-center">
                          {st.gender.charAt(0).toUpperCase() || '-'}
                        </td>
                        {subjects.map((sub) => {
                          const sm = st.subjects.find((x) => x.subjectId === sub.subjectId);
                          return (
                            <SubCells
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
                          {hasStudentMarks && st.overallAverage !== null ? `${st.overallAverage}%` : '-'}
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
          </div>
        )
      ) : subTab === 'analysis' && analysis ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 uppercase">
                Overall Pass Rate ({analysis.scheme.passLabel2})
              </div>
              <div className="text-3xl font-extrabold text-[#1e3a8a] tabular-nums mt-1">
                {analysis.overallPassRate}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 uppercase">
                Quality Index ({analysis.scheme.passLabel1})
              </div>
              <div className="text-3xl font-extrabold text-blue-600 tabular-nums mt-1">
                {analysis.qualityPassRate}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 uppercase">Assessment Window</div>
              <div className="text-base font-extrabold text-slate-900 mt-1">
                {analysis.gradeLevel} &middot; {analysis.term || 'All Terms'} {analysis.academicYear}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{analysis.assessmentType}</div>
            </div>
          </div>

          {analysis.classTables.map((table) => (
            <div key={table.className} className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
              <h3 className="text-xs font-extrabold uppercase text-slate-900 border-b border-slate-200 pb-2 mb-3">
                CLASS: {table.className.toUpperCase()} PERFORMANCE SUMMARY
              </h3>
              {table.rows.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center">
                  No subject marks recorded for {grade} {table.className}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[10px] tabular-nums">
                    <thead>
                      <tr className="bg-[#0f172a] text-white text-center">
                        <th rowSpan={2} className="border border-black px-1.5 py-1.5">SN</th>
                        <th rowSpan={2} className="border border-black px-2 py-1.5 text-left">SUBJECT</th>
                        <th colSpan={3} className="border border-black px-1 py-1">ENTERED</th>
                        <th colSpan={3} className="border border-black px-1 py-1">SAT</th>
                        <th colSpan={3} className="border border-black px-1 py-1 bg-rose-900 text-rose-100">ABSENT</th>
                        {analysis.scheme.labels.map((lbl) => (
                          <th key={lbl} colSpan={3} className="border border-black px-1 py-1">{lbl}</th>
                        ))}
                        <th colSpan={2} className="border border-black px-1 py-1">PASS %</th>
                      </tr>
                      <tr className="bg-[#0f172a] text-white text-center">
                        <th>M</th><th>F</th><th>T</th>
                        <th>M</th><th>F</th><th>T</th>
                        <th className="bg-rose-900 text-rose-100">M</th>
                        <th className="bg-rose-900 text-rose-100">F</th>
                        <th className="bg-rose-900 text-rose-100">T</th>
                        {analysis.scheme.labels.map((lbl) => (
                          <BucketHeaders key={lbl} />
                        ))}
                        <th>{analysis.scheme.passLabel1}</th>
                        <th>{analysis.scheme.passLabel2}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((r, idx) => (
                        <tr key={r.subjectId} className="text-center font-semibold">
                          <td className="border border-slate-300 px-1 py-1">{idx + 1}</td>
                          <td className="border border-slate-300 px-2 py-1 text-left font-bold bg-slate-100 whitespace-nowrap">
                            {r.subjectName}
                          </td>
                          <td className="border border-slate-300 px-1 py-1">{r.mEnt}</td>
                          <td className="border border-slate-300 px-1 py-1">{r.fEnt}</td>
                          <td className="border border-slate-300 px-1 py-1">{r.mEnt + r.fEnt}</td>
                          <td className="border border-slate-300 px-1 py-1">{r.mSat}</td>
                          <td className="border border-slate-300 px-1 py-1">{r.fSat}</td>
                          <td className="border border-slate-300 px-1 py-1">{r.mSat + r.fSat}</td>
                          <td className="border border-slate-300 px-1 py-1 bg-rose-50 text-rose-700">{r.mAbs}</td>
                          <td className="border border-slate-300 px-1 py-1 bg-rose-50 text-rose-700">{r.fAbs}</td>
                          <td className="border border-slate-300 px-1 py-1 bg-rose-50 text-rose-700">{r.mAbs + r.fAbs}</td>
                          {analysis.scheme.labels.map((lbl) => {
                            const b = r.dist[lbl] || { m: 0, f: 0 };
                            return <BucketCells key={lbl} m={b.m} f={b.f} />;
                          })}
                          <td className="border border-slate-300 px-1.5 py-1 font-bold text-[#2563eb] bg-blue-50">
                            {r.pass1Rate}%
                          </td>
                          <td className="border border-slate-300 px-1.5 py-1 font-bold text-[#2563eb] bg-blue-50">
                            {r.pass2Rate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : subTab === 'cards' ? (
        filteredCards.length === 0 ? (
          <div className="no-print bg-amber-50 border border-amber-200 rounded-xl p-6 text-center text-sm font-semibold text-amber-800">
            No learners found matching your filter.
          </div>
        ) : (
          <div className="space-y-6">
            {filteredCards.map((rep) => (
              <PrintableReportCard
                key={rep.enrollmentId}
                report={rep}
                schoolNameFallback={schoolName}
                termLabel={term}
                showPrintButton
                termCloses={termCloses}
                nextTermOpens={nextTerm}
              />
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}

function SubHeaders({ activeCols }: { activeCols: { T1: boolean; T2: boolean; END: boolean } }) {
  return (
    <>
      {activeCols.T1 && <th className="border border-black px-1 py-1 font-bold w-9">T1</th>}
      {activeCols.T2 && <th className="border border-black px-1 py-1 font-bold w-9">T2</th>}
      {activeCols.END && <th className="border border-black px-1 py-1 font-bold w-11">END</th>}
    </>
  );
}

function SubCells({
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
      {activeCols.T1 && <td className="border border-black px-1 py-1 text-center">{t1}</td>}
      {activeCols.T2 && <td className="border border-black px-1 py-1 text-center">{t2}</td>}
      {activeCols.END && <td className="border border-black px-1 py-1 text-center">{end}</td>}
    </>
  );
}

function BucketHeaders() {
  return (
    <>
      <th className="border border-black px-0.5 py-1">M</th>
      <th className="border border-black px-0.5 py-1">F</th>
      <th className="border border-black px-0.5 py-1">T</th>
    </>
  );
}

function BucketCells({ m, f }: { m: number; f: number }) {
  return (
    <>
      <td className="border border-slate-300 px-0.5 py-1">{m}</td>
      <td className="border border-slate-300 px-0.5 py-1">{f}</td>
      <td className="border border-slate-300 px-0.5 py-1">{m + f}</td>
    </>
  );
}
