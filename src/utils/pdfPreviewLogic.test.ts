import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInlinePreviewUrl,
  canPreviewAsPdf,
  clampPage,
  clampZoom,
  nextRotation,
} from './pdfPreviewLogic';

test('canPreviewAsPdf allows native PDF notes and seeded PDF exports, rejects uploaded docx/pptx', () => {
  assert.deepEqual(
    canPreviewAsPdf({
      file_type: 'pdf',
      storage_path: '/api/files/nv_12345_abcd.pdf',
    }),
    { supported: true, mode: 'pdf' }
  );

  assert.deepEqual(
    canPreviewAsPdf({
      file_type: 'pptx',
      storage_path: '/api/files/seed_cn_unit4_tcp.pptx',
    }),
    { supported: true, mode: 'seeded-pdf-export' }
  );

  const uploadedDocx = canPreviewAsPdf({
    file_type: 'docx',
    storage_path: '/api/files/nv_99999_efgh.docx',
  });
  assert.equal(uploadedDocx.supported, false);
  assert.equal(uploadedDocx.mode, 'unsupported');
  assert.ok(uploadedDocx.reason?.includes('DOCX'));
});

test('buildInlinePreviewUrl appends inline=1 for valid repository paths and blocks traversal/external URLs', () => {
  assert.equal(
    buildInlinePreviewUrl('/api/files/seed_os_unit3_sync.pdf'),
    '/api/files/seed_os_unit3_sync.pdf?inline=1'
  );
  assert.equal(
    buildInlinePreviewUrl('/api/files/nv_123_abc.pdf?foo=bar'),
    '/api/files/nv_123_abc.pdf?inline=1'
  );
  assert.equal(buildInlinePreviewUrl('https://evil.example/doc.pdf'), null);
  assert.equal(buildInlinePreviewUrl('/api/files/../../etc/passwd'), null);
  assert.equal(buildInlinePreviewUrl('javascript:alert(1)'), null);
});

test('clampZoom, clampPage, and nextRotation enforce safe viewer bounds', () => {
  assert.equal(clampZoom(0.1), 0.5);
  assert.equal(clampZoom(1.25), 1.25);
  assert.equal(clampZoom(5.0), 2.5);
  assert.equal(clampZoom(Number.NaN), 1);

  assert.equal(clampPage(0, 5), 1);
  assert.equal(clampPage(3, 5), 3);
  assert.equal(clampPage(12, 5), 5);

  assert.equal(nextRotation(0), 90);
  assert.equal(nextRotation(90), 180);
  assert.equal(nextRotation(270), 0);
});
