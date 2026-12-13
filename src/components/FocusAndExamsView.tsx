import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Check, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { ConfidenceRating, ExamItem } from '../types/study';
import {
  DEFAULT_SUBJECTS,
  diffCalendarDays,
  parseStrictDate,
  toLocalDateString,
} from '../utils/studyAnalytics';

interface FocusAndExamsViewProps {
  availableSubjects: string[];
  initialFocusSubject?: string;
  exams: ExamItem[];
  onSaveFocusSession: (data: {
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) => void;
  onAddExam: (exam: Omit<ExamItem, 'id'>) => void;
  onDeleteExam: (id: string) => void;
}

const TIMER_PRESETS = [
  { label: '15m Recall', minutes: 15 },
  { label: '25m Pomodoro', minutes: 25 },
  { label: '45m Deep Sprint', minutes: 45 },
];

export function FocusAndExamsView({
  availableSubjects,
  initialFocusSubject,
  exams,
  onSaveFocusSession,
  onAddExam,
  onDeleteExam,
}: FocusAndExamsViewProps) {
  const todayStr = toLocalDateString();

  // Focus Timer state
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [focusSubject, setFocusSubject] = useState(initialFocusSubject || 'Biology');
  const [focusTopic, setFocusTopic] = useState('');
  const [focusConfidence, setFocusConfidence] = useState<ConfidenceRating>(3);
  const [timerSavedMessage, setTimerSavedMessage] = useState('');

  // Exam Countdown state
  const [examSubject, setExamSubject] = useState('Biology');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examError, setExamError] = useState('');

