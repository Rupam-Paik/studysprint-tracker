import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Pencil,
  TrendingDown,
} from 'lucide-react';
import type {
  ConfidenceRating,
  DashboardStats,
  SmartAlert,
  StudyEntry,
} from '../types/study';
import {
  formatHours,
  formatMinutesLabel,
  validateWeeklyGoal,
} from '../utils/studyAnalytics';
import { StudyEntryForm } from './StudyEntryForm';

interface DashboardOverviewProps {
  stats: DashboardStats;
  entries: StudyEntry[];
  availableSubjects: string[];
  preselectedSubject?: string;
  onAddEntry: (data: {
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) => void;
  onUpdateGoal: (newGoalHours: number) => void;
  onQuickReviseSubject: (subject: string) => void;
  onOpenHistory: () => void;
  onOpenFocusTimer: (subject?: string) => void;
}

const SUBJECT_BAR_COLORS = [
  'bg-cyan-400',
  'bg-indigo-400',
  'bg-amber-400',
  'bg-emerald-400',
  'bg-sky-400',
  'bg-rose-400',
];

function getAlertTone(severity: SmartAlert['severity']) {
  switch (severity) {
    case 'critical':
      return {
        container: 'border-rose-500/35 bg-rose-500/10',
        label: 'text-rose-300',
        tag: 'Urgent',
        Icon: AlertTriangle,
      };
    case 'warning':
      return {
        container: 'border-amber-400/35 bg-amber-400/10',
        label: 'text-amber-300',
        tag: 'Revision Due',
        Icon: CalendarClock,
      };
    case 'success':
      return {
        container: 'border-emerald-400/35 bg-emerald-400/10',
        label: 'text-emerald-300',
        tag: 'On Track',
        Icon: CheckCircle2,
      };
    default:
      return {
        container: 'border-cyan-400/25 bg-cyan-950/30',
        label: 'text-cyan-300',
        tag: 'Study Pace',
        Icon: Info,
      };
  }
}

export function DashboardOverview({
  stats,
  entries,
  availableSubjects,
  preselectedSubject,
  onAddEntry,
  onUpdateGoal,
  onQuickReviseSubject,
  onOpenHistory,
  onOpenFocusTimer,
}: DashboardOverviewProps) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(stats.weeklyGoalHours));
  const [goalError, setGoalError] = useState('');
  const [chartWindow, setChartWindow] = useState<'7d' | 'all'>('7d');

  const handleGoalSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateWeeklyGoal(goalInput);
    if (!res.valid || res.value === undefined) {
      setGoalError(res.error ?? 'Enter a valid weekly hours goal.');
      return;
    }
    setGoalError('');
    onUpdateGoal(res.value);
    setEditingGoal(false);
  };

  const chartSubjects = [...stats.subjectSummaries].sort((a, b) =>
    chartWindow === '7d'
      ? b.weeklyMinutes - a.weeklyMinutes || b.allTimeMinutes - a.allTimeMinutes
      : b.allTimeMinutes - a.allTimeMinutes
  );

  const maxSubjectMinutes = Math.max(
    1,
    ...chartSubjects.map((s) =>
      chartWindow === '7d' ? s.weeklyMinutes : s.allTimeMinutes
    )
  );

  const maxDailyMinutes = Math.max(
    60,
    ...stats.daily7DaySeries.map((d) => d.minutes)
  );

  const recentEntries = entries.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Top Hero Strip: Clear welcome & primary KPI summary */}
      <section aria-labelledby="dashboard-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h1
              id="dashboard-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
            >
              Weekly Study Orbit
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenFocusTimer(stats.weakestSubject?.subject)}
              className="px-3.5 py-2 text-xs font-medium text-cyan-200 border border-cyan-400/35 bg-cyan-400/10 hover:bg-cyan-400/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Focus Sprint
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Total hours last 7 days */}
          <div className="rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Last 7 days</span>
              <Clock className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-semibold tabular-nums text-slate-50">
                {formatHours(stats.weeklyHours)}
              </span>
              <span className="text-xs font-mono text-slate-400">hrs</span>
            </div>
            <p className="mt-2 text-xs text-slate-400 tabular-nums">
              {stats.weeklyMinutes} mins across {stats.weeklySessionCount}{' '}
              {stats.weeklySessionCount === 1 ? 'session' : 'sessions'}
            </p>
          </div>

          {/* KPI 2: Weekly Goal & Progress Bar */}
          <div className="rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Weekly goal</span>
              <button
                type="button"
                onClick={() => {
                  setGoalInput(String(stats.weeklyGoalHours));
                  setGoalError('');
                  setEditingGoal((v) => !v);
                }}
                aria-label="Edit weekly study hours goal"
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{editingGoal ? 'Close' : 'Edit'}</span>
              </button>
            </div>

            {editingGoal ? (
              <form onSubmit={handleGoalSubmit} className="mt-2.5 space-y-2">
                <div className="flex items-center gap-2">
                  <label htmlFor="weekly-goal-input" className="sr-only">
                    Weekly target hours
                  </label>
                  <input
                    id="weekly-goal-input"
                    type="number"
                    min={1}
                    max={100}
                    step={0.5}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    className="w-24 rounded-md border border-slate-700 bg-[#080C18] px-2.5 py-1.5 text-sm font-mono tabular-nums text-slate-100 focus:border-cyan-400 focus:outline-none"
                  />
                  <span className="text-xs text-slate-400">hrs/wk</span>
                  <button
                    type="submit"
                    className="ml-auto px-3 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md cursor-pointer"
                  >
                    Save
                  </button>
                </div>
                {goalError && (
                  <p role="alert" className="text-xs text-rose-400">
                    {goalError}
                  </p>
                )}
              </form>
            ) : (
              <>
                <div className="mt-3 flex items-baseline justify-between">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-semibold tabular-nums text-slate-50">
                      {stats.progressPercent}%
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      of {formatHours(stats.weeklyGoalHours)}h
                    </span>
                  </div>
                </div>
                <div
                  className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800"
                  role="progressbar"
                  aria-valuenow={stats.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Weekly study goal progress"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      stats.progressPercent >= 100 ? 'bg-emerald-400' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${stats.progressPercent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400 tabular-nums">
                  {stats.hoursShortfall > 0
                    ? `${formatHours(stats.hoursShortfall)} hrs remaining this week`
                    : 'Target achieved this week'}
                </p>
              </>
            )}
          </div>

          {/* KPI 3: Weakest subject (lowest recorded confidence) */}
          <div className="rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Weakest subject</span>
              <TrendingDown className="h-4 w-4 text-amber-300" aria-hidden="true" />
            </div>
            {stats.weakestSubject ? (
              <>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-display text-xl font-bold text-slate-50 truncate">
                    {stats.weakestSubject.subject}
                  </span>
                  <span className="font-mono text-xs font-medium text-amber-300 shrink-0 tabular-nums">
                    {stats.weakestSubject.minConfidence}/5 low
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="tabular-nums">
                    Avg {stats.weakestSubject.avgConfidence.toFixed(1)}/5 ·{' '}
                    {formatHours(stats.weakestSubject.weeklyHours)}h this wk
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickReviseSubject(stats.weakestSubject!.subject)
                    }
                    className="text-cyan-300 hover:text-cyan-200 font-medium whitespace-nowrap cursor-pointer"
                  >
                    Revise
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-400">
                Log a session to detect low-confidence topics.
              </p>
            )}
          </div>

          {/* KPI 4: Study Streak */}
          <div className="rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Study streak</span>
              <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-semibold tabular-nums text-slate-50">
                {stats.studyStreakDays}
              </span>
              <span className="text-xs font-mono text-slate-400">
                {stats.studyStreakDays === 1 ? 'day' : 'days'}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {stats.studyStreakDays > 0
                ? 'Consecutive active study days'
                : 'Log today to start a streak'}
            </p>
          </div>
        </div>
      </section>

      {/* Row 2: Smart Alerts + Quick Log Study Session */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Smart Alerts (F6) */}
        <section
          aria-labelledby="smart-alerts-heading"
          className="lg:col-span-7 rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2
                id="smart-alerts-heading"
                className="font-display text-lg font-semibold text-slate-50"
              >
                Smart Study Alerts
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Live reminders computed from your dates, confidence ratings, and weekly target
              </p>
            </div>
            <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
              {stats.alerts.length} {stats.alerts.length === 1 ? 'alert' : 'alerts'}
            </span>
          </div>

          <div className="space-y-3" data-testid="smart-alerts-list">
            {stats.alerts.map((alert) => {
              const tone = getAlertTone(alert.severity);
              const Icon = tone.Icon;
              return (
                <div
                  key={alert.id}
                  className={`rounded-lg border p-4 transition-colors ${tone.container}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Icon
                        className={`h-4 w-4 mt-0.5 shrink-0 ${tone.label}`}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className={`font-semibold ${tone.label}`}>
                            {tone.tag}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-medium text-slate-200">
                            {alert.title}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-100 leading-relaxed">
                          {alert.message}
                        </p>
                      </div>
                    </div>

                    {alert.subject && (
                      <button
                        type="button"
                        onClick={() => onQuickReviseSubject(alert.subject!)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white border border-slate-700/80 hover:border-slate-500 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Log {alert.subject}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Add Study Session Form (F1) */}
        <section
          id="quick-log-panel"
          aria-labelledby="quick-log-heading"
          className="lg:col-span-5 rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5 sm:p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2
                id="quick-log-heading"
                className="font-display text-lg font-semibold text-slate-50"
              >
                Log Study Session
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Dashboard totals, charts, and alerts update immediately
              </p>
            </div>
            <BookOpen className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          </div>

          <StudyEntryForm
            availableSubjects={availableSubjects}
            preselectedSubject={preselectedSubject}
            onSubmit={onAddEntry}
            compact
          />
        </section>
      </div>

      {/* Row 3: Charts (Study Time per Subject + 7-Day Daily Pulse) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Subject Breakdown Chart */}
        <section
          aria-labelledby="subject-chart-heading"
          className="lg:col-span-7 rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2
                id="subject-chart-heading"
                className="font-display text-lg font-semibold text-slate-50"
              >
                Study Time per Subject
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Time invested and average confidence rating by subject
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#080C18] p-1">
              <button
                type="button"
                onClick={() => setChartWindow('7d')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartWindow === '7d'
                    ? 'bg-cyan-400/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => setChartWindow('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartWindow === 'all'
                    ? 'bg-cyan-400/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All Time
              </button>
            </div>
          </div>

          {chartSubjects.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No subject sessions logged yet. Add a session to visualize your study balance.
            </div>
          ) : (
            <div className="space-y-4" data-testid="subject-chart">
              {chartSubjects.map((subj, idx) => {
                const mins =
                  chartWindow === '7d' ? subj.weeklyMinutes : subj.allTimeMinutes;
                const widthPct = Math.max(
                  mins > 0 ? 4 : 0,
                  Math.round((mins / maxSubjectMinutes) * 100)
                );
                const barColor = SUBJECT_BAR_COLORS[idx % SUBJECT_BAR_COLORS.length];

                return (
                  <div key={subj.subject} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-slate-100 truncate">
                          {subj.subject}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-slate-400 whitespace-nowrap tabular-nums">
                          Conf {subj.avgConfidence.toFixed(1)}/5
                        </span>
                      </div>
                      <span className="font-mono text-slate-200 tabular-nums shrink-0">
                        {formatMinutesLabel(mins)} ({subj.sessionCount})
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 7-Day Daily Pulse Chart */}
        <section
          aria-labelledby="daily-pulse-heading"
          className="lg:col-span-5 rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5 sm:p-6 flex flex-col justify-between"
        >
          <div>
            <h2
              id="daily-pulse-heading"
              className="font-display text-lg font-semibold text-slate-50"
            >
              7-Day Study Rhythm
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Daily minutes across the current 7-day window
            </p>
          </div>

          <div
            className="mt-6 grid grid-cols-7 gap-2 items-end h-44 pt-4 border-b border-slate-800/80 pb-2"
            data-testid="daily-rhythm-chart"
          >
            {stats.daily7DaySeries.map((day) => {
              const barPct = Math.round((day.minutes / maxDailyMinutes) * 100);
              const isToday = day.date === stats.todayStr;
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {day.minutes > 0 ? `${day.minutes}m` : '0'}
                  </span>
                  <div className="w-full max-w-[30px] flex-1 flex items-end">
                    <div
                      title={`${day.date}: ${day.minutes} mins`}
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        day.minutes === 0
                          ? 'bg-slate-800/70 h-1'
                          : isToday
                            ? 'bg-cyan-400'
                            : 'bg-indigo-400/80'
                      }`}
                      style={{
                        height: day.minutes === 0 ? '4px' : `${Math.max(10, barPct)}%`,
                      }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      isToday ? 'text-cyan-300' : 'text-slate-400'
                    }`}
                  >
                    {isToday ? 'Today' : day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              Daily target pace: ~{Math.ceil((stats.weeklyGoalHours * 60) / 7)} mins/day
            </span>
          </div>
        </section>
      </div>

      {/* Recent Sessions Preview */}
      <section
        aria-labelledby="recent-sessions-heading"
        className="rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2
            id="recent-sessions-heading"
            className="font-display text-lg font-semibold text-slate-50"
          >
            Recent Study Logs
          </h2>
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            <span>View & filter all ({entries.length})</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentEntries.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">
            No study sessions recorded yet. Use the Log Study Session form above to add your first entry.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {recentEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-100">
                      {entry.subject}
                    </span>
                    {entry.topic && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-slate-300 truncate">{entry.topic}</span>
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums">
                    {entry.date}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
                  <span className="text-cyan-300 font-semibold">
                    {entry.minutes} mins
                  </span>
                  <span className="text-slate-300">
                    Confidence {entry.confidence}/5
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
