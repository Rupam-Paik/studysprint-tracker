import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateString,
  computeDashboardStats,
  computeStudyStreak,
  diffCalendarDays,
  filterAndSortEntries,
  parseStrictDate,
  validateStudyEntry,
  validateWeeklyGoal,
} from './studyAnalytics';
import { createSampleEntries, createSampleExams } from './seedData';
import type { StudyEntry } from '../types/study';

test('parseStrictDate rejects impossible calendar dates and accepts valid dates', () => {
  assert.deepEqual(parseStrictDate('2026-02-28'), { year: 2026, month: 2, day: 28 });
  assert.equal(parseStrictDate('2026-02-30'), null);
  assert.equal(parseStrictDate('2026-04-31'), null);
  assert.equal(parseStrictDate('2026-13-01'), null);
  assert.equal(parseStrictDate('not-a-date'), null);
});

test('validateStudyEntry rejects empty, negative, non-integer confidence, and future dates', () => {
  const today = '2026-12-13';

  const blankRes = validateStudyEntry(
    { date: '', subject: '   ', minutes: '', confidence: 3 },
    today
  );
  assert.equal(blankRes.valid, false);
  assert.ok(blankRes.errors.date);
  assert.ok(blankRes.errors.subject);
  assert.ok(blankRes.errors.minutes);

  const negativeRes = validateStudyEntry(
    { date: today, subject: 'Maths', minutes: -15, confidence: 6 },
    today
  );
  assert.equal(negativeRes.valid, false);
  assert.ok(negativeRes.errors.minutes);
  assert.ok(negativeRes.errors.confidence);

  const futureRes = validateStudyEntry(
    { date: '2026-12-14', subject: 'Maths', minutes: 30, confidence: 4 },
    today
  );
  assert.equal(futureRes.valid, false);
  assert.ok(futureRes.errors.date);

  const validRes = validateStudyEntry(
    { date: today, subject: 'Maths', topic: 'Algebra', minutes: 45, confidence: 3 },
    today
  );
  assert.equal(validRes.valid, true);
  assert.equal(validRes.normalized?.minutes, 45);
  assert.equal(validRes.normalized?.confidence, 3);
});

test('validateWeeklyGoal enforces 1..100 range', () => {
  assert.equal(validateWeeklyGoal(0).valid, false);
  assert.equal(validateWeeklyGoal(-5).valid, false);
  assert.equal(validateWeeklyGoal(10).valid, true);
  assert.equal(validateWeeklyGoal(10.5).value, 10.5);
});

test('7-day window includes today and 6 days before it, excluding 7+ days ago', () => {
  const today = '2026-12-13';
  const entries: StudyEntry[] = [
    { id: '1', date: today, subject: 'Maths', minutes: 60, confidence: 4, createdAt: 3 },
    {
      id: '2',
      date: addDaysToDateString(today, -6),
      subject: 'Science',
      minutes: 60,
      confidence: 2,
      createdAt: 2,
    },
    {
      id: '3',
      date: addDaysToDateString(today, -7),
      subject: 'History',
      minutes: 120,
      confidence: 5,
      createdAt: 1,
    },
  ];

  const stats = computeDashboardStats(entries, 10, [], today);
  assert.equal(stats.weeklyMinutes, 120);
  assert.equal(stats.weeklyHours, 2);
  assert.equal(stats.hoursShortfall, 8);
  assert.equal(stats.progressPercent, 20);
  assert.equal(stats.weakestSubject?.subject, 'Science');
});

test('smart alerts match prompt scenario and react when Biology session is added', () => {
  const today = '2026-12-13';
  const sampleEntries = createSampleEntries(today);
  const sampleExams = createSampleExams(today);

  // Sample has 4 x 45m = 180m = 3 hours, goal = 10h -> 7 hours short!
  // Biology was studied 3 days ago -> "You haven't studied Biology for 3 days. Time to revise it!"
  const initialStats = computeDashboardStats(sampleEntries, 10, sampleExams, today);
  assert.equal(initialStats.weeklyHours, 3);
  assert.equal(initialStats.hoursShortfall, 7);
  assert.equal(initialStats.weakestSubject?.subject, 'Biology');

  const bioAlert = initialStats.alerts.find((a) => a.id === 'inactive-Biology');
  assert.ok(bioAlert);
  assert.match(bioAlert.message, /You haven't studied Biology for 3 days/i);

  const shortfallAlert = initialStats.alerts.find((a) => a.id === 'weekly-target-shortfall');
  assert.ok(shortfallAlert);
  assert.match(shortfallAlert.message, /You're 7 hours short of this week's target/i);

  // Now add a fresh Biology session today
  const updatedEntries: StudyEntry[] = [
    ...sampleEntries,
    {
      id: 'new-bio',
      date: today,
      subject: 'Biology',
      topic: 'Photosynthesis',
      minutes: 60,
      confidence: 4,
      createdAt: Date.now(),
    },
  ];
  const updatedStats = computeDashboardStats(updatedEntries, 10, sampleExams, today);
  assert.equal(updatedStats.weeklyHours, 4);
  assert.equal(updatedStats.hoursShortfall, 6);
  assert.equal(
    updatedStats.alerts.find((a) => a.id === 'inactive-Biology'),
    undefined
  );
});

test('filterAndSortEntries sorts newest first and filters by subject, date range, and search', () => {
  const today = '2026-12-13';
  const entries = createSampleEntries(today);

  const allSorted = filterAndSortEntries(entries, {
    subject: 'ALL',
    searchQuery: '',
    startDate: '',
    endDate: '',
  });
  assert.equal(allSorted[0].subject, 'Maths');
  assert.equal(allSorted[allSorted.length - 1].subject, 'Biology');

  const searchAlgebra = filterAndSortEntries(entries, {
    subject: 'ALL',
    searchQuery: 'quadratic',
    startDate: '',
    endDate: '',
  });
  assert.equal(searchAlgebra.length, 1);
  assert.equal(searchAlgebra[0].subject, 'Maths');

  const dateFiltered = filterAndSortEntries(entries, {
    subject: 'ALL',
    searchQuery: '',
    startDate: addDaysToDateString(today, -1),
    endDate: today,
  });
  assert.equal(dateFiltered.length, 2);
});

test('computeStudyStreak counts consecutive days ending today or yesterday', () => {
  const today = '2026-12-13';
  const entries = createSampleEntries(today);
  assert.equal(computeStudyStreak(entries, today), 4);
  assert.equal(diffCalendarDays(addDaysToDateString(today, -3), today), 3);
});
