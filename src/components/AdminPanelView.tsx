import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Crown,
  Eye,
  Flag,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { COURSES } from '../data/seedData';
import type {
  AssignedClassRepRecord,
  ClassRepAppealRecord,
  CustomSubjectRecord,
  NoteRecord,
  ReportRecord,
  UserProfileRecord,
  UserRole,
} from '../types/notes';
import { isValidEmailFormat } from '../utils/workspaceLogic';
import { formatDobDisplay } from '../utils/profileLogic';
import { InteractiveHeading, SectionFrame } from './SectionFrame';

interface AdminPanelViewProps {
  userRole: UserRole;
  currentUserEmail: string;
  ownerEmail: string;
  notes: NoteRecord[];
  reports: ReportRecord[];
  appeals: ClassRepAppealRecord[];
  assignedClassReps: AssignedClassRepRecord[];
  customSubjects: CustomSubjectRecord[];
  profiles: UserProfileRecord[];
  onActivateAdminMode: () => void;
  onApproveNote: (noteId: string) => void;
  onRejectNote: (noteId: string) => void;
  onResolveReport: (reportId: string, alsoRejectNote?: boolean) => void;
  onReviewAppeal: (
    appealId: string,
    decision: 'Approved' | 'Declined'
  ) => Promise<void> | void;
  onAssignClassRep: (input: {
    displayName: string;
    email: string;
    course: string;
  }) => Promise<void> | void;
  onRevokeClassRep: (rep: AssignedClassRepRecord) => Promise<void> | void;
  onDeleteCustomSubject: (subjectId: string) => Promise<void> | void;
  onOpenAddSubject: () => void;
  onViewNote: (noteId: string) => void;
}

