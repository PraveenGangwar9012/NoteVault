import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReturningUserSummary,
  isOwnerSession,
  makeStableUidFromEmail,
  mergeUniqueById,
  resolveEffectiveRole,
  validateClassRepAppealInput,
  validateNewCustomSubject,
} from './workspaceLogic.ts';
import type {
  AssignedClassRepRecord,
  BookmarkRecord,
  CustomSubjectRecord,
  NoteRecord,
  ReportRecord,
} from '../types/notes.ts';

test('makeStableUidFromEmail produces deterministic ID-safe UID across sessions', () => {
  const uid1 = makeStableUidFromEmail('  Rohan.Sharma@University.EDU ');
  const uid2 = makeStableUidFromEmail('rohan.sharma@university.edu');
  assert.equal(uid1, uid2);
  assert.match(uid1, /^[a-zA-Z0-9_-]+$/);
});

test('validateNewCustomSubject trims, accepts new subject, and rejects built-in or custom duplicates', () => {
  const builtIn = ['Engineering Mathematics', 'Java Programming', 'Digital Electronics'];
  const existingCustom: CustomSubjectRecord[] = [
    {
      id: 'sub_1',
      name: 'Quantum Computing',
      category: 'Core Engineering & Computing',
      course: 'B.Tech Computer Engineering',
      created_by_uid: 'u1',
      created_by_name: 'Ananya',
      created_at: '2026-01-01T00:00:00Z',
    },
  ];

  const ok = validateNewCustomSubject('  Embedded   Linux  ', builtIn, existingCustom);
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedName, 'Embedded Linux');

  const dupBuiltIn = validateNewCustomSubject('java programming', builtIn, existingCustom);
  assert.equal(dupBuiltIn.valid, false);
  assert.match(dupBuiltIn.error ?? '', /already in the subject catalog/i);

  const dupCustom = validateNewCustomSubject('quantum computing', builtIn, existingCustom);
  assert.equal(dupCustom.valid, false);
  assert.match(dupCustom.error ?? '', /already added/i);

  const tooShort = validateNewCustomSubject('A', builtIn, existingCustom);
  assert.equal(tooShort.valid, false);
});

test('validateClassRepAppealInput checks required fields and minimum reason length', () => {
  const valid = validateClassRepAppealInput({
    applicantName: 'Rohan Kulkarni',
    applicantEmail: 'rohan@university.edu',
    course: 'B.Tech Computer Engineering',
    semester: 5,
    reason: 'Elected section coordinator for Semester 5 CSE batch and maintaining weekly syllabus notes.',
  });
  assert.equal(valid, null);

  const shortReason = validateClassRepAppealInput({
    applicantName: 'Rohan Kulkarni',
    applicantEmail: 'rohan@university.edu',
    course: 'B.Tech Computer Engineering',
    semester: 5,
    reason: 'Please',
  });
  assert.match(shortReason ?? '', /at least 10 characters/i);
});

test('resolveEffectiveRole grants Class Representative to owner and assigned reps only', () => {
  const owner = 'praveengangwar9012@gmail.com';
  const assigned: AssignedClassRepRecord[] = [
    {
      id: 'rep_1',
      email: 'meera.kulkarni@university.edu',
      display_name: 'Meera Kulkarni',
      course: 'B.Tech Computer Engineering',
      assigned_by: owner,
      kind: 'invite',
      created_at: '2026-01-01T00:00:00Z',
    },
  ];

  assert.equal(resolveEffectiveRole(owner, 'uid_owner', assigned, owner), 'Class Representative');
  assert.equal(
    resolveEffectiveRole('MEERA.KULKARNI@university.edu', 'uid_meera', assigned, owner),
    'Class Representative'
  );
  assert.equal(
    resolveEffectiveRole('student@university.edu', 'uid_student', assigned, owner),
    'Student Contributor'
  );
});

test('isOwnerSession returns true strictly for authenticated platform owner email', () => {
  const owner = 'praveengangwar9012@gmail.com';
  assert.equal(isOwnerSession(owner, owner), true);
  assert.equal(isOwnerSession('  PraveenGangwar9012@Gmail.COM ', owner), true);
  assert.equal(isOwnerSession(null, owner), false);
  assert.equal(isOwnerSession(undefined, owner), false);
  assert.equal(isOwnerSession('', owner), false);
  assert.equal(isOwnerSession('meera.kulkarni@university.edu', owner), false);
  assert.equal(isOwnerSession('ananya.deshmukh@university.edu', owner), false);
});

test('buildReturningUserSummary accurately counts restored previous notes, bookmarks, reports, and subjects', () => {
  const uid = 'campus_riya_university_edu';
  const notes: NoteRecord[] = [
    {
      id: 'n1',
      uploader_id: uid,
      uploader_name: 'Riya',
      course: 'B.Tech Computer Engineering',
      subject: 'Java Programming',
      semester: 4,
      unit: 2,
      title: 'JVM Internals',
      storage_path: '/api/sample-note/n1',
      file_type: 'pdf',
      file_size_kb: 200,
      status: 'Pending',
      summary_preview: 'JVM',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
  ];
  const bookmarks: BookmarkRecord[] = [
    { id: 'b1', user_id: uid, note_id: 'n1', created_at: '2026-01-01T00:00:00Z' },
    { id: 'b2', user_id: 'other', note_id: 'n1', created_at: '2026-01-01T00:00:00Z' },
  ];
  const reports: ReportRecord[] = [];
  const customSubjects: CustomSubjectRecord[] = [
    {
      id: 's1',
      name: 'Robotics Lab',
      category: 'Core Engineering & Computing',
      course: 'B.Tech Computer Engineering',
      created_by_uid: uid,
      created_by_name: 'Riya',
      created_at: '2026-01-01T00:00:00Z',
    },
  ];

  const summary = buildReturningUserSummary(uid, notes, bookmarks, reports, customSubjects);
  assert.equal(summary.uploadedNotesCount, 1);
  assert.equal(summary.bookmarksCount, 1);
  assert.equal(summary.customSubjectsCount, 1);
  assert.equal(summary.hasAnyPreviousData, true);
});

test('mergeUniqueById updates matching records without duplicating', () => {
  const merged = mergeUniqueById(
    [{ id: 'a', v: 1 }, { id: 'b', v: 2 }],
    [{ id: 'b', v: 20 }, { id: 'c', v: 3 }]
  );
  assert.equal(merged.length, 3);
  assert.equal(merged.find((x) => x.id === 'b')?.v, 20);
});
