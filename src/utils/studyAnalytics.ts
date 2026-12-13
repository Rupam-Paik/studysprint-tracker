import type {
  ConfidenceRating,
  DailySeriesPoint,
  DashboardStats,
  ExamItem,
  SmartAlert,
  StudyEntry,
  StudyEntryInput,
  StudyFilterOptions,
  SubjectSummary,
  ValidationResult,
} from '../types/study';

export const DEFAULT_SUBJECTS = [
  'Maths',
  'Biology',
  'Physics',
  'Chemistry',
  'Computer Science',
  'English',
  'History',
];

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const parsed = parseStrictDate(dateStr);
  if (!parsed) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseStrictDate(
  dateStr: string
): { year: number; month: number; day: number } | null {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 2000 || year > 2100) return null;
  if (month < 1 || month > 12) return null;

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Returns (toDateStr - fromDateStr) in whole calendar days.
 */
export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseStrictDate(fromDateStr);
  const to = parseStrictDate(toDateStr);
  if (!from || !to) {
    throw new Error(`Cannot diff invalid dates: ${fromDateStr}, ${toDateStr}`);
  }
  const msPerDay = 86_400_000;
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtc - fromUtc) / msPerDay);
}

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export function formatMinutesLabel(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function validateStudyEntry(
  input: StudyEntryInput,
  todayStr: string = toLocalDateString()
): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  const trimmedDate = typeof input.date === 'string' ? input.date.trim() : '';
  const parsedDate = parseStrictDate(trimmedDate);
  if (!trimmedDate) {
    errors.date = 'Please choose a study date.';
  } else if (!parsedDate) {
    errors.date = 'Please enter a valid calendar date (YYYY-MM-DD).';
  } else if (diffCalendarDays(trimmedDate, todayStr) < 0) {
    errors.date = 'Future dates are not allowed for completed study logs.';
  }

  const trimmedSubject = typeof input.subject === 'string' ? input.subject.trim() : '';
  if (!trimmedSubject) {
    errors.subject = 'Please select or enter a subject.';
  } else if (trimmedSubject.length > 50) {
    errors.subject = 'Subject name must be 50 characters or fewer.';
  }

  const trimmedTopic = typeof input.topic === 'string' ? input.topic.trim() : '';
  if (trimmedTopic.length > 100) {
    errors.topic = 'Topic note must be 100 characters or fewer.';
  }

  const rawMinutes =
    typeof input.minutes === 'number' ? input.minutes : Number(String(input.minutes).trim());
  if (String(input.minutes).trim() === '' || Number.isNaN(rawMinutes) || !Number.isFinite(rawMinutes)) {
    errors.minutes = 'Please enter the number of minutes studied.';
  } else if (rawMinutes <= 0) {
    errors.minutes = 'Minutes studied must be greater than 0.';
  } else if (rawMinutes > 1440) {
    errors.minutes = 'Single session cannot exceed 1,440 minutes (24 hours).';
  }

  const rawConfidence =
    typeof input.confidence === 'number'
      ? input.confidence
      : Number(String(input.confidence).trim());
  if (
    !Number.isInteger(rawConfidence) ||
    rawConfidence < 1 ||
    rawConfidence > 5
  ) {
    errors.confidence = 'Confidence must be an integer rating from 1 to 5.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    normalized: {
      date: trimmedDate,
      subject: trimmedSubject,
      topic: trimmedTopic,
      minutes: Math.round(rawMinutes),
      confidence: rawConfidence as ConfidenceRating,
    },
  };
}

export function validateWeeklyGoal(hours: number | string): {
  valid: boolean;
  error?: string;
  value?: number;
} {
  const num = typeof hours === 'number' ? hours : Number(String(hours).trim());
  if (String(hours).trim() === '' || Number.isNaN(num) || !Number.isFinite(num)) {
    return { valid: false, error: 'Enter a valid weekly hours target.' };
  }
  if (num < 1 || num > 100) {
    return { valid: false, error: 'Weekly goal must be between 1 and 100 hours.' };
  }
  return { valid: true, value: Math.round(num * 10) / 10 };
}

