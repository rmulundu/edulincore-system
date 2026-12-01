import { useCallback, useEffect, useState } from 'react';
import { Printer, RotateCcw, Search } from 'lucide-react';
import { PrintableReportCard } from '../../../components/PrintableReportCard.tsx';
import { useAuth } from '../../../context/AuthContext.tsx';
import { apiRequest } from '../../../lib/api.ts';
import { StudentReportCard } from '../../../types/edulincore.ts';

interface FiltersData {
  years: string[];
  grades: string[];
  classesByGrade: Record<string, string[]>;
}

export function ItReportCardsPage() {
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
  const [termCloses, setTermCloses] = useState('');
  const [nextTerm, setNextTerm] = useState('');
  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [reports, setReports] = useState<StudentReportCard[]>([]);
  const [schoolName, setSchoolName] = useState('');

  useEffect(() => {
    if (!idToken) return;
    apiRequest<FiltersData>('/api/it/reports/filters', { token: idToken })
      .then((res) => {
        setFilters(res);
        const y = res.years[0] || '2026';
        const g = res.grades.filter((x) => x.trim() !== '77')[0] || '';
        const c = (g && res.classesByGrade[g]?.[0]) || '';
        setYear(y);
        setGrade(g);
        setClassName(c);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load report filters.'));
  }, [idToken]);

  const loadCards = useCallback(async () => {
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
        studentReports?: StudentReportCard[];
      }>(`/api/it/reports/reportcards?${params.toString()}`, { token: idToken });
      setReports(res.studentReports || []);
      setSchoolName(res.school?.schoolName || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to generate report cards.');
    } finally {
      setLoading(false);
    }
  }, [idToken, year, term, grade, className]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const validGrades = filters.grades.filter((g) => g.trim() !== '77');
  const availableClasses = filters.classesByGrade[grade] || [];

  const filteredReports = appliedSearch.trim()
    ? reports.filter((r) =>
        r.fullName.toLowerCase().includes(appliedSearch.trim().toLowerCase()) ||
        r.studentIdNumber.toLowerCase().includes(appliedSearch.trim().toLowerCase())
      )
    : reports;

  const handlePrintAll = () => {
    document.body.classList.remove('print-single');
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Configuration Filter Card (exact reportcards_64841c81.php structure) */}
      <div className="no-print bg-white border border-slate-300 rounded-lg p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <h2 className="text-base font-bold text-[#0369a1]">Report Card Configuration</h2>
          {filteredReports.length > 0 && (
            <button
              type="button"
              onClick={handlePrintAll}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PRINT ALL</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-[#0369a1] uppercase mb-1">
              GRADE
            </label>
            <select
              value={grade}
              onChange={(e) => {
                const nextGrade = e.target.value;
                setGrade(nextGrade);
                const firstClass = filters.classesByGrade[nextGrade]?.[0] || '';
                setClassName(firstClass);
              }}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-900"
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
            <label className="block text-[11px] font-bold text-[#0369a1] uppercase mb-1">
              CLASS
            </label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-900"
            >
              <option value="">Select Class</option>
              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#0369a1] uppercase mb-1">
              TERM
            </label>
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-900"
            >
              <option value="Term 1">Term 1</option>
              <option value="Term 2">Term 2</option>
              <option value="Term 3">Term 3</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#0369a1] uppercase mb-1">
              YEAR
            </label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-900"
            >
              {(filters.years.length ? filters.years : ['2026']).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#0369a1] uppercase mb-1">
              TERM CLOSES
            </label>
            <input
              type="date"
              value={termCloses}
              onChange={(e) => setTermCloses(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#0369a1] uppercase mb-1">
              NEXT TERM
            </label>
            <input
              type="date"
              value={nextTerm}
              onChange={(e) => setNextTerm(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 mt-3 items-end">
          <div className="md:col-span-8">
            <label className="block text-[11px] font-bold text-[#0369a1] uppercase mb-1">
              SEARCH PUPIL NAME
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setAppliedSearch(searchText);
                }}
                placeholder="Type student full name..."
                className="flex-1 px-3 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-900"
              />
              <button
                type="button"
                onClick={() => setAppliedSearch(searchText)}
                className="px-3 py-1.5 border border-sky-500 text-sky-700 hover:bg-sky-500 hover:text-white rounded text-xs font-bold transition-colors cursor-pointer"
                title="Search Pupil"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              {appliedSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchText('');
                    setAppliedSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-4">
            <button
              type="button"
              onClick={() => {
                setAppliedSearch(searchText);
                loadCards();
              }}
              className="w-full px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Apply Settings
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="no-print p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadCards}
            className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!grade || !className ? (
        <div className="no-print bg-sky-50 border border-sky-200 rounded-lg p-6 text-center text-sm font-bold text-sky-900">
          Please select both a Grade and a Class to view report cards.
        </div>
      ) : loading ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Generating official progress reports...
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-lg p-6 text-center text-sm font-bold text-amber-800">
          No students found matching your criteria.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredReports.map((rep) => (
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
      )}
    </div>
  );
}
