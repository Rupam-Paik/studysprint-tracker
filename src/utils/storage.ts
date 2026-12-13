import type { ExamItem, StudyEntry } from '../types/study';
import { createSampleEntries, createSampleExams } from './seedData';

const STORAGE_KEYS = {
  ENTRIES: 'studysprint_entries_v1',
  GOAL_HOURS: 'studysprint_goal_hours_v1',
  EXAMS: 'studysprint_exams_v1',
  INITIALIZED: 'studysprint_initialized_v1',
  MASCOT_POS: 'studysprint_mascot_pos_v1',
} as const;

export interface LoadedStudyState {
  entries: StudyEntry[];
  weeklyGoalHours: number;
  exams: ExamItem[];
}

export function loadStudyState(): LoadedStudyState {
  try {
    const isInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED) === '1';
    if (!isInitialized) {
      const seededEntries = createSampleEntries();
      const seededExams = createSampleExams();
      const defaultGoal = 10;
      localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(seededEntries));
      localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(seededExams));
      localStorage.setItem(STORAGE_KEYS.GOAL_HOURS, String(defaultGoal));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
      return {
        entries: seededEntries,
        weeklyGoalHours: defaultGoal,
        exams: seededExams,
      };
    }

    const rawEntries = localStorage.getItem(STORAGE_KEYS.ENTRIES);
    const rawGoal = localStorage.getItem(STORAGE_KEYS.GOAL_HOURS);
    const rawExams = localStorage.getItem(STORAGE_KEYS.EXAMS);

    const parsedEntries = rawEntries ? (JSON.parse(rawEntries) as StudyEntry[]) : [];
    const parsedGoal = rawGoal ? Number(rawGoal) : 10;
    const parsedExams = rawExams ? (JSON.parse(rawExams) as ExamItem[]) : [];

    let entriesList = Array.isArray(parsedEntries) ? parsedEntries : [];
    let examsList = Array.isArray(parsedExams) ? parsedExams : [];

    if (localStorage.getItem('studysprint_bio_migrated') !== '1') {
      entriesList = entriesList.map((e) =>
        e.id === 'sample-4' && e.subject === 'Science'
          ? { ...e, subject: 'Biology' }
          : e
      );
      examsList = examsList.map((ex) =>
        ex.id === 'exam-sample-1' && ex.subject === 'Science'
          ? { ...ex, subject: 'Biology', title: 'Midterm Cell & Genetics Quiz' }
          : ex
      );
      localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entriesList));
      localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(examsList));
      localStorage.setItem('studysprint_bio_migrated', '1');
    }

    return {
      entries: entriesList,
      weeklyGoalHours: Number.isFinite(parsedGoal) && parsedGoal >= 1 ? parsedGoal : 10,
      exams: examsList,
    };
  } catch {
    return {
      entries: createSampleEntries(),
      weeklyGoalHours: 10,
      exams: createSampleExams(),
    };
  }
}

export function saveEntries(entries: StudyEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveWeeklyGoalHours(hours: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GOAL_HOURS, String(hours));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveExams(exams: ExamItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadMascotPosition(): { x: number; y: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MASCOT_POS);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { x: number; y: number };
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveMascotPosition(pos: { x: number; y: number }): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MASCOT_POS, JSON.stringify(pos));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
