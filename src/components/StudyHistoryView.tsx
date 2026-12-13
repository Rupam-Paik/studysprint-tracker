import { useMemo, useState } from 'react';
import { Pencil, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { StudyEntry, StudyFilterOptions } from '../types/study';
import {
  addDaysToDateString,
  filterAndSortEntries,
  formatMinutesLabel,
  toLocalDateString,
} from '../utils/studyAnalytics';

interface StudyHistoryViewProps {
  entries: StudyEntry[];
  availableSubjects: string[];
  onEditEntry: (entry: StudyEntry) => void;
  onDeleteEntry: (id: string) => void;
  onOpenNewSession: () => void;
  onResetSampleData: () => void;
}

export function StudyHistoryView({
  entries,
  availableSubjects,
  onEditEntry,
  onDeleteEntry,
  onOpenNewSession,
  onResetSampleData,
}: StudyHistoryViewProps) {
  const todayStr = toLocalDateString();
  const [filters, setFilters] = useState<StudyFilterOptions>({
    subject: 'ALL',
    searchQuery: '',
    startDate: '',
    endDate: '',
  });
  const [confirmClearId, setConfirmClearId] = useState<string | null>(null);

  const filteredEntries = useMemo(
    () => filterAndSortEntries(entries, filters),
    [entries, filters]
  );

  const totalFilteredMinutes = useMemo(
    () => filteredEntries.reduce((sum, e) => sum + e.minutes, 0),
    [filteredEntries]
  );

  const hasActiveFilters =
    filters.subject !== 'ALL' ||
    filters.searchQuery.trim() !== '' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

  const clearFilters = () => {
    setFilters({
      subject: 'ALL',
      searchQuery: '',
      startDate: '',
      endDate: '',
    });
  };

  const applyLast7DaysPreset = () => {
    setFilters((prev) => ({
      ...prev,
      startDate: addDaysToDateString(todayStr, -6),
      endDate: todayStr,
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
            Saved Study History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Newest sessions first · Filter by subject, date range, or keyword
          </p>
        </div>

        <button
          type="button"
          onClick={onResetSampleData}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white border border-slate-700/80 hover:border-slate-500 rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Restore Sample Data</span>
        </button>
      </div>

      {/* Filter & Search Bar (F4) */}
      <section
        aria-label="Filter study records"
        className="rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search box */}
          <div>
            <label
              htmlFor="history-search"
              className="block text-xs font-medium text-slate-400 mb-1"
            >
              Search subject or topic
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="history-search"
                type="search"
                placeholder="e.g. Algebra, Biology..."
                value={filters.searchQuery}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Subject category filter */}
          <div>
            <label
              htmlFor="history-subject-filter"
              className="block text-xs font-medium text-slate-400 mb-1"
            >
              Subject
            </label>
            <select
              id="history-subject-filter"
              value={filters.subject}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, subject: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="ALL">All subjects</option>
              {availableSubjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Start date */}
          <div>
            <label
              htmlFor="history-start-date"
              className="block text-xs font-medium text-slate-400 mb-1"
            >
              From date
            </label>
            <input
              id="history-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, startDate: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {/* End date */}
          <div>
            <label
              htmlFor="history-end-date"
              className="block text-xs font-medium text-slate-400 mb-1"
            >
              To date
            </label>
            <input
              id="history-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, endDate: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={applyLast7DaysPreset}
              className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#080C18] text-slate-300 hover:text-white hover:border-slate-500 cursor-pointer"
            >
              Last 7 Days
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2.5 py-1.5 rounded-md border border-cyan-400/40 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="font-mono tabular-nums text-slate-300">
            Showing {filteredEntries.length} of {entries.length} sessions ·{' '}
            {formatMinutesLabel(totalFilteredMinutes)} total
          </div>
        </div>
      </section>

      {/* History Records List (F2 & F3) */}
      <section
        aria-label="Study session records"
        className="rounded-xl border border-slate-800/85 bg-[#0E1324]/90 overflow-hidden"
      >
        {filteredEntries.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-base font-medium text-slate-200">
              {entries.length === 0
                ? 'No study sessions saved yet'
                : 'No study sessions match your current filters'}
            </p>
            <p className="text-sm text-slate-400">
              {entries.length === 0
                ? 'Log your first session to start tracking weekly hours and subject confidence.'
                : 'Try clearing your search query or adjusting the date range.'}
            </p>
            <div className="pt-2">
              {entries.length === 0 ? (
                <button
                  type="button"
                  onClick={onOpenNewSession}
                  className="px-4 py-2 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg cursor-pointer"
                >
                  Log First Session
                </button>
              ) : (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm font-medium text-cyan-200 border border-cyan-400/40 bg-cyan-400/10 hover:bg-cyan-400/20 rounded-lg cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80" data-testid="history-list">
            {filteredEntries.map((entry) => {
              const isConfirmingDelete = confirmClearId === entry.id;
              return (
                <article
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-900/40 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-base text-slate-100">
                        {entry.subject}
                      </h3>
                      {entry.topic && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="text-sm text-slate-300">
                            {entry.topic}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                      <span>{entry.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-cyan-300 font-medium">
                        {entry.minutes} mins
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          entry.confidence <= 2
                            ? 'text-amber-300 font-medium'
                            : 'text-slate-300'
                        }
                      >
                        Confidence {entry.confidence}/5
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditEntry(entry)}
                      aria-label={`Edit ${entry.subject} session on ${entry.date}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white border border-slate-700 hover:border-slate-500 rounded-lg transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteEntry(entry.id);
                            setConfirmClearId(null);
                          }}
                          aria-label={`Confirm delete ${entry.subject} session on ${entry.date}`}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearId(null)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearId(entry.id)}
                        aria-label={`Delete ${entry.subject} session on ${entry.date}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300 hover:text-rose-200 border border-rose-500/30 hover:border-rose-400/60 bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
