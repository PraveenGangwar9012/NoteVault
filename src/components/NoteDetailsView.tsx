import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Calendar,
  Download,
  Eye,
  FileText,
  Flag,
  GraduationCap,
  Layers,
  Loader2,
  User,
  X,
} from 'lucide-react';
import type { NoteRecord, StudyHelperResult } from '../types/notes';
import { StatusIndicator } from './BrowseNotesView';
import { InteractiveHeading, SectionFrame } from './SectionFrame';
import { AiStudyVisual, SubjectVisualIllustration } from './SectionVisuals';
import { resolveSubjectVisual } from '../utils/sectionThemes';
import { PdfPreviewModal } from './PdfPreviewModal';
import { canPreviewAsPdf } from '../utils/pdfPreviewLogic';

interface NoteDetailsViewProps {
  note: NoteRecord;
  isBookmarked: boolean;
  onBack: () => void;
  onToggleBookmark: (noteId: string) => void;
  onDownload: (note: NoteRecord) => void;
  onSubmitReport: (noteId: string, reason: string) => Promise<void> | void;
}

export const NoteDetailsView: React.FC<NoteDetailsViewProps> = ({
  note,
  isBookmarked,
  onBack,
  onToggleBookmark,
  onDownload,
  onSubmitReport,
}) => {
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const [studyLoading, setStudyLoading] = useState(false);
  const [studyError, setStudyError] = useState<string | null>(null);
  const [studyGuide, setStudyGuide] = useState<StudyHelperResult | null>(null);

  const pdfCapability = canPreviewAsPdf(note);

  const uploadDateLabel = new Date(note.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reportReason.trim();
    if (trimmed.length < 5) {
      setReportError('Please enter at least 5 characters explaining the issue.');
      return;
    }
    setReportError(null);
    await onSubmitReport(note.id, trimmed);
    setReportSubmitted(true);
    setReportReason('');
    setTimeout(() => {
      setReportModalOpen(false);
      setReportSubmitted(false);
    }, 1100);
  };

  const handleGenerateStudyHelper = async () => {
    setStudyLoading(true);
    setStudyError(null);
    try {
      const response = await fetch('/api/study-helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: note.title,
          course: note.course,
          subject: note.subject,
          semester: note.semester,
          unit: note.unit,
          summary_preview: note.summary_preview,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.fallback) {
          setStudyGuide(data.fallback);
          setStudyError(
            `Live Gemini API unavailable (${data.error}). Showing labelled mock study guide.`
          );
          return;
        }
        setStudyError(data.error || 'Could not generate study summary.');
        return;
      }
      setStudyGuide(data.result);
    } catch (err) {
      setStudyError(
        err instanceof Error ? err.message : 'Network error generating study guide.'
      );
    } finally {
      setStudyLoading(false);
    }
  };

  const previewSections = note.sections ?? [
    {
      heading: `1. Unit ${note.unit} Core Syllabus Overview`,
      bullets: [
        note.summary_preview,
        `Aligned with ${note.course} — Semester ${note.semester} curriculum standards for ${note.subject}.`,
      ],
    },
    {
      heading: '2. Examination Scope & Key Takeaways',
      bullets: [
        'Includes formal definitions, step-by-step derivations, and annotated diagrams.',
        'Verified binary document integrity prior to repository listing.',
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Browse Notes
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {pdfCapability.supported && (
            <button
              type="button"
              onClick={() => setPdfPreviewOpen(true)}
              data-testid="open-pdf-preview-btn"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-indigo-200 dark:border-cyan-500/40 bg-indigo-50/80 dark:bg-cyan-500/10 text-indigo-700 dark:text-cyan-300 hover:bg-indigo-100/90 dark:hover:bg-cyan-500/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              Preview PDF
            </button>
          )}

          <button
            type="button"
            onClick={() => onDownload(note)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Note
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(note.id)}
            aria-pressed={isBookmarked}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
              isBookmarked
                ? 'border-indigo-500 bg-indigo-50 dark:bg-cyan-500/15 text-indigo-700 dark:text-cyan-300 dark:border-cyan-400/60'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131826] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-[#131826] text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            Report Note
          </button>
        </div>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Document Preview Pane + AI Study Helper */}
        <div className="lg:col-span-8 space-y-6">
          {/* Document Preview Pane */}
          <SectionFrame
            as="article"
            accent={resolveSubjectVisual(note.subject).accent}
            className="overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/40">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Document Preview · {note.file_type.toUpperCase()}
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs nv-tabular text-slate-500 dark:text-slate-400">
                  {note.pages ?? 18} pages · {(note.file_size_kb / 1024).toFixed(2)} MB
                </span>
              </div>
              <div className="flex items-center gap-3">
                {pdfCapability.supported && (
                  <button
                    type="button"
                    onClick={() => setPdfPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline underline-offset-2 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Open PDF Viewer
                  </button>
                )}
                <StatusIndicator status={note.status} />
              </div>
            </div>

            {/* Simulated Academic Paper Sheet */}
            <div className="p-6 sm:p-8 space-y-6">
              <SubjectVisualIllustration subject={note.subject} />
              <div className="pb-5 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  {note.course} · {note.subject} · Semester {note.semester} · Unit {note.unit}
                </p>
                <InteractiveHeading
                  as="h2"
                  accent={resolveSubjectVisual(note.subject).accent}
                  className="mt-2 text-2xl font-bold text-slate-900 dark:text-white leading-snug"
                >
                  {note.title}
                </InteractiveHeading>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {note.summary_preview}
                </p>
              </div>

              <div className="space-y-5">
                {previewSections.map((sec) => (
                  <div key={sec.heading} className="space-y-2.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {sec.heading}
                    </h3>
                    <ul className="space-y-2 pl-5 list-disc text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {sec.bullets.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </SectionFrame>

          {/* AI-Assisted Study Helper Panel */}
          <SectionFrame
            accent="violet-magenta"
            aria-label="AI-Assisted Study Helper"
            className="p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <AiStudyVisual />
                <div>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                    AI-Assisted Feature (API / Labelled Mock)
                  </p>
                  <InteractiveHeading
                    as="h3"
                    accent="violet-magenta"
                    className="text-base font-bold text-slate-900 dark:text-white mt-0.5"
                  >
                    AI-Assisted Study Helper
                  </InteractiveHeading>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Generate a quick unit summary, key exam topics, and university practice questions tailored to Unit {note.unit}.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerateStudyHelper}
                disabled={studyLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap cursor-pointer"
              >
                {studyLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Generating Study Guide...
                  </>
                ) : studyGuide ? (
                  'Regenerate Study Guide'
                ) : (
                  'Generate Unit Summary & Exam Topics'
                )}
              </button>
            </div>

            {studyError && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                {studyError}
              </p>
            )}

            {studyGuide ? (
              <div className="space-y-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-indigo-700 dark:text-cyan-300">
                    {studyGuide.modelLabel}
                  </span>
                  <span className="nv-tabular">
                    Unit {note.unit} · {note.subject}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-1.5">
                    Unit Summary
                  </h4>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {studyGuide.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                      Key Exam Topics
                    </h4>
                    <ul className="space-y-1.5 pl-4 list-disc text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {studyGuide.keyTopics.map((topic, idx) => (
                        <li key={idx}>{topic}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                      High-Yield Exam Tips
                    </h4>
                    <ul className="space-y-1.5 pl-4 list-disc text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {studyGuide.examTips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                    Practice Exam Questions
                  </h4>
                  <ol className="space-y-2 pl-5 list-decimal text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {studyGuide.practiceQuestions.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ol>
                </div>
              </div>
            ) : (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                Click &ldquo;Generate Unit Summary &amp; Exam Topics&rdquo; to synthesize concise revision notes and likely university exam questions for this packet.
              </div>
            )}
          </SectionFrame>
        </div>

        {/* Right 4 Columns: Metadata Breakdown */}
        <SectionFrame
          as="aside"
          accent="sky-indigo"
          className="p-6 lg:col-span-4 space-y-5"
        >
          <InteractiveHeading
            as="h3"
            accent="sky-indigo"
            className="text-base font-bold text-slate-900 dark:text-white"
          >
            Metadata Breakdown
          </InteractiveHeading>

          <dl className="space-y-3.5 text-sm divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="flex items-start justify-between gap-3 pt-1">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-2 shrink-0">
                <GraduationCap className="w-4 h-4" />
                Course
              </dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100 text-right">
                {note.course}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3 pt-3">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-2 shrink-0">
                <BookOpen className="w-4 h-4" />
                Subject
              </dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100 text-right">
                {note.subject}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                Scope
              </dt>
              <dd className="font-semibold nv-tabular text-slate-900 dark:text-slate-100">
                Semester {note.semester} · Unit {note.unit}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <User className="w-4 h-4" />
                Uploader
              </dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100">
                {note.uploader_name}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Upload Date
              </dt>
              <dd className="font-semibold nv-tabular text-slate-900 dark:text-slate-100">
                {uploadDateLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-slate-500 dark:text-slate-400">Status</dt>
              <dd>
                <StatusIndicator status={note.status} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-slate-500 dark:text-slate-400">Storage Path</dt>
              <dd className="text-xs nv-tabular text-slate-600 dark:text-slate-300 truncate max-w-[165px]" title={note.storage_path}>
                {note.storage_path}
              </dd>
            </div>
          </dl>
        </SectionFrame>
      </div>

      {/* Report Note Modal */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/30 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="report-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Report Note Issue
              </h2>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                aria-label="Close report modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Flagging &ldquo;{note.title}&rdquo; notifies Class Representatives in the Review Queue.
            </p>

            {reportSubmitted ? (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-sm font-medium">
                Report submitted. A Class Representative will review this note shortly.
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="report-reason-textarea"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Reason for report
                  </label>
                  <textarea
                    id="report-reason-textarea"
                    rows={4}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Describe inaccurate formulas, missing pages, wrong unit tagging, or inappropriate content..."
                    className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                  {reportError && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                      {reportError}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* In-Browser PDF Previewer Modal */}
      <PdfPreviewModal
        open={pdfPreviewOpen}
        note={note}
        onClose={() => setPdfPreviewOpen(false)}
        onDownload={onDownload}
      />
    </div>
  );
};
