import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { NoteRecord } from '../types/notes';
import {
  buildInlinePreviewUrl,
  canPreviewAsPdf,
  clampPage,
  clampZoom,
  MAX_PDF_ZOOM,
  MIN_PDF_ZOOM,
  nextRotation,
  PDF_ZOOM_STEP,
} from '../utils/pdfPreviewLogic';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfPreviewModalProps {
  open: boolean;
  note: NoteRecord;
  onClose: () => void;
  onDownload: (note: NoteRecord) => void;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  open,
  note,
  onClose,
  onDownload,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [loadingDoc, setLoadingDoc] = useState(false);
  const [renderingPage, setRenderingPage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);

  const capability = canPreviewAsPdf(note);
  const inlineUrl = buildInlinePreviewUrl(note.storage_path);

  // Reset viewer state when modal opens or note changes
  useEffect(() => {
    if (!open) return;
    setCurrentPage(1);
    setZoom(1);
    setRotation(0);
    setError(null);
    setNumPages(0);
  }, [open, note.id]);

  // Keyboard shortcuts: Escape to close, Left/Right for page nav, +/- for zoom
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (numPages > 1) {
          e.preventDefault();
          setCurrentPage((p) => clampPage(p + 1, numPages));
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (numPages > 1) {
          e.preventDefault();
          setCurrentPage((p) => clampPage(p - 1, numPages));
        }
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => clampZoom(z + PDF_ZOOM_STEP));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => clampZoom(z - PDF_ZOOM_STEP));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, numPages, onClose]);

  // Load PDF binary via fetch + PDF.js
  useEffect(() => {
    if (!open) return;
    if (!capability.supported || !inlineUrl) {
      setError(
        capability.reason ??
          'In-browser PDF preview is unavailable for this file format.'
      );
      setLoadingDoc(false);
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();

    const loadPdf = async () => {
      setLoadingDoc(true);
      setError(null);
      try {
        const res = await fetch(inlineUrl, { signal: abortController.signal });
        if (!res.ok) {
          throw new Error(`Unable to load PDF preview (HTTP ${res.status}).`);
        }
        const buffer = await res.arrayBuffer();
        if (cancelled) return;

        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        loadingTaskRef.current = loadingTask;
        const doc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setCurrentPage(1);
      } catch (err) {
        if (cancelled || abortController.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Could not render this PDF document in the browser.';
        setError(message);
      } finally {
        if (!cancelled) {
          setLoadingDoc(false);
        }
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      abortController.abort();
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore cancellation race
        }
        renderTaskRef.current = null;
      }
      pdfDocRef.current = null;
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy();
        loadingTaskRef.current = null;
      }
    };
  }, [open, inlineUrl, capability.supported, capability.reason, reloadNonce]);

  // Render active page onto <canvas>
  const renderActivePage = useCallback(async () => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!open || !doc || !canvas || numPages < 1) return;

    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {
        // ignore cancel race
      }
      renderTaskRef.current = null;
    }

    setRenderingPage(true);
    try {
      const safePageNum = clampPage(currentPage, numPages);
      const page = await doc.getPage(safePageNum);
      const viewport = page.getViewport({ scale: zoom * 1.25, rotation });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      const renderTask = page.render({
        canvasContext: ctx,
        canvas,
        viewport,
      });
      renderTaskRef.current = renderTask;
      await renderTask.promise;
    } catch (err) {
      if (err instanceof Error && err.name === 'RenderingCancelledException') {
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to render PDF page.');
    } finally {
      setRenderingPage(false);
    }
  }, [open, currentPage, numPages, zoom, rotation]);

  useEffect(() => {
    void renderActivePage();
  }, [renderActivePage]);

  if (!open) return null;

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-modal-title"
      data-testid="pdf-preview-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl h-[90vh] flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#111625] border border-slate-200 dark:border-indigo-500/30 shadow-2xl">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/90 dark:bg-[#0D121F] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="pdf-preview-modal-title"
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate"
              >
                {note.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {note.subject} · Semester {note.semester} · Unit {note.unit}
                {capability.mode === 'seeded-pdf-export' ? ' · PDF Export Preview' : ' · PDF Preview'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDownload(note)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF preview"
              data-testid="pdf-preview-close-btn"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Controls Toolbar */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200/90 dark:border-slate-800/90 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#131826] shrink-0">
          {/* Page Navigation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => clampPage(p - 1, numPages))}
              disabled={loadingDoc || currentPage <= 1}
              aria-label="Previous page"
              data-testid="pdf-prev-page-btn"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span
              data-testid="pdf-page-indicator"
              className="px-2.5 text-xs font-semibold nv-tabular text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              {numPages > 0 ? `Page ${currentPage} of ${numPages}` : 'Loading pages...'}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => clampPage(p + 1, numPages))}
              disabled={loadingDoc || numPages === 0 || currentPage >= numPages}
              aria-label="Next page"
              data-testid="pdf-next-page-btn"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Zoom & Rotate Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z - PDF_ZOOM_STEP))}
              disabled={loadingDoc || zoom <= MIN_PDF_ZOOM}
              aria-label="Zoom out"
              data-testid="pdf-zoom-out-btn"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset zoom to 100 percent"
              data-testid="pdf-zoom-level"
              className="min-w-[56px] px-2 py-1 rounded-lg text-xs font-semibold nv-tabular text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z + PDF_ZOOM_STEP))}
              disabled={loadingDoc || zoom >= MAX_PDF_ZOOM}
              aria-label="Zoom in"
              data-testid="pdf-zoom-in-btn"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setRotation((r) => nextRotation(r))}
              disabled={loadingDoc || numPages === 0}
              aria-label="Rotate page clockwise"
              data-testid="pdf-rotate-btn"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Rotate</span>
            </button>
          </div>
        </div>

        {/* Scrollable PDF Canvas Viewport */}
        <div className="flex-1 overflow-auto bg-slate-100/90 dark:bg-[#0B0F1A] p-4 sm:p-6 flex flex-col items-center">
          {loadingDoc ? (
            <div className="my-auto flex flex-col items-center gap-3 text-slate-600 dark:text-slate-300">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-600 dark:text-cyan-400" />
              <p className="text-sm font-medium">Loading PDF document...</p>
            </div>
          ) : error ? (
            <div className="my-auto max-w-md w-full p-6 rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-slate-800 text-center space-y-4">
              <div className="w-11 h-11 mx-auto rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Preview Unavailable
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {error}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5">
                {capability.supported && (
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Retry Preview
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDownload(note)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Note
                </button>
              </div>
            </div>
          ) : (
            <div className="relative my-auto">
              <canvas
                ref={canvasRef}
                data-testid="pdf-preview-canvas"
                data-page={currentPage}
                data-rotation={rotation}
                className="block rounded-lg shadow-lg border border-slate-200/90 dark:border-slate-700/80 bg-white"
              />
              {renderingPage && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-slate-900/50 rounded-lg">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600 dark:text-cyan-400" />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
