import { useState } from 'react';
import { Printer } from 'lucide-react';
import { ResultComparisonAnalyticsSection } from '../../components/ResultComparisonAnalyticsSection.tsx';

interface PeoAnalysisPageProps {
  province: string;
  districts: string[];
}

export function PeoAnalysisPage({ province, districts }: PeoAnalysisPageProps) {
  const [district, setDistrict] = useState('');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#1e3a8a]">
            {province || 'Provincial'} Consolidated Result Analysis
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Inspect 2025&ndash;2026 performance trajectories and same-grade Term 1&ndash;3 boys vs
            girls progression across districts and schools to guide provincial policy decisions.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-end gap-2.5">
          <div>
            <label
              htmlFor="peo-analysis-district"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Filter by District
            </label>
            <select
              id="peo-analysis-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold bg-white min-w-[180px]"
            >
              <option value="">All Districts ({districts.length})</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d} District
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      <ResultComparisonAnalyticsSection
        endpoint="/api/peo/analytics/comparison"
        extraQueryParams={{ district }}
        title="Provincial Multi-Year & Same-Grade Term-by-Gender Comparison"
        subtitle="Track year-on-year academic shifts (2025–2026) and within-grade Term 1–3 gender outcomes across districts."
      />
    </div>
  );
}
