import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateProjectReportBuffer } from './projectReportDocx';
import { validateFileSignature } from './fileSignature';

describe('projectReportDocx', () => {
  it('generates a valid OOXML .docx archive sized cleanly for a 1-2 page report', async () => {
    const buffer = await generateProjectReportBuffer();
    assert.ok(buffer.byteLength > 4000, 'DOCX buffer should be non-trivial');

    const sig = validateFileSignature('NoteVault_Project_Report.docx', new Uint8Array(buffer));
    assert.equal(sig.valid, true, 'Generated DOCX must pass strict OOXML magic-byte validation');
    assert.equal(sig.detectedType, 'docx');

    // Unpack word/document.xml using unzip -p and verify XML contents & word count
    const tmpFile = path.join(os.tmpdir(), `nv-report-${Date.now()}.docx`);
    fs.writeFileSync(tmpFile, buffer);
    try {
      const xml = execFileSync('unzip', ['-p', tmpFile, 'word/document.xml'], {
        encoding: 'utf8',
      });
      assert.ok(xml.includes('NoteVault'), 'Report must mention NoteVault');
      assert.ok(xml.includes('Executive Summary'), 'Report must include Executive Summary');
      assert.ok(xml.includes('System Architecture'), 'Report must include System Architecture');
      assert.ok(xml.includes('Role-Based Access Control'), 'Report must include RBAC section');
      assert.ok(xml.includes('Conclusion'), 'Report must include Conclusion');

      // Ensure explicit page break count is exactly 1 (2-page document)
      const pageBreaks = (xml.match(/<w:pageBreakBefore\/>/g) ?? []).length;
      assert.equal(pageBreaks, 1, 'Expected exactly 1 section page break for clean 2-page layout');

      // Strip tags and verify word count stays comfortably within 1-2 pages
      const plainText = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const wordCount = plainText.split(' ').length;
      assert.ok(
        wordCount >= 450 && wordCount <= 800,
        `Expected 450-800 words for a crisp 2-page report, got ${wordCount}`
      );
    } finally {
      fs.rmSync(tmpFile, { force: true });
    }
  });
});
