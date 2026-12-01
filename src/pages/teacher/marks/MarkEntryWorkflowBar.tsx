import { ArrowDownRight, Loader2, RotateCcw, Save, Search, X } from 'lucide-react';

export type MarkViewFilter = 'all' | 'pending' | 'saved';

interface MarkEntryWorkflowBarProps {
  viewFilter: MarkViewFilter;
  totalCount: number;
  pendingCount: number;
  savedCount: number;
  dirtyCount: number;
  searchQuery: string;
  saving: boolean;
  sticky?: boolean;
  nounPlural?: string;
  onSetViewFilter: (view: MarkViewFilter) => void;
  onSearchChange: (q: string) => void;
  onJumpNextPending: () => void;
  onSaveAll: () => void;
  onDiscardChanges: () => void;
}

export function MarkEntryWorkflowBar({
  viewFilter,
  totalCount,
  pendingCount,
  savedCount,
  dirtyCount,
  searchQuery,
  saving,
  sticky = false,
  nounPlural = 'students',
  onSetViewFilter,
  onSearchChange,
  onJumpNextPending,
  onSaveAll,
  onDiscardChanges,
}: MarkEntryWorkflowBarProps) {
  const canSave = dirtyCount > 0 && !saving;

  return (
    <div
      className={`${
        sticky
          ? 'sticky top-2 z-20 bg-white/95 backdrop-blur-xs border-slate-300 shadow-md'
          : 'bg-white border-slate-200 shadow-xs'
      } rounded-2xl border p-4 sm:p-5 space-y-3.5`}
    >
      {/* Top Row: Summary & Primary Save Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-base font-bold text-slate-900">Roster &amp; Mark Entry</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
              <span>Total: {totalCount}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-800 font-semibold">Pending: {pendingCount}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-800 font-semibold">Saved: {savedCount}</span>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {dirtyCount > 0 ? (
              <span className="font-semibold text-[#1e3a8a]">
                {dirtyCount} unsaved {dirtyCount === 1 ? 'change' : 'changes'} ready — click Save on a
                row or Save All Marks. Saved {nounPlural} move automatically to the Saved tab.
              </span>
            ) : (
              <span>
                Pending lists unmarked {nounPlural}. Once saved, records move to Saved and lock
                automatically to prevent mistakes — click Edit on any saved row to update.
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {dirtyCount > 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={onDiscardChanges}
              className="edulin-btn min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Discard</span>
            </button>
          )}

          <button
            type="button"
            disabled={!canSave}
            onClick={onSaveAll}
            className={`edulin-btn min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
              canSave
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer'
                : 'bg-slate-100 text-slate-500 border border-slate-300 cursor-not-allowed'
            }`}
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Save className="w-4 h-4 shrink-0" />
            )}
            <span>
              {saving
                ? 'Saving Marks...'
                : dirtyCount > 0
                  ? `Save All Marks (${dirtyCount})`
                  : 'All Marks Saved'}
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Row: Filter Tabs + Inline Search + Next Pending */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div
          className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl"
          role="tablist"
          aria-label="Filter marks roster"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewFilter === 'pending'}
            onClick={() => onSetViewFilter('pending')}
            className={`edulin-btn min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer tabular-nums ${
              viewFilter === 'pending'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewFilter === 'saved'}
            onClick={() => onSetViewFilter('saved')}
            className={`edulin-btn min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer tabular-nums ${
              viewFilter === 'saved'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
          >
            Saved ({savedCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewFilter === 'all'}
            onClick={() => onSetViewFilter('all')}
            className={`edulin-btn min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer tabular-nums ${
              viewFilter === 'all'
                ? 'bg-[#1e3a8a] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
          >
            All ({totalCount})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 md:justify-end">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={`Search ${nounPlural === 'pupils' ? 'pupil' : 'student'} name or ID...`}
              aria-label={`Search ${nounPlural}`}
              className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/25 focus:border-[#1e3a8a]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={onJumpNextPending}
              className="edulin-btn min-h-[42px] px-4 py-2 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowDownRight className="w-4 h-4 shrink-0" />
              <span>Next Pending</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
