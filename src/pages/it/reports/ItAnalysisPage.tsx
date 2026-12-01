import { useCallback, useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { ResultComparisonAnalyticsSection } from '../../../components/ResultComparisonAnalyticsSection.tsx';
import { useAuth } from '../../../context/AuthContext.tsx';
import { apiRequest } from '../../../lib/api.ts';
import { ASSESSMENT_TYPES } from '../../../lib/grading.ts';
import { ItAnalysisClassTable } from '../../../types/edulincore.ts';

interface FiltersData {
  years: string[];
  grades: string[];
  classesByGrade: Record<string, string[]>;
}

interface AnalysisResponse {
  school?: { schoolName: string; district?: string | null };
  academicYear: string;
  term: string;
  gradeLevel: string;
  className: string;
  assessmentType: string;
  scheme: {
    labels: string[];
    passLabel1: string;
    passLabel2: string;
  };
  overallPassRate: number;
  qualityPassRate: number;
  chartData: Array<{ subject: string; passRate: number }>;
  classTables: ItAnalysisClassTable[];
}

export function ItAnalysisPage() {
  const { idToken } = useAuth();
  const [filters, setFilters] = useState<FiltersData>({
    years: ['2026'],
    grades: [],
    classesByGrade: {},
  });
  const [grade, setGrade] = useState('');
  const [className, setClassName] = useState('');
  const [year, setYear] = useState('2026');
  const [term, setTerm] = useState('');
  const [assessmentType, setAssessmentType] = useState<string>('Test 1');

  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Editable dialogue notes (ready for printable Dialogue & Intervention Track)
  const [syllabusNotes, setSyllabusNotes] = useState('');
  const [qualityNotes, setQualityNotes] = useState('');
  const [successNotes, setSuccessNotes] = useState('');
  const [remedialNotes, setRemedialNotes] = useState('');

  useEffect(() => {
    if (!idToken) return;
    apiRequest<FiltersData>('/api/it/reports/filters', { token: idToken })
      .then((res) => {
        const cleanGrades = (res.grades || []).filter((x) => x.trim() !== '77');
        setFilters({ ...res, grades: cleanGrades });
        setYear(res.years[0] || '2026');
        setGrade(cleanGrades[0] || '');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load analysis filters.'));
  }, [idToken]);

  const loadAnalysis = useCallback(async () => {
    if (!idToken || !grade) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        academicYear: year,
        gradeLevel: grade,
        assessmentType,
      });
      if (className) params.set('className', className);
      if (term) params.set('term', term);

      const res = await apiRequest<AnalysisResponse>(
        `/api/it/reports/analysis?${params.toString()}`,
        { token: idToken }
      );
      setAnalysis(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load analysis report.');
    } finally {
      setLoading(false);
    }
  }, [idToken, grade, className, year, term, assessmentType]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  const availableClasses = filters.classesByGrade[grade] || [];

  return (
    <div className="space-y-5">
      <div className="no-print">
        <ResultComparisonAnalyticsSection
          endpoint="/api/it/reports/analytics/comparison"
          title="School Year Comparison (2025–2026) & Same-Grade Term-by-Gender Trends"
          subtitle="School-wide multi-year comparison and same-grade Term 1–3 gender analytics for Senior & Assistant School IT."
        />
      </div>

      {/* Top Filter Bar matching analysis_623ee4bc.php */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              GRADE LEVEL
            </label>
            <select
              value={grade}
              onChange={(e) => {
                setGrade(e.target.value);
                setClassName('');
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
              <option value="">All Classes</option>
              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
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
              <option value="">All Terms</option>
              <option value="Term 1">Term 1</option>
              <option value="Term 2">Term 2</option>
              <option value="Term 3">Term 3</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              ASSESSMENT
            </label>
            <select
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

          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadAnalysis}
              className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              REFRESH
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold inline-flex items-center justify-center cursor-pointer"
              title="Print Analysis Report"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="no-print p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadAnalysis}
            className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!grade ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Select a Grade Level above to generate performance analysis and intervention tracking.
        </div>
      ) : loading ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Calculating gender-disaggregated grade distributions...
        </div>
      ) : analysis ? (
        <div className="space-y-6">
          {/* Print-only Ministry Header */}
          <div className="hidden print-only-block text-center mb-3">
            <h1 className="text-xl font-black underline mb-1">MINISTRY OF EDUCATION</h1>
            <h4 className="text-base font-bold">Learner Performance Analysis Report</h4>
            <p className="text-xs font-bold uppercase mt-0.5">
              {analysis.school?.schoolName || 'School'} | {analysis.gradeLevel} |{' '}
              {analysis.academicYear} {analysis.term || 'All Terms'} ({analysis.assessmentType})
            </p>
          </div>

          {/* Analytics Summary Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-3 bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col justify-center">
              <div className="text-xs font-bold text-slate-500 uppercase">
                Overall Pass Rate ({analysis.scheme.passLabel2})
              </div>
              <div className="text-3xl font-extrabold text-[#2563eb] tabular-nums mt-1">
                {analysis.overallPassRate}%
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-3">
                <div
                  className="h-full bg-[#7c3aed] transition-all duration-500"
                  style={{ width: `${Math.min(100, analysis.overallPassRate)}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-500 mt-2">
                Quality Index ({analysis.scheme.passLabel1}):{' '}
                <strong className="text-slate-800">{analysis.qualityPassRate}%</strong>
              </div>
            </div>

            {/* Responsive SVG Bar Chart matching Chart.js Subject Quality Index */}
            <div className="lg:col-span-9 bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
              <div className="text-xs font-bold text-slate-600 uppercase mb-2">
                Subject Quality Index ({analysis.scheme.passLabel1}) %
              </div>
              {analysis.chartData.length === 0 ? (
                <div className="h-36 flex items-center justify-center text-xs text-slate-400">
                  No assessed subject marks recorded for this filter.
                </div>
              ) : (
                <SubjectBarChart data={analysis.chartData} />
              )}
            </div>
          </div>

          {/* Class Summary Tables */}
          {analysis.classTables.map((table) => (
            <div
              key={table.className}
              className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs"
            >
              <h3 className="text-xs font-extrabold uppercase text-slate-900 border-b border-slate-200 pb-2 mb-3">
                CLASS: {table.className.toUpperCase()} PERFORMANCE SUMMARY
              </h3>

              {table.rows.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center">
                  No subject assessment marks recorded for {grade} {table.className}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[10px]">
                    <thead>
                      <tr className="bg-[#0f172a] text-white text-center">
                        <th rowSpan={2} className="border border-black px-1.5 py-1.5">
                          SN
                        </th>
                        <th rowSpan={2} className="border border-black px-2 py-1.5 text-left">
                          SUBJECT
                        </th>
                        <th colSpan={3} className="border border-black px-1 py-1">
                          ENTERED
                        </th>
                        <th colSpan={3} className="border border-black px-1 py-1">
                          SAT
                        </th>
                        <th
                          colSpan={3}
                          className="border border-black px-1 py-1 bg-rose-900 text-rose-100"
                        >
                          ABSENT
                        </th>
                        {analysis.scheme.labels.map((lbl) => (
                          <th key={lbl} colSpan={3} className="border border-black px-1 py-1">
                            {lbl}
                          </th>
                        ))}
                        <th colSpan={2} className="border border-black px-1 py-1">
                          PASS %
                        </th>
                      </tr>
                      <tr className="bg-[#0f172a] text-white text-center">
                        <th>M</th>
                        <th>F</th>
                        <th>T</th>
                        <th>M</th>
                        <th>F</th>
                        <th>T</th>
                        <th className="bg-rose-900 text-rose-100">M</th>
                        <th className="bg-rose-900 text-rose-100">F</th>
                        <th className="bg-rose-900 text-rose-100">T</th>
                        {analysis.scheme.labels.map((lbl) => (
                          <BucketGenderHeaders key={lbl} />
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
                          <td className="border border-slate-300 px-1 py-1 bg-rose-50 text-rose-700">
                            {r.mAbs}
                          </td>
                          <td className="border border-slate-300 px-1 py-1 bg-rose-50 text-rose-700">
                            {r.fAbs}
                          </td>
                          <td className="border border-slate-300 px-1 py-1 bg-rose-50 text-rose-700">
                            {r.mAbs + r.fAbs}
                          </td>
                          {analysis.scheme.labels.map((lbl) => {
                            const b = r.dist[lbl] || { m: 0, f: 0 };
                            return (
                              <BucketGenderCells key={lbl} m={b.m} f={b.f} />
                            );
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

          {/* EdulinCore | Dialogue & Intervention Track */}
          <div className="border-2 border-black bg-white p-6">
            <h4 className="text-sm font-black uppercase text-black border-b-2 border-black pb-1.5 mb-5">
              EdulinCore | Dialogue &amp; Intervention Track
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <span className="block font-extrabold text-black text-xs mb-0.5">
                    1. Syllabus Coverage:
                  </span>
                  <p className="text-[11px] text-slate-500 mb-1">
                    Status of scheme of work completion and assessment frequency.
                  </p>
                  <textarea
                    rows={2}
                    value={syllabusNotes}
                    onChange={(e) => setSyllabusNotes(e.target.value)}
                    className="w-full border border-slate-300 bg-[#fcfcfc] p-2 text-xs text-slate-900 rounded-none focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <span className="block font-extrabold text-black text-xs mb-0.5">
                    2. Quality Control:
                  </span>
                  <p className="text-[11px] text-slate-500 mb-1">
                    Standard of test (Bloom&apos;s Taxonomy) and marking reliability.
                  </p>
                  <textarea
                    rows={2}
                    value={qualityNotes}
                    onChange={(e) => setQualityNotes(e.target.value)}
                    className="w-full border border-slate-300 bg-[#fcfcfc] p-2 text-xs text-slate-900 rounded-none focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="block font-extrabold text-black text-xs mb-0.5">
                    3. Success Evidence:
                  </span>
                  <p className="text-[11px] text-slate-500 mb-1">
                    Methodology used in subjects with high pass rates.
                  </p>
                  <textarea
                    rows={2}
                    value={successNotes}
                    onChange={(e) => setSuccessNotes(e.target.value)}
                    className="w-full border border-slate-300 bg-[#fcfcfc] p-2 text-xs text-slate-900 rounded-none focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <span className="block font-extrabold text-black text-xs mb-0.5">
                    4. Remedial Strategy:
                  </span>
                  <p className="text-[11px] text-slate-500 mb-1">
                    Specific interventions for the upcoming term.
                  </p>
                  <textarea
                    rows={2}
                    value={remedialNotes}
                    onChange={(e) => setRemedialNotes(e.target.value)}
                    className="w-full border border-slate-300 bg-[#fcfcfc] p-2 text-xs text-slate-900 rounded-none focus:outline-none focus:border-black"
                  />
                </div>
              </div>
            </div>

            <div className="mt-10 flex justify-around gap-8">
              <div className="w-60 text-center border-t-2 border-black pt-1.5 text-[10px] font-bold">
                CLASS TEACHER / GUIDANCE
              </div>
              <div className="w-60 text-center border-t-2 border-black pt-1.5 text-[10px] font-bold">
                HEAD TEACHER / STAMP
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SubjectBarChart({ data }: { data: Array<{ subject: string; passRate: number }> }) {
  const height = 148;
  const paddingTop = 18;
  const paddingBottom = 28;
  const chartHeight = height - paddingTop - paddingBottom;
  const colWidth = Math.max(56, Math.min(92, Math.floor(640 / Math.max(1, data.length))));
  const totalWidth = Math.max(360, data.length * colWidth + 40);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="w-full min-w-[340px] h-[155px]"
        role="img"
        aria-label="Subject quality pass rate bar chart"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = paddingTop + chartHeight - (tick / 100) * chartHeight;
          return (
            <g key={tick}>
              <line
                x1={32}
                y1={y}
                x2={totalWidth - 10}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text x={26} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                {tick}
              </text>
            </g>
          );
        })}
        {data.map((item, idx) => {
          const barW = Math.min(34, colWidth - 18);
          const x = 42 + idx * colWidth + (colWidth - barW) / 2;
          const clamped = Math.max(0, Math.min(100, item.passRate));
          const barH = (clamped / 100) * chartHeight;
          const y = paddingTop + chartHeight - barH;

          return (
            <g key={item.subject}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={4}
                fill="#2563eb"
              />
              <text
                x={x + barW / 2}
                y={Math.max(11, y - 4)}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#1e293b"
              >
                {item.passRate}%
              </text>
              <text
                x={x + barW / 2}
                y={height - 8}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#334155"
              >
                {item.subject.slice(0, 8)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function BucketGenderHeaders() {
  return (
    <>
      <th className="border border-black px-0.5 py-1">M</th>
      <th className="border border-black px-0.5 py-1">F</th>
      <th className="border border-black px-0.5 py-1">T</th>
    </>
  );
}

function BucketGenderCells({ m, f }: { m: number; f: number }) {
  return (
    <>
      <td className="border border-slate-300 px-0.5 py-1">{m}</td>
      <td className="border border-slate-300 px-0.5 py-1">{f}</td>
      <td className="border border-slate-300 px-0.5 py-1">{m + f}</td>
    </>
  );
}
