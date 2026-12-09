import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  GraduationCap,
  LogIn,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { COURSES } from '../data/seedData';
import type { UserRole } from '../types/notes';
import {
  isValidEmailFormat,
  validateClassRepAppealInput,
} from '../utils/workspaceLogic';

export interface SignInAccountSubmit {
  name: string;
  email: string;
}

export interface OnboardingSubmitPayload {
  displayName: string;
  email: string;
  course: string;
  semester: number;
  selectedRole: UserRole;
  appealReason: string;
}

interface OnboardingModalProps {
  open: boolean;
  mode: 'signin' | 'onboarding';
  initialName: string;
  initialEmail: string;
  initialCourse?: string;
  initialSemester?: number;
  canDismiss: boolean;
  authNotice?: string | null;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void> | void;
  onCampusSignIn: (payload: SignInAccountSubmit) => void;
  onCompleteOnboarding: (payload: OnboardingSubmitPayload) => Promise<void> | void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  mode,
  initialName,
  initialEmail,
  initialCourse = COURSES[0],
  initialSemester = 5,
  canDismiss,
  authNotice,
  onClose,
  onGoogleSignIn,
  onCampusSignIn,
  onCompleteOnboarding,
}) => {
  const [signInName, setSignInName] = useState(initialName);
  const [signInEmail, setSignInEmail] = useState(initialEmail);

  const [displayName, setDisplayName] = useState(initialName);
  const [course, setCourse] = useState(initialCourse);
  const [semester, setSemester] = useState<number>(initialSemester);
  const [selectedRole, setSelectedRole] = useState<UserRole>('Student Contributor');
  const [appealReason, setAppealReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSignInName(initialName);
    setSignInEmail(initialEmail);
    setDisplayName(initialName);
    setCourse(initialCourse);
    setSemester(initialSemester);
    setSelectedRole('Student Contributor');
    setAppealReason('');
  }, [open, mode, initialName, initialEmail, initialCourse, initialSemester]);

  if (!open) return null;

  const handleCampusSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = signInEmail.trim().toLowerCase();
    const cleanName = signInName.trim();
    if (!isValidEmailFormat(cleanEmail)) {
      setError('Please enter a valid student or faculty email address.');
      return;
    }
    const derivedName =
      cleanName.length >= 2
        ? cleanName
        : cleanEmail
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());

    onCampusSignIn({
      name: derivedName,
      email: cleanEmail,
    });
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (displayName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (selectedRole === 'Class Representative') {
      const appealErr = validateClassRepAppealInput({
        applicantName: displayName,
        applicantEmail: initialEmail,
        course,
        semester,
        reason: appealReason,
      });
      if (appealErr) {
        setError(appealErr);
        return;
      }
    }

    setSubmitting(true);
    try {
      await onCompleteOnboarding({
        displayName: displayName.trim(),
        email: initialEmail.trim().toLowerCase(),
        course,
        semester,
        selectedRole,
        appealReason: appealReason.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      data-testid="onboarding-modal"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/35 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 bg-gradient-to-r from-indigo-50/80 via-white to-cyan-50/60 dark:from-indigo-950/50 dark:via-[#131826] dark:to-cyan-950/30">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 dark:from-indigo-500 dark:to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              {mode === 'signin' ? (
                <LogIn className="w-5 h-5" />
              ) : (
                <GraduationCap className="w-5 h-5" />
              )}
            </span>
            <div>
              <h2
                id="onboarding-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                {mode === 'signin'
                  ? 'Sign In to NoteVault'
                  : 'Welcome to NoteVault — Choose Your Role'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {mode === 'signin'
                  ? 'Returning users automatically restore their previous notes, bookmarks, and profile. First-time users choose Student or appeal as Class Representative.'
                  : `First-time setup for ${initialEmail}. Tell us how you will participate on campus.`}
              </p>
            </div>
          </div>

          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        {mode === 'signin' ? (
          <div className="p-6 space-y-5">
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => void onGoogleSignIn()}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Continue with Google (Cloud Sync)
              </button>
              {authNotice && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  {authNotice}
                </p>
              )}
            </div>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
              <span className="px-3 text-xs font-medium text-slate-400 bg-white dark:bg-[#131826] whitespace-nowrap">
                Or sign in with Campus Email
              </span>
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            </div>

            <form onSubmit={handleCampusSignInSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="signin-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Campus / University Email
                </label>
                <input
                  id="signin-email"
                  type="email"
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="e.g., arjun.mehta@university.edu"
                  required
                  className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="signin-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Full Name (optional for returning users)
                </label>
                <input
                  id="signin-name"
                  type="text"
                  value={signInName}
                  onChange={(e) => setSignInName(e.target.value)}
                  placeholder="e.g., Arjun Mehta"
                  className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                {canDismiss && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        ) : (
          <form onSubmit={handleOnboardingSubmit} className="p-6 space-y-5" noValidate>
            {/* Role Choice Cards */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Select Your First-Time Role
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  data-testid="onboarding-role-student"
                  onClick={() => setSelectedRole('Student Contributor')}
                  aria-pressed={selectedRole === 'Student Contributor'}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedRole === 'Student Contributor'
                      ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50 dark:border-cyan-400 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                    <UserCheck className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
                    Student
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Instant access to browse notes, bookmark exam packets, add new subjects, and upload your study material.
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="onboarding-role-rep"
                  onClick={() => setSelectedRole('Class Representative')}
                  aria-pressed={selectedRole === 'Class Representative'}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedRole === 'Class Representative'
                      ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/50 dark:border-fuchsia-400 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                    <ShieldCheck className="w-4 h-4 text-violet-600 dark:text-fuchsia-400 shrink-0" />
                    Class Representative
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Submit a Class Representative appeal so the platform owner can review and grant note-approval access.
                  </p>
                </button>
              </div>
            </div>

            {/* Profile Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="onboarding-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  Display Name
                </label>
                <input
                  id="onboarding-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="onboarding-course"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  Course / Academic Level
                </label>
                <select
                  id="onboarding-course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {COURSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="onboarding-semester"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  Semester
                </label>
                <select
                  id="onboarding-semester"
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Appeal Justification (only when appealing as Class Rep) */}
            {selectedRole === 'Class Representative' && (
              <div className="p-4 rounded-xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-500/35 space-y-2">
                <label
                  htmlFor="onboarding-appeal-reason"
                  className="block text-xs font-bold text-violet-900 dark:text-violet-200"
                >
                  Class Representative Appeal Message
                </label>
                <p className="text-[11px] text-violet-800/80 dark:text-violet-300/80">
                  Your appeal will appear immediately in the Review Queue &amp; Class Rep Management panel for verification. Until approved, you start with Student access.
                </p>
                <textarea
                  id="onboarding-appeal-reason"
                  rows={3}
                  value={appealReason}
                  onChange={(e) => setAppealReason(e.target.value)}
                  placeholder="e.g., Elected Section-A Class Representative for Semester 5 CSE. Responsible for verifying lecture slides and exam notes with our faculty advisor."
                  required
                  className="w-full p-3 rounded-xl text-xs bg-white dark:bg-[#0F1422] border border-violet-200 dark:border-violet-700/80 text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                data-testid="onboarding-submit-btn"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] disabled:opacity-50 text-white transition-colors cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Saving Profile...'
                    : selectedRole === 'Class Representative'
                    ? 'Submit Class Rep Appeal & Enter'
                    : 'Complete Setup as Student'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