type AdminTab = 'reps' | 'moderation' | 'directory';

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  userRole,
  currentUserEmail,
  ownerEmail,
  notes,
  reports,
  appeals,
  assignedClassReps,
  customSubjects,
  profiles,
  onActivateAdminMode,
  onApproveNote,
  onRejectNote,
  onResolveReport,
  onReviewAppeal,
  onAssignClassRep,
  onRevokeClassRep,
  onDeleteCustomSubject,
  onOpenAddSubject,
  onViewNote,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('reps');
  const [newRepName, setNewRepName] = useState('');
  const [newRepEmail, setNewRepEmail] = useState('');
  const [newRepCourse, setNewRepCourse] = useState<string>(COURSES[0]);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);

  const isAdmin = userRole === 'Class Representative';
  const isOwnerSession =
    currentUserEmail.trim().toLowerCase() === ownerEmail.trim().toLowerCase();

  const pendingAppeals = appeals.filter((a) => a.status === 'Pending');
  const pendingNotes = notes.filter((n) => n.status === 'Pending');
  const openReports = reports.filter((r) => r.status === 'Open');
  const noteLookup = new Map(notes.map((n) => [n.id, n]));

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignError(null);

    const cleanName = newRepName.trim();
    const cleanEmail = newRepEmail.trim().toLowerCase();

    if (cleanName.length < 2) {
      setAssignError('Please enter the representative full name.');
      return;
    }
    if (!isValidEmailFormat(cleanEmail)) {
      setAssignError('Please enter a valid university or Google email address.');
      return;
    }
    if (
      assignedClassReps.some(
        (r) => r.email.trim().toLowerCase() === cleanEmail
      )
    ) {
      setAssignError(`${cleanEmail} is already assigned as a Class Representative.`);
      return;
    }

    setAssigning(true);
    try {
      await onAssignClassRep({
        displayName: cleanName,
        email: cleanEmail,
        course: newRepCourse,
      });
      setNewRepName('');
      setNewRepEmail('');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-panel-view">
      {/* Access Status & One-Click Unlock Banner */}
      {!isAdmin ? (
        <div
          data-testid="admin-locked-banner"
          className="nv-card p-5 border-indigo-200 dark:border-cyan-500/40 bg-indigo-50/75 dark:bg-indigo-950/35 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-xl bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
              <Crown className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Owner Previewing Student Mode
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                You are signed in as Platform Owner ({ownerEmail}), currently previewing as a Student Contributor. Switch back to enable moderation and assignment actions.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onActivateAdminMode}
              data-testid="admin-unlock-btn"
              className="h-10 px-4 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Enable Owner Admin Controls</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          data-testid="admin-active-banner"
          className="nv-card px-5 py-4 border-emerald-200 dark:border-emerald-500/35 bg-emerald-50/75 dark:bg-emerald-950/25 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {isOwnerSession
                  ? 'Platform Owner Admin Access Active'
                  : 'Admin Access Active'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                Signed in as {currentUserEmail} · Full moderation, appeal approvals, and role assignments enabled.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Admin KPI Summary Row */}
      <section
        aria-label="Admin panel summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <button
          type="button"
          onClick={() => setActiveTab('reps')}
          className="nv-card p-5 text-left hover:border-violet-300 dark:hover:border-fuchsia-400/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pending Rep Appeals
            </span>
            <UserPlus className="w-4 h-4 text-violet-600 dark:text-fuchsia-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white nv-tabular">
            {pendingAppeals.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Awaiting admin review
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('moderation')}
          className="nv-card p-5 text-left hover:border-emerald-300 dark:hover:border-cyan-400/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pending Note Uploads
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white nv-tabular">
            {pendingNotes.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Ready to approve or reject
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('moderation')}
          className="nv-card p-5 text-left hover:border-rose-300 dark:hover:border-rose-400/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Open Note Reports
            </span>
            <Flag className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white nv-tabular">
            {openReports.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Flagged by students
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reps')}
          className="nv-card p-5 text-left hover:border-indigo-300 dark:hover:border-indigo-400/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Active Class Reps
            </span>
            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white nv-tabular">
            {assignedClassReps.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Authorized moderators
          </p>
        </button>
      </section>

      {/* Admin Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Admin panel sections"
        className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reps'}
          data-testid="admin-tab-reps"
          onClick={() => setActiveTab('reps')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'reps'
              ? 'bg-[#5E5CE6] text-white shadow-xs dark:bg-indigo-600'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Class Reps &amp; Appeals ({pendingAppeals.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'moderation'}
          data-testid="admin-tab-moderation"
          onClick={() => setActiveTab('moderation')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'moderation'
              ? 'bg-[#5E5CE6] text-white shadow-xs dark:bg-indigo-600'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Notes &amp; Reports Moderation ({pendingNotes.length + openReports.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'directory'}
          data-testid="admin-tab-directory"
          onClick={() => setActiveTab('directory')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'directory'
              ? 'bg-[#5E5CE6] text-white shadow-xs dark:bg-indigo-600'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Subjects &amp; Member Directory ({customSubjects.length + profiles.length})
        </button>
      </div>

      {/* TAB 1: Class Reps & Appeals */}
      {activeTab === 'reps' && (
        <div className="space-y-6">
          {/* Pending Appeals */}
          <SectionFrame
            accent="violet-magenta"
            className="p-6 space-y-4"
            data-testid="admin-appeals-card"
          >
            <div>
              <InteractiveHeading
                as="h2"
                accent="violet-magenta"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Pending Class Representative Appeals ({pendingAppeals.length})
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Approve or decline student requests for Class Representative moderation permissions.
              </p>
            </div>

            {pendingAppeals.length === 0 ? (
              <div className="py-6 text-center space-y-1">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  All Class Representative appeals reviewed
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingAppeals.map((appeal) => (
                  <div
                    key={appeal.id}
                    className="p-4 rounded-xl bg-slate-50/90 dark:bg-[#0F1422] border border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {appeal.applicant_name}{' '}
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          ({appeal.applicant_email})
                        </span>
                      </p>
                      <p className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                        {appeal.course} · Semester {appeal.semester}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        &ldquo;{appeal.reason}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => void onReviewAppeal(appeal.id, 'Approved')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white whitespace-nowrap cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve as Class Rep
                      </button>
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => void onReviewAppeal(appeal.id, 'Declined')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white whitespace-nowrap cursor-pointer"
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

          {/* Assign New Class Rep & Active Roster */}
          <SectionFrame
            accent="emerald-cyan"
            className="p-6 space-y-5"
            data-testid="admin-assign-reps-card"
          >
            <div>
              <InteractiveHeading
                as="h2"
                accent="emerald-cyan"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Assign &amp; Manage Class Representatives
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Grant moderation privileges directly by email or revoke existing representatives.
              </p>
            </div>

            <form
              onSubmit={handleAssignSubmit}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              noValidate
            >
              <div className="sm:col-span-4">
                <label
                  htmlFor="admin-assign-name"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="admin-assign-name"
                  type="text"
                  value={newRepName}
                  onChange={(e) => setNewRepName(e.target.value)}
                  disabled={!isAdmin}
                  data-testid="admin-assign-name-input"
                  placeholder="e.g., Kabir Sharma"
                  className="w-full h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="admin-assign-email"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Email Address
                </label>
                <input
                  id="admin-assign-email"
                  type="email"
                  value={newRepEmail}
                  onChange={(e) => setNewRepEmail(e.target.value)}
                  disabled={!isAdmin}
                  data-testid="admin-assign-email-input"
                  placeholder="kabir@university.edu"
                  className="w-full h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                />
              </div>

              <div className="sm:col-span-4 flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="admin-assign-course"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Department
                  </label>
                  <select
                    id="admin-assign-course"
                    value={newRepCourse}
                    onChange={(e) => setNewRepCourse(e.target.value)}
                    disabled={!isAdmin}
                    className="w-full h-10 px-2.5 rounded-xl text-xs bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                  >
                    {COURSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={!isAdmin || assigning}
                  data-testid="admin-assign-submit-btn"
                  className="h-10 px-4 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] disabled:opacity-45 disabled:cursor-not-allowed text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Assign</span>
                </button>
              </div>
            </form>

            {assignError && (
              <div
                role="alert"
                className="p-2.5 rounded-xl border border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{assignError}</span>
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
              {assignedClassReps.map((rep) => (
                <div
                  key={rep.id}
                  className="p-3.5 bg-white dark:bg-[#0F1422]/70 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {rep.display_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {rep.email} · {rep.course}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {rep.kind === 'owner'
                        ? 'Owner (Protected)'
                        : rep.kind === 'invite'
                        ? 'Assigned Invite'
                        : 'Verified Class Rep'}
                    </span>
                    {rep.kind !== 'owner' && (
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => void onRevokeClassRep(rep)}
                        aria-label={`Remove ${rep.display_name} from Class Representatives`}
                        className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SectionFrame>
        </div>
      )}

      {/* TAB 2: Notes & Reports Moderation */}
      {activeTab === 'moderation' && (
        <div className="space-y-6">
          <SectionFrame accent="emerald-cyan" className="overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800/80">
              <InteractiveHeading
                as="h2"
                accent="emerald-cyan"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Pending Note Approvals ({pendingNotes.length})
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Review newly uploaded student notes and approve or reject them directly.
              </p>
            </div>

            {pendingNotes.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No pending note submissions
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {pendingNotes.map((note) => (
                  <div
                    key={note.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                        {note.subject} · Sem {note.semester} · Unit {note.unit} · {note.file_type.toUpperCase()}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {note.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Uploaded by {note.uploader_name} · {note.course}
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
                        disabled={!isAdmin}
                        onClick={() => onApproveNote(note.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => onRejectNote(note.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white cursor-pointer"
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

          <SectionFrame accent="amber-rose" className="overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800/80">
              <InteractiveHeading
                as="h2"
                accent="amber-rose"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Open Student Reports ({openReports.length})
              </InteractiveHeading>
            </div>

            {openReports.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <Flag className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No open reports
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {openReports.map((report) => {
                  const target = noteLookup.get(report.note_id);
                  return (
                    <div
                      key={report.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                          Flagged by {report.reporter_name}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {target ? target.title : `Note ID: ${report.note_id}`}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Reason: &ldquo;{report.reason}&rdquo;
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => onResolveReport(report.id, false)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] disabled:opacity-45 disabled:cursor-not-allowed text-white cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Resolve
                        </button>
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => onResolveReport(report.id, true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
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
      )}

      {/* TAB 3: Custom Subjects & Member Profiles */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          <SectionFrame accent="indigo-cyan" className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <InteractiveHeading
                  as="h2"
                  accent="indigo-cyan"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  Custom Subjects Catalog ({customSubjects.length})
                </InteractiveHeading>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Subjects added by students and instructors across courses.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAddSubject}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Subject
              </button>
            </div>

            {customSubjects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                No custom subjects added yet beyond the built-in school &amp; college catalog.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {customSubjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3.5 bg-white dark:bg-[#0F1422]/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400 shrink-0" />
                        <span>{sub.name}</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {sub.category} · {sub.course} · Added by {sub.created_by_name}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() => void onDeleteCustomSubject(sub.id)}
                      aria-label={`Delete custom subject ${sub.name}`}
                      className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </SectionFrame>

          <SectionFrame accent="sky-indigo" className="p-6 space-y-4">
            <div>
              <InteractiveHeading
                as="h2"
                accent="sky-indigo"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Registered Workspace Profiles ({profiles.length})
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Saved member profiles with academic details and date of birth metadata.
              </p>
            </div>

            {profiles.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                No custom member profiles saved on this workspace yet. Edit your profile from the sidebar or sign in to create one.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {profiles.map((prof) => {
                  const dob = formatDobDisplay(prof.dob);
                  return (
                    <div
                      key={prof.email}
                      className="p-3.5 bg-white dark:bg-[#0F1422]/70 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {prof.display_name}{' '}
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            ({prof.email})
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {prof.department} · Sem {prof.semester}
                          {dob ? ` · DOB: ${dob.formatted}` : ''}
                          {prof.roll_number ? ` · ID: ${prof.roll_number}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 shrink-0">
                        {prof.requested_role}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionFrame>
        </div>
      )}
    </div>
  );
};
