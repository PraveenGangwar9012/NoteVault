import type { AllowedFileType } from '../types/notes';

export const SECURITY_REJECTION_MESSAGE =
  'Invalid file signature detected: executable or corrupted file rejected';

export interface FileSignatureValidationResult {
  valid: boolean;
  detectedType?: AllowedFileType;
  extension?: string;
  signatureHex: string;
  error?: string;
  detail?: string;
}

const ALLOWED_EXTENSIONS = new Set<AllowedFileType>(['pdf', 'docx', 'pptx']);

function bytesToHex(bytes: Uint8Array, count = 8): string {
  const slice = bytes.subarray(0, Math.min(count, bytes.length));
  return Array.from(slice)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

function startsWithBytes(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i += 1) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

function containsAsciiSequence(bytes: Uint8Array, needle: string): boolean {
  const len = needle.length;
  if (bytes.length < len) return false;
  const maxScan = Math.min(bytes.length, 256 * 1024);
  for (let i = 0; i <= maxScan - len; i += 1) {
    let match = true;
    for (let j = 0; j < len; j += 1) {
      if (bytes[i + j] !== needle.charCodeAt(j)) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

export function isExecutableSignature(bytes: Uint8Array): string | null {
  // Windows PE / DOS MZ executable (.exe, .dll, .scr, .com)
  if (startsWithBytes(bytes, [0x4d, 0x5a])) {
    return 'Windows PE/MZ executable header (4D 5A)';
  }
  // Linux/Unix ELF binary
  if (startsWithBytes(bytes, [0x7f, 0x45, 0x4c, 0x46])) {
    return 'ELF binary executable header (7F 45 4C 46)';
  }
  // macOS Mach-O binaries (32/64-bit & universal fat)
  if (
    startsWithBytes(bytes, [0xfe, 0xed, 0xfa, 0xce]) ||
    startsWithBytes(bytes, [0xfe, 0xed, 0xfa, 0xcf]) ||
    startsWithBytes(bytes, [0xce, 0xfa, 0xed, 0xfe]) ||
    startsWithBytes(bytes, [0xcf, 0xfa, 0xed, 0xfe]) ||
    startsWithBytes(bytes, [0xca, 0xfe, 0xba, 0xbe])
  ) {
    return 'Mach-O executable header';
  }
  // Unix shebang script (#!)
  if (startsWithBytes(bytes, [0x23, 0x21])) {
    return 'Executable shell script shebang (#!)';
  }
  return null;
}

export function extractExtension(filename: string): string {
  const trimmed = filename.trim();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === trimmed.length - 1) return '';
  return trimmed.slice(lastDot + 1).toLowerCase();
}

/**
 * Validates both filename extension and raw binary magic bytes / OOXML structure.
 * Rejects spoofed executables (e.g., malware.exe renamed to notes.pdf) and corrupted files.
 */
export function validateFileSignature(
  filename: string,
  bytes: Uint8Array
): FileSignatureValidationResult {
  const ext = extractExtension(filename);
  const signatureHex = bytesToHex(bytes, 8);

  if (!ext || !ALLOWED_EXTENSIONS.has(ext as AllowedFileType)) {
    return {
      valid: false,
      extension: ext || 'unknown',
      signatureHex,
      error: `Unsupported file format ".${ext || 'none'}". Only genuine .pdf, .docx, and .pptx documents are permitted.`,
    };
  }

  if (bytes.length < 8) {
    return {
      valid: false,
      extension: ext,
      signatureHex,
      error: SECURITY_REJECTION_MESSAGE,
      detail: 'File is empty or truncated below minimum header size.',
    };
  }

  const execReason = isExecutableSignature(bytes);
  if (execReason) {
    return {
      valid: false,
      extension: ext,
      signatureHex,
      error: SECURITY_REJECTION_MESSAGE,
      detail: `Blocked ${execReason} disguised as .${ext}.`,
    };
  }

  if (ext === 'pdf') {
    // Genuine PDF files begin with "%PDF-" (25 50 44 46 2D)
    const isPdfHeader = startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
    if (!isPdfHeader) {
      return {
        valid: false,
        extension: ext,
        signatureHex,
        error: SECURITY_REJECTION_MESSAGE,
        detail: `Expected %PDF- header (25 50 44 46 2D), found ${signatureHex}.`,
      };
    }
    return {
      valid: true,
      detectedType: 'pdf',
      extension: ext,
      signatureHex,
      detail: 'Verified PDF document header (%PDF-).',
    };
  }

  // .docx and .pptx are OpenXML ZIP archives starting with PK\x03\x04
  const isZipHeader =
    startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWithBytes(bytes, [0x50, 0x4b, 0x05, 0x06]) ||
    startsWithBytes(bytes, [0x50, 0x4b, 0x07, 0x08]);

  if (!isZipHeader) {
    return {
      valid: false,
      extension: ext,
      signatureHex,
      error: SECURITY_REJECTION_MESSAGE,
      detail: `Expected OpenXML ZIP header (50 4B 03 04), found ${signatureHex}.`,
    };
  }

  const hasContentTypes = containsAsciiSequence(bytes, '[Content_Types].xml');

  if (ext === 'docx') {
    const hasWordMarker = containsAsciiSequence(bytes, 'word/');
    if (!hasWordMarker && !hasContentTypes) {
      return {
        valid: false,
        extension: ext,
        signatureHex,
        error: SECURITY_REJECTION_MESSAGE,
        detail: 'Archive lacks WordprocessingML (word/) structure.',
      };
    }
    return {
      valid: true,
      detectedType: 'docx',
      extension: ext,
      signatureHex,
      detail: 'Verified OOXML Word (.docx) container signature.',
    };
  }

  // ext === 'pptx'
  const hasPptMarker = containsAsciiSequence(bytes, 'ppt/');
  if (!hasPptMarker && !hasContentTypes) {
    return {
      valid: false,
      extension: ext,
      signatureHex,
      error: SECURITY_REJECTION_MESSAGE,
      detail: 'Archive lacks PresentationML (ppt/) structure.',
    };
  }
  return {
    valid: true,
    detectedType: 'pptx',
    extension: ext,
    signatureHex,
    detail: 'Verified OOXML PowerPoint (.pptx) container signature.',
  };
}
