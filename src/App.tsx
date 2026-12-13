import { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import type {
  ActiveTab,
  ConfidenceRating,
  ExamItem,
  StudyEntry,
} from './types/study';
import {
  computeDashboardStats,
  DEFAULT_SUBJECTS,
  sortEntriesNewestFirst,
  toLocalDateString,
} from './utils/studyAnalytics';
import { createSampleEntries, createSampleExams } from './utils/seedData';
import {
  loadStudyState,
  saveEntries,
  saveExams,
  saveWeeklyGoalHours,
} from './utils/storage';
import { CosmicBackground } from './components/CosmicBackground';
import { CosmicIntro } from './components/CosmicIntro';
import { HeaderBar } from './components/HeaderBar';
import { DashboardOverview } from './components/DashboardOverview';
import { StudyHistoryView } from './components/StudyHistoryView';
import { FocusAndExamsView } from './components/FocusAndExamsView';
import { StudyEntryForm } from './components/StudyEntryForm';
import {
  AstraMascot,
  type MascotReactionEvent,
  type MascotReactionKind,
} from './components/AstraMascot';

function shouldSkipIntro(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  return false;
}

export default function App() {
  const initialState = useMemo(() => loadStudyState(), []);

  const [showIntro, setShowIntro] = useState<boolean>(() => !shouldSkipIntro());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [entries, setEntries] = useState<StudyEntry[]>(() =>
    sortEntriesNewestFirst(initialState.entries)
  );
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(
    initialState.weeklyGoalHours
  );
  const [exams, setExams] = useState<ExamItem[]>(initialState.exams);

  // Modal state for adding/editing study entries from any tab
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<StudyEntry | null>(null);
  const [preselectedSubject, setPreselectedSubject] = useState<string | undefined>(
    undefined
  );
  const [reactionEvent, setReactionEvent] = useState<MascotReactionEvent | null>(null);

  const triggerReaction = useCallback((kind: MascotReactionKind, detail?: string) => {
    setReactionEvent({ kind, nonce: Date.now() + Math.random(), detail });
  }, []);

  const handleSelectTab = useCallback(
    (tab: ActiveTab) => {
      setActiveTab(tab);
      if (tab === 'overview') triggerReaction('tab_overview');
      else if (tab === 'history') triggerReaction('tab_history');
      else if (tab === 'focus') triggerReaction('tab_focus');
    },
    [triggerReaction]
  );

  // Persist entries, goal, and exams to localStorage whenever they change
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveWeeklyGoalHours(weeklyGoalHours);
  }, [weeklyGoalHours]);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  const todayStr = toLocalDateString();

  const stats = useMemo(
    () => computeDashboardStats(entries, weeklyGoalHours, exams, todayStr),
    [entries, weeklyGoalHours, exams, todayStr]
  );

  const availableSubjects = useMemo(() => {
    const fromLogs = entries.map((e) => e.subject.trim()).filter(Boolean);
    return Array.from(new Set([...DEFAULT_SUBJECTS, ...fromLogs])).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [entries]);

  const handleAddEntry = useCallback(
    (data: {
      date: string;
      subject: string;
      topic: string;
      minutes: number;
      confidence: ConfidenceRating;
    }) => {
      const newEntry: StudyEntry = {
        id: `study-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: data.date,
        subject: data.subject,
        topic: data.topic || undefined,
        minutes: data.minutes,
        confidence: data.confidence,
        createdAt: Date.now(),
      };
      setEntries((prev) => sortEntriesNewestFirst([newEntry, ...prev]));
      setPreselectedSubject(undefined);
      triggerReaction('session_logged', `${data.minutes}m ${data.subject}`);
    },
    [triggerReaction]
  );

  const handleSaveModalEntry = (data: {
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) => {
    if (editingEntry) {
      setEntries((prev) =>
        sortEntriesNewestFirst(
          prev.map((item) =>
            item.id === editingEntry.id
              ? {
                  ...item,
                  date: data.date,
                  subject: data.subject,
                  topic: data.topic || undefined,
                  minutes: data.minutes,
                  confidence: data.confidence,
                }
              : item
          )
        )
      );
      setEditingEntry(null);
    } else {
      handleAddEntry(data);
    }
    setModalOpen(false);
  };

  const handleDeleteEntry = useCallback((id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleOpenNewSessionModal = () => {
    setEditingEntry(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (entry: StudyEntry) => {
    setEditingEntry(entry);
    setModalOpen(true);
  };

  const handleQuickReviseSubject = (subject: string) => {
    setPreselectedSubject(subject);
    setEditingEntry(null);
    setModalOpen(true);
  };

  const handleOpenFocusTimer = (subject?: string) => {
    if (subject) setPreselectedSubject(subject);
    handleSelectTab('focus');
  };

  const handleUpdateGoal = (newGoalHours: number) => {
    setWeeklyGoalHours(newGoalHours);
    triggerReaction('goal_updated', String(newGoalHours));
  };

  const handleAddExam = (exam: Omit<ExamItem, 'id'>) => {
    const newExam: ExamItem = {
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...exam,
    };
    setExams((prev) => [...prev, newExam]);
  };

  const handleDeleteExam = (id: string) => {
    setExams((prev) => prev.filter((e) => e.id !== id));
  };

  const handleResetSampleData = () => {
    const today = toLocalDateString();
    setEntries(sortEntriesNewestFirst(createSampleEntries(today)));
    setExams(createSampleExams(today));
    setWeeklyGoalHours(10);
  };

  return (
    <div id="top" className="relative min-h-screen flex flex-col text-slate-100">
      <CosmicBackground />

      <CosmicIntro
        visible={showIntro}
        onComplete={() => setShowIntro(false)}
      />

      <HeaderBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenNewSession={handleOpenNewSessionModal}
      />

      <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8 pb-24">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeTab === 'overview' && (
            <DashboardOverview
              stats={stats}
              entries={entries}
              availableSubjects={availableSubjects}
              preselectedSubject={preselectedSubject}
              onAddEntry={handleAddEntry}
              onUpdateGoal={handleUpdateGoal}
              onQuickReviseSubject={handleQuickReviseSubject}
              onOpenHistory={() => handleSelectTab('history')}
              onOpenFocusTimer={handleOpenFocusTimer}
            />
          )}

          {activeTab === 'history' && (
            <StudyHistoryView
              entries={entries}
              availableSubjects={availableSubjects}
              onEditEntry={handleOpenEditModal}
              onDeleteEntry={handleDeleteEntry}
              onOpenNewSession={handleOpenNewSessionModal}
              onResetSampleData={handleResetSampleData}
            />
          )}

          {activeTab === 'focus' && (
            <FocusAndExamsView
              availableSubjects={availableSubjects}
              initialFocusSubject={preselectedSubject ?? stats.weakestSubject?.subject}
              exams={exams}
              onSaveFocusSession={handleAddEntry}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
            />
          )}
        </motion.div>
      </main>

      <footer className="relative z-10 border-t border-slate-800/70 bg-[#070913]/80 py-5 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>StudySprint · Smart Study Planner</span>
          <span>Data saved locally in your browser · No account required</span>
        </div>
      </footer>

      {/* Add / Edit Study Session Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setModalOpen(false);
              setEditingEntry(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-modal-title"
            className="w-full max-w-lg rounded-xl border border-slate-700/90 bg-[#0D1224] p-5 sm:p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2
                id="session-modal-title"
                className="font-display text-lg font-semibold text-slate-50"
              >
                {editingEntry ? 'Edit Study Session' : 'Log Study Session'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingEntry(null);
                }}
                aria-label="Close session form"
                className="p-1.5 text-slate-400 hover:text-white rounded-md cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <StudyEntryForm
              initialEntry={editingEntry}
              availableSubjects={availableSubjects}
              preselectedSubject={preselectedSubject}
              onSubmit={handleSaveModalEntry}
              onCancel={() => {
                setModalOpen(false);
                setEditingEntry(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Moveable & Talkable Cosmic Mascot ("Astra") */}
      <AstraMascot
        stats={stats}
        exams={exams}
        activeTab={activeTab}
        reactionEvent={reactionEvent}
      />
    </div>
  );
}
