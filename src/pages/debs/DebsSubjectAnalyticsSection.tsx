import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_SETTLE } from '../../components/MotionPrimitives.tsx';
import {
  DebsGenderComparisonItem,
  DebsSubjectDistributionItem,
} from '../../types/edulincore.ts';

interface DebsSubjectAnalyticsSectionProps {
  subjectGradeDistributions: DebsSubjectDistributionItem[];
  genderChartSubjects: DebsGenderComparisonItem[];
  periodLabel?: string;
}

const SECONDARY_COLS = [
  { key: '1 Dist', label: 'One' },
  { key: '2 Dist', label: 'Two' },
  { key: '3 Merit', label: 'Three' },
  { key: '4 Merit', label: 'Four' },
  { key: '5 Cred', label: 'Five' },
  { key: '6 Cred', label: 'Six' },
] as const;

const SECONDARY_TAIL_COLS = [
  { key: '7 Sat', label: 'Seven' },
  { key: '8 Sat', label: 'Eight' },
] as const;

const PRIMARY_COLS = [
  { key: 'Div1', label: 'Div 1' },
  { key: 'Div2', label: 'Div 2' },
  { key: 'Div3', label: 'Div 3' },
] as const;

function fmt2(n: number | undefined): string {
  return Number(n ?? 0).toFixed(2);
}

