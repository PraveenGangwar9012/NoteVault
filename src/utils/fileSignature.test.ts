import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SECURITY_REJECTION_MESSAGE,
  validateFileSignature,
} from './fileSignature';

function asciiBytes(str: string): Uint8Array {
  return new Uint8Array(Array.from(str).map((ch) => ch.charCodeAt(0)));
}

test('accepts genuine PDF with %PDF- magic bytes', () => {
  const bytes = asciiBytes('%PDF-1.7\n1 0 obj\n<<>>\nendobj');
  const res = validateFileSignature('os_unit3_notes.pdf', bytes);
  assert.equal(res.valid, true);
  assert.equal(res.detectedType, 'pdf');
  assert.equal(res.signatureHex.startsWith('25 50 44 46 2D'), true);
});

test('rejects Windows MZ executable disguised as .pdf', () => {
  const exeBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00]);
  const res = validateFileSignature('exam_answers.pdf', exeBytes);
  assert.equal(res.valid, false);
  assert.equal(res.error, SECURITY_REJECTION_MESSAGE);
  assert.match(res.detail ?? '', /MZ executable/i);
});

test('rejects Linux ELF binary disguised as .docx', () => {
  const elfBytes = new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01, 0x00, 0x00, 0x00]);
  const res = validateFileSignature('lecture_summary.docx', elfBytes);
  assert.equal(res.valid, false);
  assert.equal(res.error, SECURITY_REJECTION_MESSAGE);
});

test('accepts genuine DOCX OpenXML archive', () => {
  const prefix = [0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00];
  const marker = Array.from(asciiBytes('word/document.xml [Content_Types].xml'));
  const res = validateFileSignature('dbms_normalization.docx', new Uint8Array([...prefix, ...marker]));
  assert.equal(res.valid, true);
  assert.equal(res.detectedType, 'docx');
});

test('accepts genuine PPTX OpenXML archive', () => {
  const prefix = [0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00];
  const marker = Array.from(asciiBytes('ppt/slides/slide1.xml [Content_Types].xml'));
  const res = validateFileSignature('cn_tcp_slides.pptx', new Uint8Array([...prefix, ...marker]));
  assert.equal(res.valid, true);
  assert.equal(res.detectedType, 'pptx');
});

test('rejects plain text file renamed to .pdf', () => {
  const fakePdf = asciiBytes('This is just plain text pretending to be a PDF');
  const res = validateFileSignature('fake.pdf', fakePdf);
  assert.equal(res.valid, false);
  assert.equal(res.error, SECURITY_REJECTION_MESSAGE);
});

test('rejects unsupported file extension like .exe or .sh', () => {
  const res = validateFileSignature('installer.exe', new Uint8Array([0x4d, 0x5a, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]));
  assert.equal(res.valid, false);
  assert.match(res.error ?? '', /Unsupported file format/i);
});
