import { Plus } from 'lucide-react';
import type { ActiveTab } from '../types/study';

interface HeaderBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenNewSession: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'history', label: 'History' },
  { id: 'focus', label: 'Focus & Exams' },
];

export function HeaderBar({
  activeTab,
  onSelectTab,
  onOpenNewSession,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070913]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 py-3">
        {/* Zone 1: Single text-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('overview');
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
        >
          StudySprint
        </a>

        {/* Zone 2: Clean single-line tab links */}
        <nav
          aria-label="Primary workspace sections"
          className="hidden md:flex items-center gap-6"
          role="tablist"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded ${
                  isActive
                    ? 'text-cyan-300'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-cyan-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA button */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenNewSession}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Log Session</span>
          </button>
        </div>
      </div>

      {/* Compact single-row mobile tab bar (keeps sticky total well under 15% of mobile viewport) */}
      <nav
        aria-label="Mobile workspace tabs"
        className="flex md:hidden items-center justify-around border-t border-slate-800/70 px-2 py-1"
        role="tablist"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 rounded-md transition-colors ${
                isActive
                  ? 'text-cyan-300 bg-cyan-400/10'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
