import { Printer } from 'lucide-react';
import { ResultComparisonAnalyticsSection } from '../../components/ResultComparisonAnalyticsSection.tsx';

export function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#1e3a8a]">
            Platform-Wide Result Comparison &amp; Analytics
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Review multi-year institutional performance (2025&ndash;2026) and same-grade Term 1&ndash;3
            boys vs girls outcomes across all live partner schools.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Summary</span>
        </button>
      </div>

      <ResultComparisonAnalyticsSection
        endpoint="/api/admin/analytics/comparison"
        title="Partner Schools Year & Same-Grade Term-by-Gender Analysis"
        subtitle="Filter by specific school, academic year, grade level, or assessment basis to inspect performance trajectories."
      />
    </div>
  );
}
