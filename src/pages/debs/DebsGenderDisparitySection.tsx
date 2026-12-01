import { useMemo, useState } from 'react';
import { TrendingUp, UserX } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_SETTLE } from '../../components/MotionPrimitives.tsx';
import type {
  DebsGenderAbsenteeismTotals,
  DebsGenderDisparityBreakdown,
  DebsGenderYearDisparity,
} from '../../types/edulincore.ts';

interface DebsGenderDisparitySectionProps {
  disparities: DebsGenderYearDisparity[];
  absenteeismTotals?: DebsGenderAbsenteeismTotals;
  periodLabel?: string;
}

type DisparityScope = 'overall' | 'primary' | 'secondary';

function hasData(b: DebsGenderDisparityBreakdown): boolean {
  return b.boysSat + b.girlsSat + b.boysAbsentCount + b.girlsAbsentCount > 0;
}

function formatGap(gap: number): { text: string; tone: string } {
  const absVal = Math.abs(gap).toFixed(1);
  if (Math.abs(gap) < 0.2) {
    return { text: 'Parity (0.0%)', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  }
  if (gap > 0) {
    return {
      text: `+${absVal}% Girls lead`,
      tone: 'bg-sky-50 text-[#0e4f68] border-sky-200',
    };
  }
  return {
    text: `+${absVal}% Boys lead`,
    tone: 'bg-rose-50 text-rose-800 border-rose-200',
  };
}

export function DebsGenderDisparitySection({
  disparities,
  absenteeismTotals,
  periodLabel,
}: DebsGenderDisparitySectionProps) {
  const hasPrimary = useMemo(() => disparities.some((d) => hasData(d.primary)), [disparities]);
  const hasSecondary = useMemo(() => disparities.some((d) => hasData(d.secondary)), [disparities]);

  const [scope, setScope] = useState<DisparityScope>('overall');

  const effectiveScope: DisparityScope = useMemo(() => {
    if (scope === 'primary' && !hasPrimary) return hasSecondary ? 'secondary' : 'overall';
    if (scope === 'secondary' && !hasSecondary) return hasPrimary ? 'primary' : 'overall';
    return scope;
  }, [scope, hasPrimary, hasSecondary]);

  const rows = useMemo(() => {
    return disparities
      .map((d) => ({
        academicYear: d.academicYear,
        metrics:
          effectiveScope === 'primary'
            ? d.primary
            : effectiveScope === 'secondary'
              ? d.secondary
              : d.overall,
      }))
      .filter((r) => hasData(r.metrics));
  }, [disparities, effectiveScope]);

  const latest = rows[rows.length - 1];

  return (
    <div className="space-y-6">
      {/* Multi-Year Gender Performance & Parity Disparity */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#1e3a8a]" />
              <span>District Gender Performance Disparities Across Years</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare Boys vs Girls pass rates, quality pass rates, and parity gaps across academic
              years, separated by Primary (Div 1–4) and Secondary (ECZ 1–9) grading schemes.
            </p>
          </div>

          <div className="no-print inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setScope('overall')}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                effectiveScope === 'overall' ? 'bg-[#1e3a8a] text-white' : 'text-slate-700'
              }`}
            >
              All District
            </button>
            {hasPrimary && (
              <button
                type="button"
                onClick={() => setScope('primary')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                  effectiveScope === 'primary' ? 'bg-[#1e3a8a] text-white' : 'text-slate-700'
                }`}
              >
                Primary (Div 1–4)
              </button>
            )}
            {hasSecondary && (
              <button
                type="button"
                onClick={() => setScope('secondary')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                  effectiveScope === 'secondary' ? 'bg-[#1e3a8a] text-white' : 'text-slate-700'
                }`}
              >
                Secondary (1–9)
              </button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
            No multi-year mark records found yet for gender disparity comparison.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Grouped Multi-Year SVG Chart */}
            <div className="lg:col-span-5 border border-slate-200 rounded-xl p-4 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-800">
                  Boys vs Girls Pass Rate by Year
                </span>
                {latest && (
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-bold ${
                      formatGap(latest.metrics.passGap).tone
                    }`}
                  >
                    {latest.academicYear}: {formatGap(latest.metrics.passGap).text}
                  </span>
                )}
              </div>

              <YearGenderBarChart rows={rows} />

              <div className="flex items-center justify-center gap-6 pt-2 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#0e4f68] inline-block" />
                  <span>Girls Pass %</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#e60000] inline-block" />
                  <span>Boys Pass %</span>
                </span>
              </div>
            </div>

            {/* Year-by-Year Disparity Table */}
            <div className="lg:col-span-7 overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2.5">Year</th>
                    <th className="text-right px-2.5 py-2.5">Boys Sat</th>
                    <th className="text-right px-2.5 py-2.5">Girls Sat</th>
                    <th className="text-right px-2.5 py-2.5">Boys Pass %</th>
                    <th className="text-right px-2.5 py-2.5">Girls Pass %</th>
                    <th className="text-center px-2.5 py-2.5">Parity Gap</th>
                    <th className="text-right px-2.5 py-2.5">Qual (B / G)</th>
                    <th className="text-right px-3 py-2.5">Mean (B / G)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => {
                    const gapInfo = formatGap(r.metrics.passGap);
                    return (
                      <tr key={r.academicYear} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-extrabold text-slate-900">
                          {r.academicYear}
                        </td>
                        <td className="px-2.5 py-2.5 text-right text-slate-700">
                          {r.metrics.boysSat}
                        </td>
                        <td className="px-2.5 py-2.5 text-right text-slate-700">
                          {r.metrics.girlsSat}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold text-[#e60000]">
                          {r.metrics.boysPassRate}%
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold text-[#0e4f68]">
                          {r.metrics.girlsPassRate}%
                        </td>
                        <td className="px-2.5 py-2.5 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded border text-[11px] font-bold ${gapInfo.tone}`}
                          >
                            {gapInfo.text}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 text-right text-slate-700">
                          {r.metrics.boysQualityRate}% / {r.metrics.girlsQualityRate}%
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-slate-800">
                          {r.metrics.boysMeanScore}% / {r.metrics.girlsMeanScore}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Gender in Absenteeism Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <UserX className="w-4 h-4 text-rose-700" />
              <span>
                Gender in Absenteeism{periodLabel ? ` (${periodLabel})` : ''}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare absent exam entries between Boys and Girls to spot gender attendance barriers.
            </p>
          </div>
        </div>

        {absenteeismTotals && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40">
              <div className="text-[11px] font-bold uppercase text-rose-800">
                Boys Absenteeism ({periodLabel || 'Selected Period'})
              </div>
              <div className="text-2xl font-extrabold text-rose-900 tabular-nums mt-1">
                {absenteeismTotals.boysAbsentRate}%
              </div>
              <div className="text-xs text-rose-800 mt-1 tabular-nums">
                {absenteeismTotals.boysAbsent} absent entries out of{' '}
                {absenteeismTotals.boysSat + absenteeismTotals.boysAbsent} scheduled
              </div>
            </div>

            <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/40">
              <div className="text-[11px] font-bold uppercase text-[#0e4f68]">
                Girls Absenteeism ({periodLabel || 'Selected Period'})
              </div>
              <div className="text-2xl font-extrabold text-[#0e4f68] tabular-nums mt-1">
                {absenteeismTotals.girlsAbsentRate}%
              </div>
              <div className="text-xs text-[#0e4f68] mt-1 tabular-nums">
                {absenteeismTotals.girlsAbsent} absent entries out of{' '}
                {absenteeismTotals.girlsSat + absenteeismTotals.girlsAbsent} scheduled
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-[11px] font-bold uppercase text-slate-600">
                Absenteeism Gender Gap
              </div>
              <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                {absenteeismTotals.absentGap > 0
                  ? `+${absenteeismTotals.absentGap}% Girls higher`
                  : absenteeismTotals.absentGap < 0
                    ? `+${Math.abs(absenteeismTotals.absentGap)}% Boys higher`
                    : 'Equal (0.0%)'}
              </div>
              <div className="text-xs text-slate-600 mt-1 tabular-nums">
                Boys Enrolled: {absenteeismTotals.boysEnrolled} &middot; Girls Enrolled:{' '}
                {absenteeismTotals.girlsEnrolled}
              </div>
            </div>
          </div>
        )}

        {rows.length > 0 && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <th className="text-left px-3 py-2.5">Academic Year</th>
                  <th className="text-right px-3 py-2.5">Boys Absent</th>
                  <th className="text-right px-3 py-2.5">Boys Absent %</th>
                  <th className="text-right px-3 py-2.5">Girls Absent</th>
                  <th className="text-right px-3 py-2.5">Girls Absent %</th>
                  <th className="text-center px-3 py-2.5">Gender Absenteeism Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const gap = r.metrics.absentGap;
                  return (
                    <tr key={`abs-${r.academicYear}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-extrabold text-slate-900">
                        {r.academicYear}
                      </td>
                      <td className="px-3 py-2.5 text-right">{r.metrics.boysAbsentCount}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-[#e60000]">
                        {r.metrics.boysAbsentRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right">{r.metrics.girlsAbsentCount}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-[#0e4f68]">
                        {r.metrics.girlsAbsentRate}%
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="inline-block px-2 py-0.5 rounded border border-slate-200 bg-slate-50 font-semibold text-slate-800">
                          {Math.abs(gap) < 0.2
                            ? 'Equal (0.0%)'
                            : gap > 0
                              ? `+${gap.toFixed(1)}% Girls higher`
                              : `+${Math.abs(gap).toFixed(1)}% Boys higher`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function YearGenderBarChart({
  rows,
}: {
  rows: Array<{ academicYear: string; metrics: DebsGenderDisparityBreakdown }>;
}) {
  const height = 195;
  const padT = 26;
  const padB = 34;
  const padL = 32;
  const padR = 16;
  const chartH = height - padT - padB;
  const groupW = Math.max(82, Math.floor(320 / Math.max(1, rows.length)));
  const width = Math.max(280, padL + padR + rows.length * groupW);
  const barW = 20;
  const gap = 6;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[260px] h-[195px]"
        role="img"
        aria-label="Multi-year Girls vs Boys pass rate chart"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padT + chartH - (tick / 100) * chartH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                {tick}%
              </text>
            </g>
          );
        })}

        {rows.map((r, idx) => {
          const cx = padL + idx * groupW + groupW / 2;
          const gX = cx - barW - gap / 2;
          const bX = cx + gap / 2;
          const gH = Math.max(
            2,
            (Math.max(0, Math.min(100, r.metrics.girlsPassRate)) / 100) * chartH
          );
          const bH = Math.max(
            2,
            (Math.max(0, Math.min(100, r.metrics.boysPassRate)) / 100) * chartH
          );
          const gY = padT + chartH - gH;
          const bY = padT + chartH - bH;

          return (
            <g key={r.academicYear}>
              <motion.rect
                x={gX}
                y={gY}
                width={barW}
                height={gH}
                rx={3}
                fill="#0e4f68"
                initial={{ scaleY: 0, opacity: 0.4 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.3, delay: idx * 0.05, ease: EASE_SETTLE }}
                style={{ transformOrigin: `${gX + barW / 2}px ${padT + chartH}px` }}
              />
              <text
                x={gX + barW / 2}
                y={Math.max(12, gY - 5)}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#0e4f68"
              >
                {r.metrics.girlsPassRate}%
              </text>

              <motion.rect
                x={bX}
                y={bY}
                width={barW}
                height={bH}
                rx={3}
                fill="#e60000"
                initial={{ scaleY: 0, opacity: 0.4 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.3, delay: idx * 0.05 + 0.04, ease: EASE_SETTLE }}
                style={{ transformOrigin: `${bX + barW / 2}px ${padT + chartH}px` }}
              />
              <text
                x={bX + barW / 2}
                y={Math.max(12, bY - 5)}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#e60000"
              >
                {r.metrics.boysPassRate}%
              </text>

              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="#1e293b"
              >
                {r.academicYear}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