export function DebsSubjectAnalyticsSection({
  subjectGradeDistributions,
  genderChartSubjects,
  periodLabel,
}: DebsSubjectAnalyticsSectionProps) {
  const [chartMetric, setChartMetric] = useState<'pass' | 'quality'>('pass');
  const [schemeFilter, setSchemeFilter] = useState<'all' | 'secondary' | 'primary'>('all');
  const [subjectQuery, setSubjectQuery] = useState('');
  const [hoveredSubject, setHoveredSubject] = useState<DebsGenderComparisonItem | null>(null);

  const hasSecondary = subjectGradeDistributions.some((d) => d.schemeType === 'secondary');
  const hasPrimary = subjectGradeDistributions.some((d) => d.schemeType === 'primary');

  const filteredChartItems = useMemo(() => {
    const q = subjectQuery.trim().toLowerCase();
    return genderChartSubjects.filter((item) => {
      if (schemeFilter !== 'all' && item.schemeType !== schemeFilter) return false;
      if (q && !item.subjectName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [genderChartSubjects, schemeFilter, subjectQuery]);

  const filteredDistributions = useMemo(() => {
    const q = subjectQuery.trim().toLowerCase();
    return subjectGradeDistributions.filter((item) => {
      if (schemeFilter !== 'all' && item.schemeType !== schemeFilter) return false;
      if (q && !item.subjectName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [subjectGradeDistributions, schemeFilter, subjectQuery]);

  const secondaryRows = filteredDistributions.filter((d) => d.schemeType === 'secondary');
  const primaryRows = filteredDistributions.filter((d) => d.schemeType === 'primary');

  const exportMatrixCsv = () => {
    if (!filteredDistributions.length) return;
    const lines: string[] = [];
    if (secondaryRows.length > 0) {
      lines.push(
        [
          'Subject',
          'Gender',
          'Sat',
          'One',
          'Two',
          'Three',
          'Four',
          'Five',
          'Six',
          'Quality Pass',
          'Seven',
          'Eight',
          'Pass Rate',
          'Nine',
        ].join(',')
      );
      for (const item of secondaryRows) {
        for (const row of item.rows) {
          lines.push(
            [
              `"${item.subjectName}"`,
              row.gender,
              row.sat,
              fmt2(row.gradePercentages['1 Dist']),
              fmt2(row.gradePercentages['2 Dist']),
              fmt2(row.gradePercentages['3 Merit']),
              fmt2(row.gradePercentages['4 Merit']),
              fmt2(row.gradePercentages['5 Cred']),
              fmt2(row.gradePercentages['6 Cred']),
              fmt2(row.qualityPassRate),
              fmt2(row.gradePercentages['7 Sat']),
              fmt2(row.gradePercentages['8 Sat']),
              fmt2(row.passRate),
              fmt2(row.gradePercentages['9 Unsat']),
            ].join(',')
          );
        }
      }
    }
    if (primaryRows.length > 0) {
      if (lines.length > 0) lines.push('');
      lines.push(
        [
          'Subject (Primary)',
          'Gender',
          'Sat',
          'Div 1',
          'Div 2',
          'Div 3',
          'Quality Pass',
          'Div 4',
          'Pass Rate',
          'Fail',
        ].join(',')
      );
      for (const item of primaryRows) {
        for (const row of item.rows) {
          lines.push(
            [
              `"${item.subjectName}"`,
              row.gender,
              row.sat,
              fmt2(row.gradePercentages.Div1),
              fmt2(row.gradePercentages.Div2),
              fmt2(row.gradePercentages.Div3),
              fmt2(row.qualityPassRate),
              fmt2(row.gradePercentages.Div4),
              fmt2(row.passRate),
              fmt2(row.gradePercentages.Fail),
            ].join(',')
          );
        }
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DEBS_Subject_Grade_Breakdown_${(periodLabel || 'Current').replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (subjectGradeDistributions.length === 0 && genderChartSubjects.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
        No subject marks have been recorded for this term yet. Once schools upload scores, subject
        grade percentages and Girls vs Boys comparisons will appear here.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Shared Filter Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div>
          <h2 className="font-bold text-slate-900 text-sm">
            Subject Results by Gender &amp; Grade Breakdown
            {periodLabel ? ` (${periodLabel})` : ''}
          </h2>
          <p className="text-xs text-slate-500">
            Compare Girls and Boys pass rates and view percentage scores across every grade level.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={subjectQuery}
              onChange={(e) => setSubjectQuery(e.target.value)}
              placeholder="Search subject..."
              className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-44 bg-white"
            />
          </div>

          {hasSecondary && hasPrimary && (
            <select
              value={schemeFilter}
              onChange={(e) => setSchemeFilter(e.target.value as typeof schemeFilter)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
            >
              <option value="all">All Levels</option>
              <option value="secondary">Secondary (Grades 1–9)</option>
              <option value="primary">Primary (Div 1–4)</option>
            </select>
          )}

          <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartMetric('pass')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                chartMetric === 'pass' ? 'bg-[#0e4f68] text-white' : 'text-slate-700'
              }`}
            >
              Pass Rate (%)
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('quality')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                chartMetric === 'quality' ? 'bg-[#0e4f68] text-white' : 'text-slate-700'
              }`}
            >
              Quality Pass (%)
            </button>
          </div>

          <button
            type="button"
            onClick={exportMatrixCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-600/40 bg-emerald-50 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Table</span>
          </button>
        </div>
      </div>

      {/* Girls vs Boys Grouped Bar Chart (Matching Screenshot 2) */}
      <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Girls vs Boys Subject {chartMetric === 'pass' ? 'Pass Rate' : 'Quality Pass'} (%)
            </h3>
            <p className="text-xs text-slate-500">
              Percentage of learners passing each subject, grouped by Girls and Boys
            </p>
          </div>
          {hoveredSubject && (
            <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 tabular-nums">
              <strong className="text-slate-900">{hoveredSubject.subjectName}:</strong>{' '}
              <span className="text-[#0e4f68] font-bold">
                Girls{' '}
                {fmt2(
                  chartMetric === 'pass'
                    ? hoveredSubject.girlsPassRate
                    : hoveredSubject.girlsQualityRate
                )}
                %
              </span>{' '}
              ({hoveredSubject.girlsSat} sat) &middot;{' '}
              <span className="text-[#e60000] font-bold">
                Boys{' '}
                {fmt2(
                  chartMetric === 'pass'
                    ? hoveredSubject.boysPassRate
                    : hoveredSubject.boysQualityRate
                )}
                %
              </span>{' '}
              ({hoveredSubject.boysSat} sat)
            </div>
          )}
        </div>

        <GirlsBoysBarChart
          items={filteredChartItems}
          metric={chartMetric}
          onHover={setHoveredSubject}
        />

        {/* Legend matching Screenshot 2 */}
        <div className="flex items-center justify-center gap-6 pt-1 text-xs font-semibold text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 bg-[#0e4f68] inline-block" />
            <span>Girls</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 bg-[#e60000] inline-block" />
            <span>Boys</span>
          </span>
        </div>
      </div>

      {/* Secondary Subject x Gender x Grade 1-9 Percentage Matrix (Matching Screenshot 1) */}
      {secondaryRows.length > 0 && (
        <div className="bg-white border border-emerald-600/40 rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-[#e8f6e8] border-b border-emerald-600/40 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm">
              Subject Grade Distribution by Gender — Secondary ({secondaryRows.length} Subjects)
            </h3>
            <span className="text-[11px] font-semibold text-emerald-900">
              All values show % of candidates who sat
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-[#d2efd2] text-slate-950 font-bold">
                  <th className="border border-emerald-600/45 px-2.5 py-2 text-left">Subject</th>
                  <th className="border border-emerald-600/45 px-2.5 py-2 text-left">Gender</th>
                  {SECONDARY_COLS.map((c) => (
                    <th key={c.key} className="border border-emerald-600/45 px-2 py-2 text-center">
                      {c.label}
                    </th>
                  ))}
                  <th className="border border-emerald-600/45 px-2 py-2 text-center">
                    Quality
                    <br />
                    Pass
                  </th>
                  {SECONDARY_TAIL_COLS.map((c) => (
                    <th key={c.key} className="border border-emerald-600/45 px-2 py-2 text-center">
                      {c.label}
                    </th>
                  ))}
                  <th className="border border-emerald-600/45 px-2 py-2 text-center">
                    Pass
                    <br />
                    Rate
                  </th>
                  <th className="border border-emerald-600/45 px-2 py-2 text-center">Nine</th>
                </tr>
              </thead>
              <tbody>
                {secondaryRows.map((item) =>
                  item.rows.map((row, rowIdx) => {
                    const isTotal = row.gender === 'Total';
                    const rowClass = isTotal
                      ? 'bg-emerald-50/40 font-bold italic text-slate-950'
                      : 'bg-white hover:bg-slate-50 text-slate-800';
                    return (
                      <tr key={`${item.subjectName}-${row.gender}`} className={rowClass}>
                        {rowIdx === 0 && (
                          <td
                            rowSpan={3}
                            className="border border-emerald-600/45 px-2.5 py-2 font-semibold text-slate-900 align-middle bg-white not-italic min-w-[140px]"
                          >
                            {item.subjectName}
                          </td>
                        )}
                        <td className="border border-emerald-600/45 px-2.5 py-1.5 text-left whitespace-nowrap">
                          {row.gender}
                        </td>
                        {SECONDARY_COLS.map((c) => (
                          <td
                            key={c.key}
                            className="border border-emerald-600/45 px-2 py-1.5 text-center"
                          >
                            {fmt2(row.gradePercentages[c.key])}
                          </td>
                        ))}
                        <td className="border border-emerald-600/45 px-2 py-1.5 text-center font-bold">
                          {fmt2(row.qualityPassRate)}
                        </td>
                        {SECONDARY_TAIL_COLS.map((c) => (
                          <td
                            key={c.key}
                            className="border border-emerald-600/45 px-2 py-1.5 text-center"
                          >
                            {fmt2(row.gradePercentages[c.key])}
                          </td>
                        ))}
                        <td className="border border-emerald-600/45 px-2 py-1.5 text-center font-bold">
                          {fmt2(row.passRate)}
                        </td>
                        <td className="border border-emerald-600/45 px-2 py-1.5 text-center">
                          {fmt2(row.gradePercentages['9 Unsat'])}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Primary Subject x Gender x Division Matrix (if Primary schools exist) */}
      {primaryRows.length > 0 && (
        <div className="bg-white border border-emerald-600/40 rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-[#e8f6e8] border-b border-emerald-600/40 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm">
              Subject Grade Distribution by Gender — Primary ({primaryRows.length} Subjects)
            </h3>
            <span className="text-[11px] font-semibold text-emerald-900">
              All values show % of candidates who sat
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-[#d2efd2] text-slate-950 font-bold">
                  <th className="border border-emerald-600/45 px-2.5 py-2 text-left">Subject</th>
                  <th className="border border-emerald-600/45 px-2.5 py-2 text-left">Gender</th>
                  {PRIMARY_COLS.map((c) => (
                    <th key={c.key} className="border border-emerald-600/45 px-2 py-2 text-center">
                      {c.label}
                    </th>
                  ))}
                  <th className="border border-emerald-600/45 px-2 py-2 text-center">
                    Quality Pass
                  </th>
                  <th className="border border-emerald-600/45 px-2 py-2 text-center">Div 4</th>
                  <th className="border border-emerald-600/45 px-2 py-2 text-center">Pass Rate</th>
                  <th className="border border-emerald-600/45 px-2 py-2 text-center">Fail</th>
                </tr>
              </thead>
              <tbody>
                {primaryRows.map((item) =>
                  item.rows.map((row, rowIdx) => {
                    const isTotal = row.gender === 'Total';
                    const rowClass = isTotal
                      ? 'bg-emerald-50/40 font-bold italic text-slate-950'
                      : 'bg-white hover:bg-slate-50 text-slate-800';
                    return (
                      <tr key={`${item.subjectName}-${row.gender}`} className={rowClass}>
                        {rowIdx === 0 && (
                          <td
                            rowSpan={3}
                            className="border border-emerald-600/45 px-2.5 py-2 font-semibold text-slate-900 align-middle bg-white not-italic min-w-[140px]"
                          >
                            {item.subjectName}
                          </td>
                        )}
                        <td className="border border-emerald-600/45 px-2.5 py-1.5 text-left whitespace-nowrap">
                          {row.gender}
                        </td>
                        {PRIMARY_COLS.map((c) => (
                          <td
                            key={c.key}
                            className="border border-emerald-600/45 px-2 py-1.5 text-center"
                          >
                            {fmt2(row.gradePercentages[c.key])}
                          </td>
                        ))}
                        <td className="border border-emerald-600/45 px-2 py-1.5 text-center font-bold">
                          {fmt2(row.qualityPassRate)}
                        </td>
                        <td className="border border-emerald-600/45 px-2 py-1.5 text-center">
                          {fmt2(row.gradePercentages.Div4)}
                        </td>
                        <td className="border border-emerald-600/45 px-2 py-1.5 text-center font-bold">
                          {fmt2(row.passRate)}
                        </td>
                        <td className="border border-emerald-600/45 px-2 py-1.5 text-center">
                          {fmt2(row.gradePercentages.Fail)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function GirlsBoysBarChart({
  items,
  metric,
  onHover,
}: {
  items: DebsGenderComparisonItem[];
  metric: 'pass' | 'quality';
  onHover: (item: DebsGenderComparisonItem | null) => void;
}) {
  if (!items.length) {
    return (
      <div className="py-10 text-center text-xs text-slate-400">
        No matching subjects to plot.
      </div>
    );
  }

  const height = 285;
  const padT = 56;
  const padB = 96;
  const padL = 24;
  const padR = 24;
  const chartH = height - padT - padB;
  const groupW = Math.max(76, Math.min(104, Math.floor(760 / Math.max(1, items.length))));
  const width = Math.max(520, padL + padR + items.length * groupW);
  const barW = 16;
  const gap = 5;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[480px] h-[285px]"
        role="img"
        aria-label="Girls versus Boys subject pass rate comparison chart"
      >
        {/* Baseline matching Screenshot 2 */}
        <line
          x1={padL}
          y1={padT + chartH}
          x2={width - padR}
          y2={padT + chartH}
          stroke="#cbd5e1"
          strokeWidth={1.2}
        />

        {items.map((item, idx) => {
          const girlsVal = metric === 'pass' ? item.girlsPassRate : item.girlsQualityRate;
          const boysVal = metric === 'pass' ? item.boysPassRate : item.boysQualityRate;
          const gH = Math.max(2, (Math.max(0, Math.min(100, girlsVal)) / 100) * chartH);
          const bH = Math.max(2, (Math.max(0, Math.min(100, boysVal)) / 100) * chartH);

          const cx = padL + idx * groupW + groupW / 2;
          const gX = cx - barW - gap / 2;
          const bX = cx + gap / 2;
          const gY = padT + chartH - gH;
          const bY = padT + chartH - bH;

          const labelText =
            item.subjectName.length > 22
              ? `${item.subjectName.slice(0, 20)}..`
              : item.subjectName;

          return (
            <g
              key={`${item.schemeType}-${item.subjectName}`}
              onMouseEnter={() => onHover(item)}
              onMouseLeave={() => onHover(null)}
              className="cursor-pointer"
            >
              {/* Girls Bar (#0e4f68) */}
              <motion.rect
                x={gX}
                y={gY}
                width={barW}
                height={gH}
                fill="#0e4f68"
                initial={{ scaleY: 0, opacity: 0.5 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.3, delay: idx * 0.03, ease: EASE_SETTLE }}
                style={{ transformOrigin: `${gX + barW / 2}px ${padT + chartH}px` }}
              />
              <text
                x={gX + barW / 2 + 3}
                y={gY - 6}
                textAnchor="start"
                fontSize="10.5"
                fontWeight="700"
                fill="#0f172a"
                transform={`rotate(-90 ${gX + barW / 2 + 3} ${gY - 6})`}
              >
                {fmt2(girlsVal)}
              </text>

              {/* Boys Bar (#e60000) */}
              <motion.rect
                x={bX}
                y={bY}
                width={barW}
                height={bH}
                fill="#e60000"
                initial={{ scaleY: 0, opacity: 0.5 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.3, delay: idx * 0.03 + 0.04, ease: EASE_SETTLE }}
                style={{ transformOrigin: `${bX + barW / 2}px ${padT + chartH}px` }}
              />
              <text
                x={bX + barW / 2 + 3}
                y={bY - 6}
                textAnchor="start"
                fontSize="10.5"
                fontWeight="700"
                fill="#0f172a"
                transform={`rotate(-90 ${bX + barW / 2 + 3} ${bY - 6})`}
              >
                {fmt2(boysVal)}
              </text>

              {/* Angled X-axis Subject Label */}
              <text
                x={cx}
                y={padT + chartH + 14}
                textAnchor="end"
                fontSize="10.5"
                fontWeight="700"
                fill="#0f172a"
                transform={`rotate(-42 ${cx} ${padT + chartH + 14})`}
              >
                {labelText}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