export function sortEntriesNewestFirst(entries: StudyEntry[]): StudyEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date > b.date ? -1 : 1;
    }
    return b.createdAt - a.createdAt;
  });
}

export function filterAndSortEntries(
  entries: StudyEntry[],
  filters: StudyFilterOptions
): StudyEntry[] {
  const query = filters.searchQuery.trim().toLowerCase();
  const hasValidStart = Boolean(filters.startDate && parseStrictDate(filters.startDate));
  const hasValidEnd = Boolean(filters.endDate && parseStrictDate(filters.endDate));

  const filtered = entries.filter((entry) => {
    if (filters.subject && filters.subject !== 'ALL') {
      if (entry.subject.toLowerCase() !== filters.subject.toLowerCase()) {
        return false;
      }
    }
    if (hasValidStart && entry.date < filters.startDate) {
      return false;
    }
    if (hasValidEnd && entry.date > filters.endDate) {
      return false;
    }
    if (query) {
      const subjectMatch = entry.subject.toLowerCase().includes(query);
      const topicMatch = (entry.topic ?? '').toLowerCase().includes(query);
      const dateMatch = entry.date.includes(query);
      if (!subjectMatch && !topicMatch && !dateMatch) {
        return false;
      }
    }
    return true;
  });

  return sortEntriesNewestFirst(filtered);
}

