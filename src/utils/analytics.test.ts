import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSemesterActivitySeries,
  buildStatusDistribution,
  computeAnalyticsInsights,
  computeDashboardKpis,
  filterNotes,
  validateUploadMetadata,
} from './analytics';
import { SEED_BOOKMARKS, SEED_NOTES, SEED_REPORTS } from '../data/seedData';

test('filterNotes narrows by course, semester, unit, and search query', () => {
  const filtered = filterNotes(SEED_NOTES, {
    search: 'deadlock',
    course: 'B.Tech Computer Engineering',
    semester: '5',
    subject: 'All',
    unit: '3',
    status: 'All',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'note_os_u3_deadlocks');
});

test('computeDashboardKpis counts approved notes, bookmarks, pending, and active subjects', () => {
  const kpis = computeDashboardKpis(
    SEED_NOTES,
    SEED_BOOKMARKS,
    SEED_REPORTS,
    'student_ananya_2026'
  );
  assert.equal(kpis.approvedNotes, 8);
  assert.equal(kpis.pendingReview, 3);
  assert.equal(kpis.myBookmarks, 3);
  assert.equal(kpis.openReports, 2);
  assert.equal(kpis.activeSemesters, 8);
  assert.ok(kpis.activeSubjects >= 10);
});

test('buildSemesterActivitySeries produces 8 semester buckets summing to total notes', () => {
  const series = buildSemesterActivitySeries(SEED_NOTES);
  assert.equal(series.length, 8);
  const sum = series.reduce((acc, item) => acc + item.total, 0);
  assert.equal(sum, SEED_NOTES.length);
});

test('buildStatusDistribution partitions notes across Approved, Pending, and Flagged', () => {
  const dist = buildStatusDistribution(SEED_NOTES, SEED_REPORTS);
  assert.equal(dist.length, 3);
  const total = dist.reduce((acc, item) => acc + item.value, 0);
  assert.equal(total, SEED_NOTES.length);
  const flagged = dist.find((d) => d.name === 'Flagged');
  assert.equal(flagged?.value, 3); // 1 rejected + 2 open-reported approved notes
});

test('validateUploadMetadata rejects short title or out-of-range semester/unit', () => {
  assert.ok(
    validateUploadMetadata({
      title: 'Hi',
      course: 'B.Tech Computer Engineering',
      subject: 'Operating Systems',
      semester: 5,
      unit: 3,
    })
  );
  assert.ok(
    validateUploadMetadata({
      title: 'Valid Lecture Notes',
      course: 'B.Tech Computer Engineering',
      subject: 'Operating Systems',
      semester: 9,
      unit: 3,
    })
  );
  assert.equal(
    validateUploadMetadata({
      title: 'Valid Lecture Notes',
      course: 'B.Tech Computer Engineering',
      subject: 'Operating Systems',
      semester: 5,
      unit: 3,
    }),
    null
  );
});

test('computeAnalyticsInsights identifies peak semester and status percentages', () => {
  const series = buildSemesterActivitySeries(SEED_NOTES);
  const dist = buildStatusDistribution(SEED_NOTES, SEED_REPORTS);
  const insights = computeAnalyticsInsights(series, dist);
  assert.equal(insights.peakSemesterCount, 2);
  assert.equal(insights.statusShares.Approved, 50);
  assert.equal(insights.statusShares.Pending, 25);
  assert.equal(insights.statusShares.Flagged, 25);
});
