import test from 'node:test';
import assert from 'node:assert/strict';
import { isSectionReached, resolveSubjectVisual } from './sectionThemes';
import { ALL_MAIN_SUBJECTS, COURSES, SUBJECT_CATALOG_GROUPS } from '../data/seedData';

test('resolveSubjectVisual maps core engineering, school, and college subjects accurately', () => {
  assert.equal(resolveSubjectVisual('Data Structures & Algorithms').kind, 'algorithms');
  assert.equal(resolveSubjectVisual('Operating Systems').kind, 'os');
  assert.equal(resolveSubjectVisual('Computer Networks').kind, 'networks');
  assert.equal(resolveSubjectVisual('Database Management Systems').kind, 'database');
  assert.equal(resolveSubjectVisual('Artificial Intelligence').kind, 'ai');
  assert.equal(resolveSubjectVisual('Software Engineering').kind, 'systems');
  assert.equal(resolveSubjectVisual('Engineering Mathematics').kind, 'math');
  assert.equal(resolveSubjectVisual('Digital Electronics').kind, 'electronics');
  assert.equal(resolveSubjectVisual('Java Programming').kind, 'programming');
  assert.equal(resolveSubjectVisual('Design Thinking').kind, 'design');
  assert.equal(resolveSubjectVisual('Physics').kind, 'science');
  assert.equal(resolveSubjectVisual('Economics (Micro & Macro)').kind, 'commerce');
  assert.equal(resolveSubjectVisual('History').kind, 'humanities');
  assert.equal(resolveSubjectVisual('General Studies Workshop').kind, 'general');
});

test('subject catalog includes requested college and school main subjects', () => {
  assert.ok(COURSES.length >= 8);
  assert.ok(SUBJECT_CATALOG_GROUPS.length >= 5);
  for (const requiredSubject of [
    'Engineering Mathematics',
    'Digital Electronics',
    'Java Programming',
    'Design Thinking',
    'Physics',
    'Chemistry',
    'Biology',
    'Accountancy',
    'Economics (Micro & Macro)',
    'History',
    'English Literature & Communication',
  ]) {
    assert.ok(
      ALL_MAIN_SUBJECTS.includes(requiredSubject),
      `Expected catalog to include ${requiredSubject}`
    );
  }
});

test('isSectionReached activates when section covers center viewport band or exceeds ratio', () => {
  assert.equal(isSectionReached(0.45, 100, 600, 900), true);
  assert.equal(isSectionReached(0.15, 220, 1200, 900), true);
  assert.equal(isSectionReached(0.02, 860, 1400, 900), false);
  assert.equal(isSectionReached(0, -500, -100, 900), false);
});
