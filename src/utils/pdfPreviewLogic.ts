import type { NoteRecord } from '../types/notes';

export const MIN_PDF_ZOOM = 0.5;
export const MAX_PDF_ZOOM = 2.5;
export const PDF_ZOOM_STEP = 0.25;

export interface PdfPreviewCapability {
  supported: boolean;
  mode: 'pdf' | 'seeded-pdf-export' | 'unsupported';
  reason?: string;
}

/**
 * Determines whether a note can be rendered inline in the in-browser PDF previewer.
 * Native PDFs and seeded academic packets (which have a server-side PDF export) are supported.
 */
export function canPreviewAsPdf(
  note: Pick<NoteRecord, 'file_type' | 'storage_path'>
): PdfPreviewCapability {
  const path = String(note.storage_path ?? '').trim();
  if (!path.startsWith('/api/files/')) {
    return {
      supported: false,
      mode: 'unsupported',
      reason: 'Preview is only available for verified repository files.',
    };
  }

  if (note.file_type === 'pdf') {
    return { supported: true, mode: 'pdf' };
  }

  if (path.startsWith('/api/files/seed_')) {
    return { supported: true, mode: 'seeded-pdf-export' };
  }

  return {
    supported: false,
    mode: 'unsupported',
    reason: `Direct in-browser PDF preview supports PDF files. Use Download Note to open this ${note.file_type.toUpperCase()} document.`,
  };
}

/**
 * Builds a safe same-origin inline streaming URL for the PDF previewer modal.
 * Rejects non-local or malformed storage paths.
 */
export function buildInlinePreviewUrl(storagePath: string): string | null {
  const clean = String(storagePath ?? '').trim();
  if (!clean.startsWith('/api/files/')) {
    return null;
  }
  const filenamePart = clean.slice('/api/files/'.length).split('?')[0];
  if (!/^[a-zA-Z0-9._-]+$/.test(filenamePart)) {
    return null;
  }
  return `/api/files/${filenamePart}?inline=1`;
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  const clamped = Math.min(MAX_PDF_ZOOM, Math.max(MIN_PDF_ZOOM, zoom));
  return Math.round(clamped * 100) / 100;
}

export function clampPage(page: number, totalPages: number): number {
  const safeTotal = Math.max(1, Math.floor(totalPages || 1));
  const safePage = Math.floor(page || 1);
  return Math.min(safeTotal, Math.max(1, safePage));
}

export function nextRotation(currentDegrees: number): number {
  const normalized = ((Math.floor(currentDegrees / 90) * 90) % 360 + 360) % 360;
  return (normalized + 90) % 360;
}
