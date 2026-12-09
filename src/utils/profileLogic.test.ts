import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDobDisplay,
  getInitials,
  IMAGE_SECURITY_REJECTION_MESSAGE,
  validateImageSignature,
  validateProfileDetails,
} from './profileLogic';

test('validateImageSignature accepts genuine PNG, JPEG, and WebP buffers', () => {
  const pngBytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const pngRes = validateImageSignature('avatar.png', pngBytes);
  assert.equal(pngRes.valid, true);
  assert.equal(pngRes.detectedType, 'png');
  assert.equal(pngRes.mimeType, 'image/png');

  const jpgBytes = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);
  const jpgRes = validateImageSignature('photo.jpeg', jpgBytes);
  assert.equal(jpgRes.valid, true);
  assert.equal(jpgRes.detectedType, 'jpg');

  const webpBytes = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  const webpRes = validateImageSignature('portrait.webp', webpBytes);
  assert.equal(webpRes.valid, true);
  assert.equal(webpRes.detectedType, 'webp');
});

test('validateImageSignature rejects spoofed executable renamed to .png', () => {
  const exeBytes = new Uint8Array([
    0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00,
  ]);
  const res = validateImageSignature('malicious.png', exeBytes);
  assert.equal(res.valid, false);
  assert.equal(res.error, IMAGE_SECURITY_REJECTION_MESSAGE);
});

test('validateImageSignature rejects unsupported extensions like .svg', () => {
  const svgBytes = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  const res = validateImageSignature('icon.svg', svgBytes);
  assert.equal(res.valid, false);
});

test('validateProfileDetails validates DOB, semester, and field bounds', () => {
  const ref = new Date(2026, 4, 15); // May 15, 2026

  assert.equal(
    validateProfileDetails(
      {
        display_name: 'Praveen Gangwar',
        department: 'B.Tech Computer Engineering',
        semester: 6,
        dob: '2003-08-19',
        roll_number: 'CS2026-042',
        phone: '+91 98765 43210',
        bio: 'Semester 6 CSE coordinator.',
        avatar: '/api/avatars/avatar_123.png',
      },
      ref
    ),
    null
  );

  // Future DOB rejected
  assert.ok(
    validateProfileDetails(
      {
        display_name: 'Praveen Gangwar',
        department: 'B.Tech Computer Engineering',
        semester: 6,
        dob: '2028-01-10',
      },
      ref
    )
  );

  // Impossible calendar date (Feb 30) rejected
  assert.ok(
    validateProfileDetails(
      {
        display_name: 'Praveen Gangwar',
        department: 'B.Tech Computer Engineering',
        semester: 6,
        dob: '2004-02-30',
      },
      ref
    )
  );

  // Bio exceeding 240 chars rejected
  assert.ok(
    validateProfileDetails(
      {
        display_name: 'Praveen Gangwar',
        department: 'B.Tech Computer Engineering',
        semester: 6,
        bio: 'a'.repeat(241),
      },
      ref
    )
  );
});

test('formatDobDisplay formats cleanly without timezone drift and calculates age accurately', () => {
  const ref = new Date(2026, 4, 15); // May 15, 2026
  const resBeforeBday = formatDobDisplay('2003-08-19', ref);
  assert.deepEqual(resBeforeBday, { formatted: 'Aug 19, 2003', age: 22 });

  const resAfterBday = formatDobDisplay('2003-02-10', ref);
  assert.deepEqual(resAfterBday, { formatted: 'Feb 10, 2003', age: 23 });

  assert.equal(formatDobDisplay('', ref), null);
});

test('getInitials extracts 1-2 uppercase initials safely', () => {
  assert.equal(getInitials('Praveen Gangwar'), 'PG');
  assert.equal(getInitials('Ananya'), 'A');
  assert.equal(getInitials('   '), 'NV');
});
