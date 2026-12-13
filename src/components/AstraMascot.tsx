import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Move, RotateCcw, Send, X } from 'lucide-react';
import type { ActiveTab, CoachMessage, DashboardStats, ExamItem } from '../types/study';
import { formatHours } from '../utils/studyAnalytics';
import { loadMascotPosition, saveMascotPosition } from '../utils/storage';

export type MascotReactionKind =
  | 'tab_overview'
  | 'tab_history'
  | 'tab_focus'
  | 'session_logged'
  | 'goal_updated';

export interface MascotReactionEvent {
  kind: MascotReactionKind;
  nonce: number;
  detail?: string;
}

interface AstraMascotProps {
  stats: DashboardStats;
  exams: ExamItem[];
  activeTab: ActiveTab;
  reactionEvent: MascotReactionEvent | null;
}

const MASCOT_SIZE = 74;
const EDGE_MARGIN = 16;

function clampPosition(x: number, y: number) {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - MASCOT_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - MASCOT_SIZE - EDGE_MARGIN);
  return {
    x: Math.min(maxX, Math.max(EDGE_MARGIN, x)),
    y: Math.min(maxY, Math.max(EDGE_MARGIN, y)),
  };
}

function getDefaultPosition() {
  if (typeof window === 'undefined') return { x: 24, y: 24 };
  return clampPosition(
    window.innerWidth - MASCOT_SIZE - 24,
    window.innerHeight - MASCOT_SIZE - 24
  );
}

const QUICK_PROMPTS = [
  'What should I revise today?',
  'Am I on track for my goal?',
  'Make me a 45-min study plan',
  'Banglish-e study tip dao!',
];

function getReactionCaption(event: MascotReactionEvent): string {
  switch (event.kind) {
    case 'tab_history':
      return 'Inspecting your saved logs!';
    case 'tab_focus':
      return 'Focus thrusters engaged!';
    case 'tab_overview':
      return 'Charting your weekly orbit!';
    case 'session_logged':
      return event.detail ? `Logged ${event.detail}! Orbit boosted!` : 'Session logged! Orbit boosted!';
    case 'goal_updated':
      return event.detail ? `New goal locked: ${event.detail}h/wk!` : 'Weekly goal updated!';
  }
}

