import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookPlus,
  CheckCircle2,
  FileCheck2,
  FileWarning,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import {
  COURSES,
  SUBJECTS_BY_COURSE,
  SUBJECT_CATALOG_GROUPS,
} from '../data/seedData';
import type {
  AllowedFileType,
  CustomSubjectRecord,
  NoteRecord,
} from '../types/notes';
import {
  validateFileSignature,
  type FileSignatureValidationResult,
} from '../utils/fileSignature';
import { validateUploadMetadata } from '../utils/analytics';
import { InteractiveHeading, SectionFrame } from './SectionFrame';
import {
  SubjectVisualIllustration,
  UploadScannerVisual,
} from './SectionVisuals';

interface UploadNotesViewProps {
  currentUserId: string;
  currentUserName: string;
  customSubjects: CustomSubjectRecord[];
  newlyAddedSubjectName: string | null;
  onClearNewlyAddedSubject: () => void;
  onOpenAddSubject: (presetCourse: string) => void;
  onNoteCreated: (note: NoteRecord) => Promise<void> | void;
  onNavigateLibrary: () => void;
  onNavigateReview: () => void;
}

export const UploadNotesView: React.FC<UploadNotesViewProps> = ({
  currentUserId,
  currentUserName,
  customSubjects,
  newlyAddedSubjectName,
  onClearNewlyAddedSubject,
  onOpenAddSubject,
  onNoteCreated,
  onNavigateLibrary,
  onNavigateReview,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sigResult, setSigResult] = useState<FileSignatureValidationResult | null>(
    null
  );
  const [isDragging, setIsDragging] = useState(false);

  const [title, setTitle] = useState('');
  const [course, setCourse] = useState<string>(COURSES[0]);
  const [subject, setSubject] = useState<string>(SUBJECTS_BY_COURSE[COURSES[0]][0]);
  const [customSubject, setCustomSubject] = useState('');
  const [semester, setSemester] = useState<number>(5);
  const [unit, setUnit] = useState<number>(1);
  const [summaryPreview, setSummaryPreview] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdNote, setCreatedNote] = useState<NoteRecord | null>(null);

  useEffect(() => {
    if (newlyAddedSubjectName) {
      setSubject(newlyAddedSubjectName);
      onClearNewlyAddedSubject();
    }
  }, [newlyAddedSubjectName, onClearNewlyAddedSubject]);

  const CUSTOM_SUBJECT_VALUE = '__custom__';
  const courseSubjects = SUBJECTS_BY_COURSE[course] ?? SUBJECTS_BY_COURSE[COURSES[0]];
  const courseSubjectSet = new Set(courseSubjects);
  const customSubjectNames = customSubjects.map((s) => s.name);
  const customSubjectSet = new Set(customSubjectNames);
  const resolvedSubject =
    subject === CUSTOM_SUBJECT_VALUE ? customSubject.trim() : subject;

  const inspectFile = async (file: File) => {
    setSubmitError(null);
    setCreatedNote(null);

    const buffer = await file.slice(0, 256 * 1024).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const result = validateFileSignature(file.name, bytes);

    setSigResult(result);
    if (result.valid) {
      setSelectedFile(file);
      if (!title.trim()) {
        const cleanName = file.name
          .replace(/\.(pdf|docx|pptx)$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        if (cleanName.length >= 3) {
          setTitle(cleanName);
        }
      }
    } else {
      setSelectedFile(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void inspectFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void inspectFile(file);
    }
  };

  const simulateValidPdf = () => {
    const pdfPayload =
      '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n% NoteVault verified lecture packet\n%%EOF\n';
    const file = new File([pdfPayload], 'Virtual_Memory_Paging_Unit4.pdf', {
      type: 'application/pdf',
    });
    void inspectFile(file);
  };

  const simulateSpoofedExe = () => {
    // Genuine Windows PE/MZ header disguised with .pdf filename
    const mzHeader = new Uint8Array([
      0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00,
      0xff, 0xff, 0x00, 0x00,
    ]);
    const file = new File([mzHeader], 'leaked_exam_paper.pdf', {
      type: 'application/pdf',
    });
    void inspectFile(file);
  };

  const handleCourseChange = (newCourse: string) => {
    setCourse(newCourse);
    const nextSubs = SUBJECTS_BY_COURSE[newCourse] ?? [];
    if (
      subject !== CUSTOM_SUBJECT_VALUE &&
      nextSubs.length > 0 &&
      !nextSubs.includes(subject)
    ) {
      setSubject(nextSubs[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedFile || !sigResult?.valid) {
      setSubmitError(
        sigResult?.error ??
          'Please attach a verified .pdf, .docx, or .pptx document before submitting.'
      );
      return;
    }

    const metaError = validateUploadMetadata({
      title,
      course,
      subject: resolvedSubject,
      semester,
      unit,
    });
    if (metaError) {
      setSubmitError(metaError);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', title.trim());
      formData.append('course', course);
      formData.append('subject', resolvedSubject);
      formData.append('semester', String(semester));
      formData.append('unit', String(unit));

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        setSubmitError(
          payload.error || 'Server rejected the upload during signature verification.'
        );
        return;
      }

      const now = new Date().toISOString();
      const newNote: NoteRecord = {
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        uploader_id: currentUserId,
        uploader_name: currentUserName,
        course,
        subject: resolvedSubject,
        semester,
        unit,
        title: title.trim(),
        storage_path: String(payload.storage_path),
        file_type: (payload.file_type as AllowedFileType) || 'pdf',
        file_size_kb: Number(payload.file_size_kb) || 12,
        status: 'Pending',
        summary_preview:
          summaryPreview.trim() ||
          `Student-submitted study packet for ${resolvedSubject} (Semester ${semester}, Unit ${unit}). Verified binary signature: ${payload.signatureHex}.`,
        created_at: now,
        updated_at: now,
        downloads: 0,
        pages: Math.max(4, Math.min(48, Math.round((payload.file_size_kb || 200) / 45))),
      };

      await onNoteCreated(newNote);
      setCreatedNote(newNote);
      setTitle('');
      setCustomSubject('');
      setSummaryPreview('');
      setSelectedFile(null);
      setSigResult(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to upload note right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Upload Form */}
        <SectionFrame
          as="form"
          accent="indigo-cyan"
          onSubmit={handleSubmit}
          className="p-6 lg:col-span-8 space-y-6"
          noValidate
        >
          <div className="flex items-start gap-4">
            <UploadScannerVisual />
            <div>
              <InteractiveHeading
                as="h2"
                accent="indigo-cyan"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Submit Course Notes
              </InteractiveHeading>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                Uploads undergo dual client-side and server-side magic-byte inspection before entering the Class Representative review queue.
              </p>
            </div>
          </div>

          {/* Drag-and-Drop Upload Zone */}
          <div>
            <label
              htmlFor="note-file-input"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2"
            >
              Document File (.pdf, .docx, .pptx)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-cyan-400'
                  : sigResult && !sigResult.valid
                  ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/20 dark:border-rose-500/70'
                  : sigResult?.valid
                  ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-500/70'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0F1422]/80'
              }`}
            >
              <input
                ref={fileInputRef}
                id="note-file-input"
                type="file"
                accept=".pdf,.docx,.pptx"
                onChange={handleFileChange}
                className="sr-only"
              />
              <UploadCloud className="w-10 h-10 mx-auto text-indigo-500 dark:text-cyan-400" />
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                Drag and drop your study document here
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Genuine PDF, DOCX, or PPTX files up to 15 MB · Magic-byte verified
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white transition-colors cursor-pointer"
                >
                  Choose File
                </button>
                <button
                  type="button"
                  onClick={simulateValidPdf}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Load Sample Valid PDF
                </button>
                <button
                  type="button"
                  onClick={simulateSpoofedExe}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  Test Spoofed .exe as .pdf
                </button>
              </div>
            </div>

            {/* Magic-Byte Verification Banner */}
            {sigResult && !sigResult.valid && (
              <div
                role="alert"
                className="mt-3 p-4 rounded-xl border border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 flex items-start gap-3"
              >
                <FileWarning className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-sm">{sigResult.error}</p>
                  {sigResult.detail && <p>{sigResult.detail}</p>}
                  <p className="nv-tabular text-rose-700 dark:text-rose-300">
                    Header bytes inspected: {sigResult.signatureHex || 'EMPTY'}
                  </p>
                </div>
              </div>
            )}

            {sigResult?.valid && selectedFile && (
              <div
                role="status"
                className="mt-3 p-4 rounded-xl border border-emerald-300 dark:border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 flex items-start gap-3"
              >
                <FileCheck2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs min-w-0">
                  <p className="font-bold text-sm truncate">{selectedFile.name}</p>
                  <p>{sigResult.detail}</p>
                  <p className="nv-tabular text-emerald-700 dark:text-emerald-300">
                    Magic signature: {sigResult.signatureHex} ·{' '}
                    {Math.max(1, Math.round(selectedFile.size / 1024))} KB
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Metadata Form Inputs */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="upload-title"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Note Title
              </label>
              <input
                id="upload-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Virtual Memory, Demand Paging & Page Replacement Algorithms"
                required
                className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="upload-course"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Course / Academic Level
                </label>
                <select
                  id="upload-course"
                  value={course}
                  onChange={(e) => handleCourseChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {COURSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="upload-subject"
                    className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Subject (School &amp; College Catalog)
                  </label>
                  <button
                    type="button"
                    data-testid="upload-add-subject-btn"
                    onClick={() => onOpenAddSubject(course)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    <BookPlus className="w-3.5 h-3.5" />
                    Add New Subject
                  </button>
                </div>
                <select
                  id="upload-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {customSubjects.length > 0 && (
                    <optgroup label="Student-Added Custom Subjects">
                      {customSubjects.map((cs) => (
                        <option key={`custom-${cs.id}`} value={cs.name}>
                          {cs.name}
                        </option>
                      ))}
                    </optgroup>
                  )}

                  <optgroup label={`Recommended for ${course}`}>
                    {courseSubjects.map((s) => (
                      <option key={`course-${s}`} value={s}>
                        {s}
                      </option>
                    ))}
                  </optgroup>

                  {SUBJECT_CATALOG_GROUPS.map((group) => {
                    const remaining = group.subjects.filter(
                      (s) => !courseSubjectSet.has(s) && !customSubjectSet.has(s)
                    );
                    if (remaining.length === 0) return null;
                    return (
                      <optgroup key={group.category} label={group.category}>
                        {remaining.map((s) => (
                          <option key={`${group.category}-${s}`} value={s}>
                            {s}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}

                  <optgroup label="One-Time Subject Entry">
                    <option value={CUSTOM_SUBJECT_VALUE}>
                      Other — Enter Temporary Subject...
                    </option>
                  </optgroup>
                </select>
              </div>
            </div>

            {subject === CUSTOM_SUBJECT_VALUE && (
              <div>
                <label
                  htmlFor="upload-custom-subject"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Custom Subject Name
                </label>
                <input
                  id="upload-custom-subject"
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="e.g., Quantum Computing, Robotics, Sanskrit, or Business Law"
                  required
                  className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            {/* Quick Subject Shortcuts + Live Subject Visual Preview */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Popular subject quick select">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                  Quick pick:
                </span>
                {[
                  'Engineering Mathematics',
                  'Digital Electronics',
                  'Java Programming',
                  'Design Thinking',
                  'Physics',
                  'Chemistry',
                  'Economics (Micro & Macro)',
                  'History',
                ].map((quickSub) => {
                  const isActive = subject === quickSub;
                  return (
                    <button
                      key={quickSub}
                      type="button"
                      onClick={() => setSubject(quickSub)}
                      aria-pressed={isActive}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#5E5CE6] text-white dark:bg-cyan-500 dark:text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80'
                      }`}
                    >
                      {quickSub}
                    </button>
                  );
                })}
              </div>

              {resolvedSubject && (
                <div data-testid="upload-subject-visual-preview">
                  <SubjectVisualIllustration subject={resolvedSubject} compact />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="upload-semester"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Semester
                </label>
                <select
                  id="upload-semester"
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="upload-unit"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Unit
                </label>
                <select
                  id="upload-unit"
                  value={unit}
                  onChange={(e) => setUnit(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {[1, 2, 3, 4, 5].map((u) => (
                    <option key={u} value={u}>
                      Unit {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="upload-summary"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Topic Summary (Optional)
              </label>
              <textarea
                id="upload-summary"
                rows={3}
                value={summaryPreview}
                onChange={(e) => setSummaryPreview(e.target.value)}
                placeholder="Briefly summarize key derivations, diagrams, or solved exam questions included..."
                className="w-full p-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {createdNote && (
            <div
              role="status"
              className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 space-y-2.5"
            >
              <div className="flex items-center gap-2 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  &ldquo;{createdNote.title}&rdquo; uploaded and queued for Class Representative approval.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onNavigateLibrary}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                >
                  View in My Library
                </button>
                <button
                  type="button"
                  onClick={onNavigateReview}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-emerald-400 dark:border-emerald-600 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors cursor-pointer"
                >
                  Open Review Queue
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#5E5CE6] hover:bg-[#4F46E5] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying & Uploading...' : 'Submit Note for Review'}
            </button>
          </div>
        </SectionFrame>

        {/* Right Info Panel: Magic-Byte Security Policy */}
        <SectionFrame
          as="aside"
          accent="emerald-cyan"
          className="p-6 lg:col-span-4 space-y-5"
        >
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-cyan-500/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-cyan-400" />
            </span>
            <InteractiveHeading
              as="h3"
              accent="emerald-cyan"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              File Signature Guard
            </InteractiveHeading>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Extensions alone are never trusted. NoteVault inspects raw binary header bytes on both the browser and Express upload server.
          </p>

          <dl className="space-y-3 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="flex items-center justify-between gap-2">
              <dt className="font-semibold text-slate-700 dark:text-slate-200">PDF Document</dt>
              <dd className="nv-tabular text-indigo-600 dark:text-cyan-400">25 50 44 46 2D</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-semibold text-slate-700 dark:text-slate-200">Word (.docx)</dt>
              <dd className="nv-tabular text-indigo-600 dark:text-cyan-400">50 4B 03 04 + word/</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-semibold text-slate-700 dark:text-slate-200">PowerPoint (.pptx)</dt>
              <dd className="nv-tabular text-indigo-600 dark:text-cyan-400">50 4B 03 04 + ppt/</dd>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <dt className="font-semibold text-rose-700 dark:text-rose-400">Blocked Executables</dt>
              <dd className="nv-tabular text-rose-600 dark:text-rose-400">MZ / ELF / Mach-O</dd>
            </div>
          </dl>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              Moderation Workflow
            </p>
            <p>
              All new uploads begin with <span className="font-semibold text-amber-600 dark:text-amber-400">Pending</span> status until verified by a Class Representative in the Review Queue.
            </p>
          </div>
        </SectionFrame>
      </div>
    </div>
  );
};
