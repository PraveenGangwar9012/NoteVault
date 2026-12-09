import React from 'react';
import {
  CheckCircle2,
  Eye,
  Flag,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  ClassRepAppealRecord,
  NoteRecord,
  ReportRecord,
  UserRole,
} from '../types/notes';
import { InteractiveHeading, SectionFrame } from './SectionFrame';
import { ReviewModerationVisual } from './SectionVisuals';

interface ReviewQueueViewProps {
  notes: NoteRecord[];
  reports: ReportRecord[];
  appeals: ClassRepAppealRecord[];
  userRole: UserRole;
  onSwitchToClassRep: () => void;
  onApproveNote: (noteId: string) => void;
  onRejectNote: (noteId: string) => void;
  onResolveReport: (reportId: string, alsoRejectNote?: boolean) => void;
  onReviewAppeal: (appealId: string, decision: 'Approved' | 'Declined') => void;
  onViewNote: (noteId: string) => void;
  onOpenSettingsManageReps: () => void;
  isOwner: boolean;
}

export const ReviewQueueView: React.FC<ReviewQueueViewProps> = ({
  notes,
  reports,
  appeals,
  userRole,
  onSwitchToClassRep,
  onApproveNote,
  onRejectNote,
  onResolveReport,
  onReviewAppeal,
  onViewNote,
  onOpenSettingsManageReps,
  isOwner,
}) => {
  const pendingNotes = notes.filter((n) => n.status === 'Pending');
  const openReports = reports.filter((r) => r.status === 'Open');
  const pendingAppeals = appeals.filter((a) => a.status === 'Pending');
  const isRep = userRole === 'Class Representative';

  const noteLookup = new Map(notes.map((n) => [n.id, n]));

  return (
    <div className="space-y-6">
      {/* Role Gate Banner if currently Student Contributor */}
      {!isRep && (
        <div className="nv-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-indigo-200 dark:border-cyan-500/40">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Class Representative Permissions Required to Moderate
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                You are currently browsing as a Student Contributor. Switch to the Class Representative role to approve submissions, review Class Rep appeals, and resolve reports.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchToClassRep}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Switch to Class Representative
          </button>
        </div>
      )}

      {/* Section 0: Class Representative Appeals */}
      <SectionFrame
        accent="violet-magenta"
        aria-label="Class representative appeals"
        data-testid="review-appeals-section"
        className="overflow-hidden"
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-xl bg-violet-50 dark:bg-fuchsia-500/15 text-violet-600 dark:text-fuchsia-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <InteractiveHeading
                as="h2"
                accent="violet-magenta"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Class Representative Appeals ({pendingAppeals.length})
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Students applying for Class Representative moderation access during sign-in or settings
              </p>
            </div>
          </div>

          {isOwner && (
            <button
              type="button"
              onClick={onOpenSettingsManageReps}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-violet-200 dark:border-fuchsia-500/40 text-violet-700 dark:text-fuchsia-300 hover:bg-violet-50 dark:hover:bg-fuchsia-950/30 transition-colors whitespace-nowrap cursor-pointer"
            >
              Open Admin Panel
            </button>
          )}
        </div>

        {pendingAppeals.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No pending Class Representative appeals
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              New requests from students appealing to become Class Representatives will appear here immediately.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {pendingAppeals.map((appeal) => (
              <div
                key={appeal.id}
                data-testid={`appeal-row-${appeal.id}`}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-violet-700 dark:text-fuchsia-300">
                      {appeal.applicant_name}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {appeal.applicant_email}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="nv-tabular text-slate-500 dark:text-slate-400">
                      {appeal.course} (Sem {appeal.semester})
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    &ldquo;{appeal.reason}&rdquo;
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!isRep}
                    onClick={() => onReviewAppeal(appeal.id, 'Approved')}
                    aria-label={`Approve ${appeal.applicant_name} as Class Representative`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve as Class Rep
                  </button>
                  <button
                    type="button"
                    disabled={!isRep}
                    onClick={() => onReviewAppeal(appeal.id, 'Declined')}
                    aria-label={`Decline Class Representative appeal from ${appeal.applicant_name}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionFrame>

      {/* Section 1: Pending Note Submissions */}
      <SectionFrame
        accent="emerald-cyan"
        aria-label="Pending uploads awaiting approval"
        className="overflow-hidden"
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <ReviewModerationVisual mode="pending" />
            <div>
              <InteractiveHeading
                as="h2"
                accent="emerald-cyan"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Pending Uploads ({pendingNotes.length})
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Verify syllabus alignment, legibility, and metadata accuracy before approving
              </p>
            </div>
          </div>
        </div>

        {pendingNotes.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              All pending uploads have been reviewed
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              New student note submissions will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {pendingNotes.map((note) => (
              <div
                key={note.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-indigo-600 dark:text-cyan-400">
                      {note.subject}
                    </span>
                    <span>·</span>
                    <span className="nv-tabular">
                      Sem {note.semester} · Unit {note.unit}
                    </span>
                    <span>·</span>
                    <span>{note.course}</span>
                    <span>·</span>
                    <span>{note.file_type.toUpperCase()}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {note.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {note.summary_preview}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Submitted by <span className="font-medium">{note.uploader_name}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onViewNote(note.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspect
                  </button>

                  <button
                    type="button"
                    disabled={!isRep}
                    onClick={() => onApproveNote(note.id)}
                    aria-label={`Approve ${note.title}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>

                  <button
                    type="button"
                    disabled={!isRep}
                    onClick={() => onRejectNote(note.id)}
                    aria-label={`Reject ${note.title}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionFrame>

      {/* Section 2: Reported Notes */}
      <SectionFrame
        accent="amber-rose"
        aria-label="Reported notes moderation queue"
        className="overflow-hidden"
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-3.5">
          <ReviewModerationVisual mode="reported" />
          <div>
            <InteractiveHeading
              as="h2"
              accent="amber-rose"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Reported Notes ({openReports.length})
            </InteractiveHeading>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Student-flagged inaccuracies, missing pages, or policy violations
            </p>
          </div>
        </div>

        {openReports.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Flag className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No open reports
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All flagged note reports have been resolved.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {openReports.map((report) => {
              const targetNote = noteLookup.get(report.note_id);
              return (
                <div
                  key={report.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-rose-700 dark:text-rose-400">
                        Flagged by {report.reporter_name}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400 nv-tabular">
                        {new Date(report.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {targetNote ? targetNote.title : `Note ID: ${report.note_id}`}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Reason: &ldquo;{report.reason}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {targetNote && (
                      <button
                        type="button"
                        onClick={() => onViewNote(targetNote.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Note
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!isRep}
                      onClick={() => onResolveReport(report.id, false)}
                      aria-label={`Resolve report for ${targetNote?.title ?? report.note_id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] disabled:opacity-45 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Resolve Report
                    </button>

                    <button
                      type="button"
                      disabled={!isRep}
                      onClick={() => onResolveReport(report.id, true)}
                      aria-label={`Reject note and resolve report for ${targetNote?.title ?? report.note_id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Reject Note &amp; Resolve
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionFrame>
    </div>
  );
};
