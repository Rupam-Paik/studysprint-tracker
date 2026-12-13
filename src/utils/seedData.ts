import type { ExamItem, StudyEntry } from '../types/study';
import { addDaysToDateString, toLocalDateString } from './studyAnalytics';

/**
 * Generates fictional sample study sessions anchored to today's calendar date
 * so first-time visitors immediately see realistic 7-day totals (3 hours logged
 * towards a 10h goal -> 7 hours short) and an inactive Science alert (3 days ago).
 */
export function createSampleEntries(todayStr: string = toLocalDateString()): StudyEntry[] {
  const now = Date.now();
  return [
    {
      id: 'sample-1',
      date: todayStr,
      subject: 'Maths',
      topic: 'Algebra & Quadratic Equations',
      minutes: 45,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 2,
    },
    {
      id: 'sample-2',
      date: addDaysToDateString(todayStr, -1),
      subject: 'English',
      topic: 'Argumentative Essay Structure',
      minutes: 45,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 26,
    },
    {
      id: 'sample-3',
      date: addDaysToDateString(todayStr, -2),
      subject: 'Computer Science',
      topic: 'Recursion & Binary Search',
      minutes: 45,
      confidence: 5,
      createdAt: now - 1000 * 60 * 60 * 50,
    },
    {
      id: 'sample-4',
      date: addDaysToDateString(todayStr, -3),
      subject: 'Biology',
      topic: 'Cell Division & Genetics',
      minutes: 45,
      confidence: 2,
      createdAt: now - 1000 * 60 * 60 * 74,
    },
  ];
}

export function createSampleExams(todayStr: string = toLocalDateString()): ExamItem[] {
  return [
    {
      id: 'exam-sample-1',
      subject: 'Biology',
      title: 'Midterm Cell & Genetics Quiz',
      date: addDaysToDateString(todayStr, 6),
    },
    {
      id: 'exam-sample-2',
      subject: 'Maths',
      title: 'Algebra Unit Assessment',
      date: addDaysToDateString(todayStr, 11),
    },
  ];
}
