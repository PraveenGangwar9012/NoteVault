import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  LogIn,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { COURSES } from '../data/seedData';
import type {
  AssignedClassRepRecord,
  ClassRepAppealRecord,
  UserRole,
} from '../types/notes';
import { isValidEmailFormat } from '../utils/workspaceLogic';
import { InteractiveHeading, SectionFrame } from './SectionFrame';
import { SettingsVisual } from './SectionVisuals';

interface SettingsViewProps {
  userName: string;
  userEmail: string;
  userRole: UserRole;
  userCourse: string;
  userSemester: number;
  restoredSummaryText: string | null;
  onSwitchRole: (role: UserRole) => void;
  theme: 'light' | 'dark';
  onSetTheme: (theme: 'light' | 'dark') => void;
  isCloudSignedIn: boolean;
  isCampusSignedIn: boolean;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onOpenSignInModal: () => void;
  onOpenRoleOnboardingModal: () => void;
  authNotice: string | null;
  assignedClassReps: AssignedClassRepRecord[];
  appeals: ClassRepAppealRecord[];
  onAssignClassRep: (input: {
    displayName: string;
    email: string;
    course: string;
  }) => Promise<void> | void;
  onRevokeClassRep: (rep: AssignedClassRepRecord) => Promise<void> | void;
  onReviewAppeal: (
    appealId: string,
    decision: 'Approved' | 'Declined'
  ) => Promise<void> | void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  userName,
  userEmail,
  userRole,
  userCourse,
  userSemester,
  restoredSummaryText,
  onSwitchRole,
  theme,
  onSetTheme,
  isCloudSignedIn,
  isCampusSignedIn,
  onGoogleSignIn,
  onGoogleSignOut,
  onOpenSignInModal,
  onOpenRoleOnboardingModal,
  authNotice,
  assignedClassReps,
  appeals,
  onAssignClassRep,
  onRevokeClassRep,
  onReviewAppeal,
}) => {
  const [newRepName, setNewRepName] = useState('');
  const [newRepEmail, setNewRepEmail] = useState('');
  const [newRepCourse, setNewRepCourse] = useState<string>(COURSES[0]);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);

  const isRep = userRole === 'Class Representative';
  const pendingAppeals = appeals.filter((a) => a.status === 'Pending');
  const myPendingAppeal = appeals.find(
    (a) =>
      a.applicant_email.toLowerCase() === userEmail.toLowerCase() &&
      a.status === 'Pending'
  );

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignError(null);

    const cleanEmail = newRepEmail.trim().toLowerCase();
    const cleanName = newRepName.trim();
    if (cleanName.length < 2) {
      setAssignError('Please enter the student or representative name.');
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
    <div className="max-w-4xl space-y-6">
      {/* 1. Manage Class Representatives & Appeals */}
      <SectionFrame
        accent="emerald-cyan"
        data-testid="settings-manage-reps-section"
        className="p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-cyan-500/15 text-emerald-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <InteractiveHeading
                as="h2"
                accent="emerald-cyan"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Manage Class Representatives &amp; Appeals
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Review students appealing to become Class Representatives, or assign anyone else by email to moderate and approve notes.
              </p>
            </div>
          </div>

          {!isRep && !myPendingAppeal && (
            <button
              type="button"
              onClick={onOpenRoleOnboardingModal}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white whitespace-nowrap cursor-pointer"
            >
              Appeal as Class Representative
            </button>
          )}
        </div>

        {myPendingAppeal && !isRep && (
          <div className="p-3.5 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-500/40 text-xs text-violet-900 dark:text-violet-200">
            <span className="font-bold">Your Class Representative appeal is Pending review.</span>{' '}
            Once approved by the platform owner or an active Class Representative, your account automatically receives moderation privileges when you sign in.
          </div>
        )}

        {/* Pending Appeals Subsection */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Pending Class Rep Appeals ({pendingAppeals.length})
          </h3>
          {pendingAppeals.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              No pending appeals right now. Students who choose &ldquo;Class Representative&rdquo; on first sign-in appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingAppeals.map((appeal) => (
                <div
                  key={appeal.id}
                  className="p-4 rounded-xl bg-slate-50/90 dark:bg-[#0F1422] border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {appeal.applicant_name}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        ({appeal.applicant_email})
                      </span>
                    </p>
                    <p className="text-xs text-indigo-600 dark:text-cyan-400 font-medium">
                      {appeal.course} · Semester {appeal.semester}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      &ldquo;{appeal.reason}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!isRep}
                      onClick={() => void onReviewAppeal(appeal.id, 'Approved')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={!isRep}
                      onClick={() => void onReviewAppeal(appeal.id, 'Declined')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white whitespace-nowrap cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assign Someone Else Form */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Assign New Class Representative by Email
            </h3>
            {!isRep && (
              <button
                type="button"
                onClick={() => onSwitchRole('Class Representative')}
                className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                Enable Admin / Class Rep Access
              </button>
            )}
          </div>

          <form
            onSubmit={handleAssignSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
            noValidate
          >
            <div className="sm:col-span-4">
              <label
                htmlFor="assign-rep-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Full Name
              </label>
              <input
                id="assign-rep-name"
                type="text"
                value={newRepName}
                onChange={(e) => setNewRepName(e.target.value)}
                placeholder="e.g., Kabir Sharma"
                disabled={!isRep}
                className="w-full h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="assign-rep-email"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Email Address
              </label>
              <input
                id="assign-rep-email"
                type="email"
                value={newRepEmail}
                onChange={(e) => setNewRepEmail(e.target.value)}
                placeholder="kabir@university.edu"
                disabled={!isRep}
                className="w-full h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
              />
            </div>

            <div className="sm:col-span-4 flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="assign-rep-course"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Department
                </label>
                <select
                  id="assign-rep-course"
                  value={newRepCourse}
                  onChange={(e) => setNewRepCourse(e.target.value)}
                  disabled={!isRep}
                  className="w-full h-9 px-2.5 rounded-xl text-xs bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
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
                disabled={!isRep || assigning}
                data-testid="assign-rep-submit-btn"
                className="mt-5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] disabled:opacity-45 disabled:cursor-not-allowed text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Assign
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
        </div>

        {/* Active Class Representatives List */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Class Representatives ({assignedClassReps.length})
          </h3>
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
                      disabled={!isRep}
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
        </div>
      </SectionFrame>

      {/* 2. Role & Permissions Switcher */}
      <SectionFrame accent="indigo-cyan" className="p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <SettingsVisual kind="role" />
          <div>
            <InteractiveHeading
              as="h2"
              accent="indigo-cyan"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Workspace Role &amp; Moderation Access
            </InteractiveHeading>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Switch between Student Contributor and Class Representative perspectives to test uploading, bookmarking, and moderation workflows.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => onSwitchRole('Student Contributor')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              userRole === 'Student Contributor'
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 dark:border-cyan-400'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <UserCheck className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              Student Contributor
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Browse verified notes, submit new course packets, add custom subjects, manage bookmarks, and report syllabus errors.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSwitchRole('Class Representative')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              userRole === 'Class Representative'
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 dark:border-cyan-400'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              Class Representative
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Review pending student submissions, approve Class Rep appeals, assign new reps, and resolve flagged reports in real time.
            </p>
          </button>
        </div>
      </SectionFrame>

      {/* 3. Account & Returning-User Persistence */}
      <SectionFrame accent="sky-indigo" className="p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <SettingsVisual kind="cloud" />
          <div>
            <InteractiveHeading
              as="h2"
              accent="sky-indigo"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Account Profile &amp; Returning-User Persistence
            </InteractiveHeading>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isCloudSignedIn
                ? `Signed in via Google as ${userName} (${userEmail}) · ${userCourse}, Semester ${userSemester}. Previous notes, bookmarks, and profile sync automatically from Firebase Firestore.`
                : isCampusSignedIn
                ? `Signed in with Campus Account as ${userName} (${userEmail}) · ${userCourse}, Semester ${userSemester}. Logging out and signing back in with this email restores all your previous data.`
                : 'Sign in with Google or your Campus Email to save your profile, notes, bookmarks, and custom subjects across sessions.'}
            </p>
          </div>
        </div>

        {restoredSummaryText && (
          <div className="p-3 rounded-xl bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-500/35 text-xs font-medium text-sky-900 dark:text-sky-200">
            {restoredSummaryText}
          </div>
        )}

        {authNotice && (
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            {authNotice}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSignInModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            {isCloudSignedIn || isCampusSignedIn
              ? 'Switch Account / Test Sign-In'
              : 'Sign In (Campus or Google)'}
          </button>

          {!isCloudSignedIn ? (
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white cursor-pointer"
            >
              Sign in with Google
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoogleSignOut}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </SectionFrame>

      {/* 4. Appearance Theme */}
      <SectionFrame accent="violet-magenta" className="p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <SettingsVisual kind="theme" />
          <div>
            <InteractiveHeading
              as="h2"
              accent="violet-magenta"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Dual-Theme Appearance
            </InteractiveHeading>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Toggle between Crisp Lavender Light Mode and Midnight Glassmorphic Dark Mode.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onSetTheme('light')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
              theme === 'light'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Sun className="w-4 h-4" />
            Light Mode
          </button>
          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'border-cyan-400 bg-indigo-950/70 text-cyan-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Moon className="w-4 h-4" />
            Dark Mode
          </button>
        </div>
      </SectionFrame>
    </div>
  );
};

interface HelpGuidelinesModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpGuidelinesModal: React.FC<HelpGuidelinesModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/30 shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2
            id="help-modal-title"
            className="text-base font-bold text-slate-900 dark:text-white"
          >
            NoteVault Academic &amp; Security Guidelines
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              1. Magic-Byte Upload Verification
            </h3>
            <p className="text-xs mt-1">
              Only genuine <span className="nv-tabular">.pdf</span>,{' '}
              <span className="nv-tabular">.docx</span>, and{' '}
              <span className="nv-tabular">.pptx</span> files are accepted. Every upload is inspected for binary header signatures on both client and server so renamed executables are immediately blocked.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              2. Class Representative Appeals &amp; Moderation
            </h3>
            <p className="text-xs mt-1">
              First-time users can join as Student Contributors or submit a Class Representative appeal. Platform owners and approved Class Representatives review appeals, assign new reps by email, and approve pending notes in the Review Queue.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              3. Custom Subjects &amp; Returning User Sync
            </h3>
            <p className="text-xs mt-1">
              Students can add new subjects to the shared catalog anytime from Upload Notes or Browse Notes. Signing back in with the same account automatically restores previous uploads, bookmarks, and profile preferences.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