export function AstraMascot({
  stats,
  exams,
  activeTab,
  reactionEvent,
}: AstraMascotProps) {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const saved = loadMascotPosition();
    return saved ? clampPosition(saved.x, saved.y) : getDefaultPosition();
  });
  const [chatOpen, setChatOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [activeReaction, setActiveReaction] = useState<MascotReactionEvent | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: 'astra-welcome',
      role: 'astra',
      text: `Hi! I'm Astra, your cosmic study navigator. Drag me anywhere on screen, or ask me about your ${formatHours(stats.weeklyHours)}h progress and next revision step!`,
      timestamp: Date.now(),
    },
  ]);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    movedDistance: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    movedDistance: 0,
  });

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!reactionEvent) return;
    setActiveReaction(reactionEvent);
    const timer = window.setTimeout(() => {
      setActiveReaction((curr) =>
        curr?.nonce === reactionEvent.nonce ? null : curr
      );
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [reactionEvent]);

  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => clampPosition(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (chatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatOpen]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      movedDistance: 0,
    };
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    ds.movedDistance = Math.hypot(dx, dy);
    if (ds.movedDistance > 6) {
      setIsDragging(true);
    }
    const nextPos = clampPosition(ds.originX + dx, ds.originY + dy);
    setPos(nextPos);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;
    ds.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }

    if (ds.movedDistance > 6) {
      const finalPos = clampPosition(
        ds.originX + (e.clientX - ds.startX),
        ds.originY + (e.clientY - ds.startY)
      );
      setPos(finalPos);
      saveMascotPosition(finalPos);
      window.setTimeout(() => setIsDragging(false), 40);
    } else {
      setIsDragging(false);
      setChatOpen((open) => !open);
    }
  };

  const buildDashboardContext = () => ({
    weeklyHours: stats.weeklyHours,
    weeklyGoalHours: stats.weeklyGoalHours,
    hoursShortfall: stats.hoursShortfall,
    progressPercent: stats.progressPercent,
    studyStreakDays: stats.studyStreakDays,
    weakestSubject: stats.weakestSubject
      ? {
          subject: stats.weakestSubject.subject,
          avgConfidence: stats.weakestSubject.avgConfidence,
          minConfidence: stats.weakestSubject.minConfidence,
          weeklyHours: stats.weakestSubject.weeklyHours,
        }
      : null,
    subjectSummaries: stats.subjectSummaries.map((s) => ({
      subject: s.subject,
      weeklyHours: s.weeklyHours,
      avgConfidence: s.avgConfidence,
      daysSinceLastStudied: s.daysSinceLastStudied,
    })),
    alerts: stats.alerts.map((a) => ({ title: a.title, message: a.message })),
    exams: exams.map((e) => ({ subject: e.subject, title: e.title, date: e.date })),
  });

  const sendMessageToAstra = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: CoachMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setApiError('');
    setLoading(true);

    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          context: buildDashboardContext(),
        }),
      });

      const payload = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !payload.reply) {
        setApiError(payload.error || 'Unable to reach Astra AI right now.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `astra-${Date.now()}`,
          role: 'astra',
          text: payload.reply!,
          timestamp: Date.now(),
          source: 'gemini',
        },
      ]);
    } catch {
      setApiError('Network error contacting Astra AI coach.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessageToAstra(input);
  };

  const generateOfflineSummary = () => {
    const lines: string[] = [];
    if (stats.hoursShortfall > 0) {
      lines.push(
        `You are ${formatHours(stats.hoursShortfall)}h short of your ${formatHours(stats.weeklyGoalHours)}h goal (${stats.progressPercent}% complete).`
      );
    } else {
      lines.push(`Great job! You've hit your ${formatHours(stats.weeklyGoalHours)}h weekly goal.`);
    }
    if (stats.weakestSubject) {
      lines.push(
        `Prioritize ${stats.weakestSubject.subject} today — it has your lowest recorded confidence (${stats.weakestSubject.minConfidence}/5).`
      );
    }
    const inactive = stats.alerts.find((a) => a.type === 'inactive_subject');
    if (inactive) {
      lines.push(inactive.message);
    }
    setMessages((prev) => [
      ...prev,
      {
        id: `astra-local-${Date.now()}`,
        role: 'astra',
        text: `Offline Dashboard Summary: ${lines.join(' ')}`,
        timestamp: Date.now(),
        source: 'local',
      },
    ]);
    setApiError('');
  };

  const resetMascotPos = () => {
    const def = getDefaultPosition();
    setPos(def);
    saveMascotPosition(def);
  };

  const openOnLeft = typeof window !== 'undefined' && pos.x > window.innerWidth / 2;
  const openAbove = typeof window !== 'undefined' && pos.y > window.innerHeight / 2;

  // Determine topic-specific motion keyframes when Astra reacts
  const getMascotMotion = () => {
    if (!activeReaction) {
      return { rotate: 0, scale: 1, y: 0 };
    }
    switch (activeReaction.kind) {
      case 'tab_history':
        return {
          rotate: [0, -18, 12, -10, 0],
          y: [0, -10, 0, -6, 0],
          scale: [1, 1.15, 1.05, 1.1, 1],
        };
      case 'tab_focus':
        return {
          y: [0, -15, -3, -12, 0],
          scale: [1, 1.18, 1.06, 1.14, 1],
          rotate: [0, -6, 6, 0],
        };
      case 'session_logged':
      case 'goal_updated':
        return {
          rotate: [0, 360],
          scale: [1, 1.24, 1],
          y: [0, -14, 0],
        };
      case 'tab_overview':
      default:
        return {
          rotate: [0, -12, 12, 0],
          scale: [1, 1.16, 1],
          y: [0, -8, 0],
        };
    }
  };

  const isFocusMode = activeTab === 'focus' || activeReaction?.kind === 'tab_focus';
  const isHistoryMode = activeReaction?.kind === 'tab_history';
  const isCelebrateMode =
    activeReaction?.kind === 'session_logged' || activeReaction?.kind === 'goal_updated';

  return (
    <>
      {/* Draggable Astra Mascot Container */}
      <div
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          width: `${MASCOT_SIZE}px`,
          height: `${MASCOT_SIZE}px`,
        }}
        className="fixed top-0 left-0 z-40 touch-none select-none"
      >
        {/* Topic-matched Floating Speech Bubble */}
        <AnimatePresence>
          {activeReaction && !chatOpen && (
            <motion.div
              key={`bubble-${activeReaction.nonce}`}
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.92 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 w-max max-w-[205px] rounded-xl border border-cyan-400/45 bg-[#0C1226]/95 px-3 py-2 text-xs font-medium text-cyan-100 shadow-lg backdrop-blur-md ${
                openOnLeft ? 'right-[86px]' : 'left-[86px]'
              }`}
              data-testid="astra-reaction-bubble"
            >
              {getReactionCaption(activeReaction)}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stationary Accessible Button Hitbox */}
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setChatOpen((o) => !o);
            }
          }}
          aria-label={chatOpen ? 'Close Astra study coach' : 'Talk to Astra, your moveable study mascot'}
          aria-expanded={chatOpen}
          title="Drag to move Astra · Click to chat"
          data-testid="astra-mascot-button"
          className={`group relative flex h-full w-full items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
            isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'
          }`}
        >
          {/* Dynamic Cosmic Halo (shifts amber/cyan in Focus mode) */}
          <span
            aria-hidden="true"
            className={`absolute inset-1 rounded-full blur-md animate-orbit-pulse ${
              isFocusMode
                ? 'bg-amber-400/30'
                : isCelebrateMode
                  ? 'bg-emerald-400/35'
                  : 'bg-cyan-400/20'
            }`}
          />

          {/* Celebratory Star Burst on Log/Goal */}
          <AnimatePresence>
            {isCelebrateMode && (
              <motion.div
                key={`burst-${activeReaction?.nonce}`}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.55, 1.85] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
              >
                <svg viewBox="0 0 80 80" className="h-full w-full">
                  <circle cx="10" cy="14" r="3" fill="#FDE047" />
                  <circle cx="70" cy="14" r="2.5" fill="#22D3EE" />
                  <circle cx="12" cy="66" r="2.5" fill="#34D399" />
                  <circle cx="68" cy="66" r="3" fill="#FDE047" />
                </svg>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated Owl Body + Topic Props */}
          <motion.div
            key={activeReaction ? `react-${activeReaction.nonce}` : 'idle'}
            animate={getMascotMotion()}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex items-center justify-center"
          >
            <svg
              viewBox="0 0 80 80"
              className={`relative h-[70px] w-[70px] drop-shadow-[0_6px_14px_rgba(6,182,212,0.35)] ${
                isDragging ? '' : 'animate-float-gentle'
              }`}
              aria-hidden="true"
            >
              {/* Outer cosmic ring */}
              <circle
                cx="40"
                cy="42"
                r="31"
                fill="#0F172A"
                stroke={isFocusMode ? '#F59E0B' : '#22D3EE'}
                strokeWidth="2"
              />
              {/* Star antenna */}
              <line x1="40" y1="11" x2="40" y2="5" stroke="#67E8F9" strokeWidth="2" />
              <path
                d="M40 1L41.6 4.4L45 6L41.6 7.6L40 11L38.4 7.6L35 6L38.4 4.4L40 1Z"
                fill="#FCD34D"
              />
              {/* Owl ear tufts */}
              <path d="M22 26L17 17L28 22Z" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.5" />
              <path d="M58 26L63 17L52 22Z" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.5" />
              {/* Owl head & chest */}
              <ellipse cx="40" cy="43" rx="21" ry="20" fill="#1E293B" />
              <ellipse cx="40" cy="52" rx="13" ry="10" fill="#334155" />
              {/* Star badge on chest */}
              <circle cx="40" cy="52" r="3.5" fill={isFocusMode ? '#F59E0B' : '#22D3EE'} />
              {/* Goggles / Eye sockets */}
              <circle cx="31.5" cy="36" r="7.5" fill="#090D1A" stroke="#38BDF8" strokeWidth="1.5" />
              <circle cx="48.5" cy="36" r="7.5" fill="#090D1A" stroke="#38BDF8" strokeWidth="1.5" />
              {/* Glowing eyes */}
              <circle cx="31.5" cy="36" r="3.5" fill={isHistoryMode ? '#67E8F9' : '#FDE047'} />
              <circle cx="48.5" cy="36" r="3.5" fill={isHistoryMode ? '#67E8F9' : '#FDE047'} />
              <circle cx="32.7" cy="34.8" r="1.2" fill="#FFFFFF" />
              <circle cx="49.7" cy="34.8" r="1.2" fill="#FFFFFF" />
              {/* Beak */}
              <path d="M37 41L43 41L40 46Z" fill="#F59E0B" />
            </svg>

            {/* Topic-Matched Animated Accessory Overlay */}
            <AnimatePresence>
              {isHistoryMode && (
                <motion.svg
                  key="prop-history"
                  initial={{ opacity: 0, scale: 0.4, rotate: -25 }}
                  animate={{ opacity: 1, scale: 1, rotate: [0, -10, 8, 0] }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.5 }}
                  viewBox="0 0 32 32"
                  className="pointer-events-none absolute -top-2 -left-2 h-8 w-8 drop-shadow"
                  aria-hidden="true"
                >
                  {/* Mini Magnifying Glass for History */}
                  <circle cx="13" cy="13" r="7.5" fill="#0F172A" stroke="#67E8F9" strokeWidth="2.5" />
                  <circle cx="11" cy="11" r="2.2" fill="#BAE6FD" opacity="0.7" />
                  <line x1="18.5" y1="18.5" x2="26" y2="26" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
                </motion.svg>
              )}

              {isFocusMode && (
                <motion.svg
                  key="prop-focus"
                  initial={{ opacity: 0, scale: 0.4, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: [0, -3, 0] }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.55 }}
                  viewBox="0 0 32 32"
                  className="pointer-events-none absolute -top-2 -right-2 h-8 w-8 drop-shadow"
                  aria-hidden="true"
                >
                  {/* Mini Cosmic Stopwatch for Focus Mode */}
                  <circle cx="16" cy="17" r="9.5" fill="#0F172A" stroke="#F59E0B" strokeWidth="2.2" />
                  <rect x="13.5" y="4" width="5" height="3" rx="1" fill="#FCD34D" />
                  <line x1="16" y1="17" x2="16" y2="11.5" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
                  <line x1="16" y1="17" x2="20.5" y2="19" stroke="#FCD34D" strokeWidth="1.8" strokeLinecap="round" />
                </motion.svg>
              )}

              {activeReaction?.kind === 'tab_overview' && (
                <motion.svg
                  key="prop-overview"
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1, rotate: [0, 15, 0] }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.5 }}
                  viewBox="0 0 32 32"
                  className="pointer-events-none absolute -top-2 -right-2 h-8 w-8 drop-shadow"
                  aria-hidden="true"
                >
                  {/* Mini Orbit Chart Planet */}
                  <circle cx="16" cy="16" r="7" fill="#22D3EE" opacity="0.9" />
                  <ellipse cx="16" cy="16" rx="13" ry="4.5" transform="rotate(-25 16 16)" fill="none" stroke="#FDE047" strokeWidth="2" />
                </motion.svg>
              )}
            </AnimatePresence>
          </motion.div>

          <span className="pointer-events-none absolute -bottom-1 rounded-md border border-slate-700 bg-[#0B1020] px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200 shadow-sm">
            Astra
          </span>
        </button>
      </div>

      {/* Astra Interactive Chat Panel */}
      <AnimatePresence>
        {chatOpen && (
          <motion.aside
            key="astra-chat-dialog"
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Chat with Astra study coach"
            data-testid="astra-chat-panel"
            style={
              typeof window !== 'undefined' && window.innerWidth >= 640
                ? {
                    left: openOnLeft
                      ? `${Math.max(16, pos.x - 356)}px`
                      : `${Math.min(window.innerWidth - 360, pos.x + MASCOT_SIZE + 12)}px`,
                    top: openAbove
                      ? `${Math.max(72, pos.y - 380)}px`
                      : `${Math.min(window.innerHeight - 440, Math.max(72, pos.y))}px`,
                  }
                : undefined
            }
            className="fixed z-50 bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-auto sm:w-[344px] h-[420px] max-h-[75vh] rounded-xl border border-slate-700/90 bg-[#0C1122]/95 backdrop-blur-md shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-slate-50">
                  Astra Study Coach
                </span>
                <span className="text-[11px] text-cyan-300 font-mono">AI</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={resetMascotPos}
                  title="Reset Astra position"
                  aria-label="Reset Astra position"
                  className="p-1.5 text-slate-400 hover:text-slate-200 rounded-md cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span
                  title="Drag the Astra icon to reposition"
                  className="p-1.5 text-slate-500 hidden sm:inline-flex"
                >
                  <Move className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close Astra chat"
                  className="p-1.5 text-slate-400 hover:text-white rounded-md cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 text-sm">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-cyan-400 text-slate-950 font-medium'
                        : 'border border-slate-800 bg-[#131A33] text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-xl border border-slate-800 bg-[#131A33] px-3.5 py-2 text-xs text-cyan-200">
                    Astra is reading your study orbit...
                  </div>
                </div>
              )}

              {apiError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200 space-y-2"
                >
                  <p>{apiError}</p>
                  <button
                    type="button"
                    onClick={generateOfflineSummary}
                    className="px-2.5 py-1 text-xs font-medium text-slate-100 border border-slate-600 hover:border-slate-400 rounded-md cursor-pointer"
                  >
                    Show Offline Dashboard Summary
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestions */}
            <div className="border-t border-slate-800/80 px-3 py-2 flex gap-1.5 overflow-x-auto">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessageToAstra(q)}
                  className="px-2.5 py-1 text-[11px] font-medium text-cyan-200 border border-slate-700/80 hover:border-cyan-400/60 bg-[#080C18] rounded-md whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-800 px-3 py-2.5 flex items-center gap-2 bg-[#090D1A]"
            >
              <label htmlFor="astra-chat-input" className="sr-only">
                Ask Astra a study question
              </label>
              <input
                id="astra-chat-input"
                type="text"
                placeholder="Ask Astra anything..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                className="flex-1 rounded-lg border border-slate-700/90 bg-[#0E1324] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message to Astra"
                className="p-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
