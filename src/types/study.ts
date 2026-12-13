export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export interface StudyEntry {
  id: string;
  date: string; // YYYY-MM-DD in local calendar
  subject: string;
  topic?: string;
  minutes: number;
  confidence: ConfidenceRating;
  createdAt: number;
}

export interface StudyEntryInput {
  date: string;
  subject: string;
  topic?: string;
  minutes: number | string;
  confidence: number | string;
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    date?: string;
    subject?: string;
    topic?: string;
    minutes?: string;
    confidence?: string;
  };
  normalized?: {
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceRating;
  };
}

export interface ExamItem {
  id: string;
  subject: string;
  title: string;
  date: string; // YYYY-MM-DD
}

export interface SubjectSummary {
  subject: string;
  weeklyMinutes: number;
  weeklyHours: number;
  allTimeMinutes: number;
  allTimeHours: number;
  sessionCount: number;
  avgConfidence: number;
  minConfidence: ConfidenceRating;
  lastStudiedDate: string;
  daysSinceLastStudied: number;
}

export interface DailySeriesPoint {
  date: string;
  dayLabel: string;
  minutes: number;
  hours: number;
}

export type AlertSeverity = 'warning' | 'info' | 'success' | 'critical';

export interface SmartAlert {
  id: string;
  type: 'inactive_subject' | 'weekly_target' | 'low_confidence' | 'exam_countdown' | 'empty_log';
  severity: AlertSeverity;
  title: string;
  message: string;
  subject?: string;
}

export interface DashboardStats {
  todayStr: string;
  weeklyMinutes: number;
  weeklyHours: number;
  weeklyGoalHours: number;
  rawProgressPercent: number;
  progressPercent: number;
  hoursShortfall: number;
  weeklySessionCount: number;
  totalSessionCount: number;
  studyStreakDays: number;
  subjectSummaries: SubjectSummary[];
  weakestSubject: SubjectSummary | null;
  daily7DaySeries: DailySeriesPoint[];
  alerts: SmartAlert[];
}

export interface StudyFilterOptions {
  subject: string; // 'ALL' or subject name
  searchQuery: string;
  startDate: string; // '' or YYYY-MM-DD
  endDate: string; // '' or YYYY-MM-DD
}

export type ActiveTab = 'overview' | 'history' | 'focus';

export interface CoachMessage {
  id: string;
  role: 'user' | 'astra';
  text: string;
  timestamp: number;
  source?: 'gemini' | 'local';
}