  useEffect(() => {
    if (initialFocusSubject) {
      setFocusSubject(initialFocusSubject);
    }
  }, [initialFocusSubject]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  const selectPreset = (mins: number) => {
    setRunning(false);
    setDurationMinutes(mins);
    setSecondsLeft(mins * 60);
    setTimerSavedMessage('');
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(durationMinutes * 60);
    setTimerSavedMessage('');
  };

  const elapsedMinutes = Math.max(
    1,
    Math.round((durationMinutes * 60 - secondsLeft) / 60) || durationMinutes
  );

  const handleLogFocus = () => {
    const subj = focusSubject.trim() || 'General Study';
    const minsToLog = secondsLeft === durationMinutes * 60 ? durationMinutes : elapsedMinutes;
    onSaveFocusSession({
      date: todayStr,
      subject: subj,
      topic: focusTopic.trim() || 'Focus Sprint Session',
      minutes: minsToLog,
      confidence: focusConfidence,
    });
    setRunning(false);
    setSecondsLeft(durationMinutes * 60);
    setFocusTopic('');
    setTimerSavedMessage(`Saved ${minsToLog}m of ${subj} to your study log.`);
    window.setTimeout(() => setTimerSavedMessage(''), 3000);
  };

  const handleExamSubmit = (e: FormEvent) => {
    e.preventDefault();
    const subj = examSubject.trim();
    const title = examTitle.trim();
    if (!subj || !title || !examDate) {
      setExamError('Please enter subject, exam title, and exam date.');
      return;
    }
    if (!parseStrictDate(examDate)) {
      setExamError('Please enter a valid exam date.');
      return;
    }
    setExamError('');
    onAddExam({ subject: subj, title, date: examDate });
    setExamTitle('');
    setExamDate('');
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const timerProgress = Math.round(
    ((durationMinutes * 60 - secondsLeft) / (durationMinutes * 60)) * 100
  );

  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));
  const subjectList = Array.from(new Set([...DEFAULT_SUBJECTS, ...availableSubjects]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
          Focus Timer & Exam Countdowns
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Run timed study sprints that log directly to your history and track upcoming exam dates
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Focus Timer */}
        <section
          aria-labelledby="focus-timer-heading"
          className="lg:col-span-6 rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="focus-timer-heading"
              className="font-display text-lg font-semibold text-slate-50"
            >
              Cosmic Focus Sprint
            </h2>

            <div className="flex items-center gap-1.5">
              {TIMER_PRESETS.map((preset) => (
                <button
                  key={preset.minutes}
                  type="button"
                  onClick={() => selectPreset(preset.minutes)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    durationMinutes === preset.minutes
                      ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200'
                      : 'border-slate-800 bg-[#080C18] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Clock readout */}
          <div className="border-y border-slate-800/80 py-6 text-center">
            <div
              className="font-mono text-5xl sm:text-6xl font-bold tracking-tight text-slate-50 tabular-nums"
              data-testid="focus-timer-display"
            >
              {mm}:{ss}
            </div>
            <div className="mt-4 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-300"
                style={{ width: `${timerProgress}%` }}
              />
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
              >
                {running ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Start Sprint</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                aria-label="Reset focus timer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Link sprint to subject & log */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="focus-subject"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Studying subject
              </label>
              <select
                id="focus-subject"
                value={focusSubject}
                onChange={(e) => setFocusSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {subjectList.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="focus-confidence"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Confidence after sprint
              </label>
              <select
                id="focus-confidence"
                value={focusConfidence}
                onChange={(e) =>
                  setFocusConfidence(Number(e.target.value) as ConfidenceRating)
                }
                className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                <option value={1}>1 — Struggling</option>
                <option value={2}>2 — Shaky</option>
                <option value={3}>3 — Okay</option>
                <option value={4}>4 — Good</option>
                <option value={5}>5 — Mastered</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="focus-topic"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Sprint focus topic (optional)
            </label>
            <input
              id="focus-topic"
              type="text"
              placeholder="e.g. Organic Chemistry flashcards"
              value={focusTopic}
              onChange={(e) => setFocusTopic(e.target.value)}
              className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleLogFocus}
              className="px-4 py-2 text-sm font-semibold text-cyan-200 border border-cyan-400/50 bg-cyan-400/15 hover:bg-cyan-400/25 rounded-lg transition-colors cursor-pointer"
            >
              Save Sprint to Study Log
            </button>
            {timerSavedMessage && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {timerSavedMessage}
              </span>
            )}
          </div>
        </section>

        {/* Exam Countdown Planner */}
        <section
          aria-labelledby="exam-countdown-heading"
          className="lg:col-span-6 rounded-xl border border-slate-800/85 bg-[#0E1324]/90 p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2
                id="exam-countdown-heading"
                className="font-display text-lg font-semibold text-slate-50"
              >
                Exam Countdowns
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Upcoming exams within 14 days also trigger smart revision alerts
              </p>
            </div>
            <Calendar className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </div>

          <form onSubmit={handleExamSubmit} className="space-y-3" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="exam-subject"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Subject
                </label>
                <input
                  id="exam-subject"
                  type="text"
                  value={examSubject}
                  onChange={(e) => setExamSubject(e.target.value)}
                  placeholder="e.g. Physics"
                  className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="exam-date"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Exam date
                </label>
                <input
                  id="exam-date"
                  type="date"
                  min={todayStr}
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <label htmlFor="exam-title" className="sr-only">
                  Exam title
                </label>
                <input
                  id="exam-title"
                  type="text"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Exam title (e.g. Thermodynamics Quiz)"
                  className="w-full rounded-lg border border-slate-700/90 bg-[#080C18] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Exam</span>
              </button>
            </div>
            {examError && (
              <p role="alert" className="text-xs text-rose-400">
                {examError}
              </p>
            )}
          </form>

          <div className="divide-y divide-slate-800/70" data-testid="exam-list">
            {sortedExams.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                No upcoming exams added yet.
              </p>
            ) : (
              sortedExams.map((exam) => {
                const daysLeft = diffCalendarDays(todayStr, exam.date);
                const countdownText =
                  daysLeft < 0
                    ? `${Math.abs(daysLeft)}d ago`
                    : daysLeft === 0
                      ? 'Today'
                      : daysLeft === 1
                        ? 'Tomorrow'
                        : `${daysLeft} days left`;

                return (
                  <div
                    key={exam.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-100 truncate">
                        {exam.title}
                      </div>
                      <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                        {exam.subject} · {exam.date}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          daysLeft >= 0 && daysLeft <= 5
                            ? 'text-amber-300'
                            : 'text-cyan-300'
                        }`}
                      >
                        {countdownText}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteExam(exam.id)}
                        aria-label={`Remove exam ${exam.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-300 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