export function computeStudyStreak(entries: StudyEntry[], todayStr: string): number {
  const activeDates = new Set(
    entries.filter((e) => diffCalendarDays(e.date, todayStr) >= 0).map((e) => e.date)
  );
  if (activeDates.size === 0) return 0;

  let cursor = todayStr;
  if (!activeDates.has(cursor)) {
    const yesterday = addDaysToDateString(todayStr, -1);
    if (!activeDates.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }
  return streak;
}

export function generateSmartAlerts(params: {
  todayStr: string;
  weeklyHours: number;
  weeklyGoalHours: number;
  subjectSummaries: SubjectSummary[];
  weakestSubject: SubjectSummary | null;
  exams: ExamItem[];
  totalSessionCount: number;
}): SmartAlert[] {
  const {
    todayStr,
    weeklyHours,
    weeklyGoalHours,
    subjectSummaries,
    weakestSubject,
    exams,
    totalSessionCount,
  } = params;

  const alerts: SmartAlert[] = [];

  if (totalSessionCount === 0) {
    alerts.push({
      id: 'empty-log-alert',
      type: 'empty_log',
      severity: 'info',
      title: 'Start logging your sessions',
      message: `Log your first study session to unlock subject insights and track your ${formatHours(weeklyGoalHours)}h weekly target.`,
    });
  }

  // 1. Inactive subject alerts (date-based: >= 3 days since last session)
  const inactiveSubjects = subjectSummaries
    .filter((s) => s.daysSinceLastStudied >= 3)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

  for (const subj of inactiveSubjects.slice(0, 2)) {
    const days = subj.daysSinceLastStudied;
    alerts.push({
      id: `inactive-${subj.subject}`,
      type: 'inactive_subject',
      severity: days >= 5 ? 'critical' : 'warning',
      title: `${subj.subject} needs revision`,
      message: `You haven't studied ${subj.subject} for ${days} ${days === 1 ? 'day' : 'days'}. Time to revise it!`,
      subject: subj.subject,
    });
  }

  // 2. Weekly study-hours shortfall / goal alert
  const shortfall = Math.max(0, Math.round((weeklyGoalHours - weeklyHours) * 10) / 10);
  if (shortfall > 0) {
    const formattedShortfall = formatHours(shortfall);
    const unit = shortfall === 1 ? 'hour' : 'hours';
    const dailyMinutesNeeded = Math.ceil((shortfall * 60) / 7);
    alerts.push({
      id: 'weekly-target-shortfall',
      type: 'weekly_target',
      severity: shortfall >= weeklyGoalHours * 0.5 ? 'warning' : 'info',
      title: 'Weekly study goal pace',
      message: `You're ${formattedShortfall} ${unit} short of this week's target. Add ~${dailyMinutesNeeded} mins/day to bridge the gap.`,
    });
  } else {
    const surplus = Math.round((weeklyHours - weeklyGoalHours) * 10) / 10;
    alerts.push({
      id: 'weekly-target-met',
      type: 'weekly_target',
      severity: 'success',
      title: 'Weekly target achieved',
      message:
        surplus > 0
          ? `Goal complete! You've studied ${formatHours(weeklyHours)} hours this week (+${formatHours(surplus)}h above target).`
          : `Goal complete! You've hit your ${formatHours(weeklyGoalHours)}h target for the last 7 days.`,
    });
  }

  // 3. Low-confidence weakest subject alert
  if (weakestSubject && weakestSubject.avgConfidence <= 3) {
    alerts.push({
      id: `low-conf-${weakestSubject.subject}`,
      type: 'low_confidence',
      severity: weakestSubject.minConfidence <= 2 ? 'warning' : 'info',
      title: `Boost ${weakestSubject.subject} confidence`,
      message: `${weakestSubject.subject} has your lowest confidence (${weakestSubject.avgConfidence.toFixed(1)}/5 avg, ${weakestSubject.minConfidence}/5 low). Schedule a 30-min active recall sprint.`,
      subject: weakestSubject.subject,
    });
  }

  // 4. Upcoming exam alert (within next 14 days)
  const upcomingExams = exams
    .filter((exam) => parseStrictDate(exam.date) !== null)
    .map((exam) => ({
      exam,
      daysLeft: diffCalendarDays(todayStr, exam.date),
    }))
    .filter((item) => item.daysLeft >= 0 && item.daysLeft <= 14)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (upcomingExams.length > 0) {
    const nearest = upcomingExams[0];
    const matchedSubj = subjectSummaries.find(
      (s) => s.subject.toLowerCase() === nearest.exam.subject.toLowerCase()
    );
    const weeklyHrs = matchedSubj ? formatHours(matchedSubj.weeklyHours) : '0';
    const dayPhrase =
      nearest.daysLeft === 0
        ? 'today'
        : nearest.daysLeft === 1
          ? 'tomorrow'
          : `in ${nearest.daysLeft} days`;
    alerts.push({
      id: `exam-${nearest.exam.id}`,
      type: 'exam_countdown',
      severity: nearest.daysLeft <= 3 ? 'critical' : 'warning',
      title: `${nearest.exam.subject} exam ${dayPhrase}`,
      message: `${nearest.exam.title} (${nearest.exam.subject}) is ${dayPhrase}. You've logged ${weeklyHrs}h for ${nearest.exam.subject} in the last 7 days.`,
      subject: nearest.exam.subject,
    });
  }

  return alerts;
}

export function computeDashboardStats(
  entries: StudyEntry[],
  weeklyGoalHours: number,
  exams: ExamItem[] = [],
  todayStr: string = toLocalDateString()
): DashboardStats {
  const validGoal = validateWeeklyGoal(weeklyGoalHours).value ?? 10;

  let weeklyMinutes = 0;
  let weeklySessionCount = 0;

  const subjectAccumulator = new Map<
    string,
    {
      displayName: string;
      weeklyMinutes: number;
      allTimeMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      minConfidence: ConfidenceRating;
      lastStudiedDate: string;
    }
  >();

  // Build 7-day map: [today - 6, ..., today]
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dailyMap = new Map<string, number>();
  const orderedDates: string[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dStr = addDaysToDateString(todayStr, offset);
    orderedDates.push(dStr);
    dailyMap.set(dStr, 0);
  }

  for (const entry of entries) {
    if (!parseStrictDate(entry.date)) continue;

    const daysAgo = diffCalendarDays(entry.date, todayStr);
    const isWithinLast7Days = daysAgo >= 0 && daysAgo <= 6;

    if (isWithinLast7Days) {
      weeklyMinutes += entry.minutes;
      weeklySessionCount += 1;
      dailyMap.set(entry.date, (dailyMap.get(entry.date) ?? 0) + entry.minutes);
    }

    const key = entry.subject.trim().toLowerCase();
    const existing = subjectAccumulator.get(key);
    if (!existing) {
      subjectAccumulator.set(key, {
        displayName: entry.subject.trim(),
        weeklyMinutes: isWithinLast7Days ? entry.minutes : 0,
        allTimeMinutes: entry.minutes,
        sessionCount: 1,
        confidenceSum: entry.confidence,
        minConfidence: entry.confidence,
        lastStudiedDate: entry.date,
      });
    } else {
      existing.weeklyMinutes += isWithinLast7Days ? entry.minutes : 0;
      existing.allTimeMinutes += entry.minutes;
      existing.sessionCount += 1;
      existing.confidenceSum += entry.confidence;
      if (entry.confidence < existing.minConfidence) {
        existing.minConfidence = entry.confidence;
      }
      if (entry.date > existing.lastStudiedDate) {
        existing.lastStudiedDate = entry.date;
      }
    }
  }

  const subjectSummaries: SubjectSummary[] = Array.from(subjectAccumulator.values())
    .map((item) => ({
      subject: item.displayName,
      weeklyMinutes: item.weeklyMinutes,
      weeklyHours: Math.round((item.weeklyMinutes / 60) * 100) / 100,
      allTimeMinutes: item.allTimeMinutes,
      allTimeHours: Math.round((item.allTimeMinutes / 60) * 100) / 100,
      sessionCount: item.sessionCount,
      avgConfidence: Math.round((item.confidenceSum / item.sessionCount) * 10) / 10,
      minConfidence: item.minConfidence,
      lastStudiedDate: item.lastStudiedDate,
      daysSinceLastStudied: Math.max(0, diffCalendarDays(item.lastStudiedDate, todayStr)),
    }))
    .sort((a, b) => b.weeklyMinutes - a.weeklyMinutes || b.allTimeMinutes - a.allTimeMinutes);

  // Weakest subject based on lowest recorded confidence (minConfidence first, then avgConfidence, then fewest minutes)
  let weakestSubject: SubjectSummary | null = null;
  if (subjectSummaries.length > 0) {
    weakestSubject = [...subjectSummaries].sort((a, b) => {
      if (a.minConfidence !== b.minConfidence) {
        return a.minConfidence - b.minConfidence;
      }
      if (a.avgConfidence !== b.avgConfidence) {
        return a.avgConfidence - b.avgConfidence;
      }
      return a.weeklyMinutes - b.weeklyMinutes;
    })[0];
  }

  const weeklyHours = Math.round((weeklyMinutes / 60) * 100) / 100;
  const rawProgressPercent = Math.round((weeklyHours / validGoal) * 100);
  const progressPercent = Math.min(100, Math.max(0, rawProgressPercent));
  const hoursShortfall = Math.max(0, Math.round((validGoal - weeklyHours) * 10) / 10);

  const daily7DaySeries: DailySeriesPoint[] = orderedDates.map((dStr) => {
    const parsed = parseStrictDate(dStr)!;
    const utcDay = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
    const mins = dailyMap.get(dStr) ?? 0;
    return {
      date: dStr,
      dayLabel: dayNames[utcDay],
      minutes: mins,
      hours: Math.round((mins / 60) * 100) / 100,
    };
  });

  const studyStreakDays = computeStudyStreak(entries, todayStr);

  const alerts = generateSmartAlerts({
    todayStr,
    weeklyHours,
    weeklyGoalHours: validGoal,
    subjectSummaries,
    weakestSubject,
    exams,
    totalSessionCount: entries.length,
  });

  return {
    todayStr,
    weeklyMinutes,
    weeklyHours,
    weeklyGoalHours: validGoal,
    rawProgressPercent,
    progressPercent,
    hoursShortfall,
    weeklySessionCount,
    totalSessionCount: entries.length,
    studyStreakDays,
    subjectSummaries,
    weakestSubject,
    daily7DaySeries,
    alerts,
  };
}
