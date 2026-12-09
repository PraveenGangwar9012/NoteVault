import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  LogIn,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Upload,
  UserCheck,
} from 'lucide-react';
import type {
  ClassRepAppealRecord,
  NavSection,
  NoteRecord,
  ReportRecord,
  UserRole,
} from '../types/notes';

interface TopHeaderProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedSemester: string;
  onSemesterChange: (value: string) => void;
  onNavigateUpload: () => void;
  onNavigateReview: () => void;
  onSelectNote: (noteId: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  userAvatar: string;
  onSwitchRole: (role: UserRole) => void;
  onOpenMobileMenu: () => void;
  pendingNotes: NoteRecord[];
  openReports: ReportRecord[];
  pendingAppeals: ClassRepAppealRecord[];
  isCloudSignedIn: boolean;
  isCampusSignedIn: boolean;
  onGoogleSignIn: () => void;
  onOpenSignInModal: () => void;
  onOpenEditProfile: () => void;
}

const PAGE_TITLES: Record<NavSection, string> = {
  browse: 'Browse Notes',
  upload: 'Upload Notes',
  library: 'My Library',
  review: 'Review Queue',
  admin: 'Admin Panel',
  settings: 'Settings',
  details: 'Note Details',
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  selectedSemester,
  onSemesterChange,
  onNavigateUpload,
  onNavigateReview,
  onSelectNote,
  theme,
  onToggleTheme,
  userName,
  userEmail,
  userRole,
  userAvatar,
  onSwitchRole,
  onOpenMobileMenu,
  pendingNotes,
  openReports,
  pendingAppeals,
  isCloudSignedIn,
  isCampusSignedIn,
  onGoogleSignIn,
  onOpenSignInModal,
  onOpenEditProfile,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [userAvatar]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const alertCount =
    pendingNotes.length + openReports.length + pendingAppeals.length;
  const initials = userName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 h-[72px] bg-white/85 dark:bg-[#0D1220]/88 border-b border-slate-200/80 dark:border-indigo-500/20 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Trigger + Dynamic Page Title */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
          {PAGE_TITLES[activeSection]}
        </h1>
      </div>

      {/* Center: Global Search + Quick Semester Filter */}
      <div className="hidden md:flex items-center gap-3 flex-1 max-w-xl mx-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes by title, subject, or unit..."
            aria-label="Search notes by title, subject, or unit"
            className="w-full h-10 pl-10 pr-4 rounded-xl text-sm bg-slate-50 dark:bg-[#131826] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 dark:focus:border-cyan-400 transition-colors"
          />
        </div>

        <label className="sr-only" htmlFor="header-semester-filter">
          Filter by semester
        </label>
        <select
          id="header-semester-filter"
          value={selectedSemester}
          onChange={(e) => onSemesterChange(e.target.value)}
          aria-label="Filter by semester"
          className="h-10 px-3 rounded-xl text-sm font-medium bg-slate-50 dark:bg-[#131826] border border-slate-200 dark:border-slate-700/90 text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
        >
          <option value="All">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
            <option key={sem} value={String(sem)}>
              Semester {sem}
            </option>
          ))}
        </select>
      </div>

      {/* Right: Primary CTA, Theme Toggle, Notification Bell, User Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onNavigateUpload}
          className="hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-semibold text-white bg-[#5E5CE6] hover:bg-[#4F46E5] dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4 shrink-0" />
          <span>Upload Notes</span>
        </button>

        {/* Sign In shortcut when guest */}
        {!isCloudSignedIn && !isCampusSignedIn && (
          <button
            type="button"
            data-testid="header-signin-btn"
            onClick={onOpenSignInModal}
            className="hidden xl:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-indigo-500/40 bg-slate-50 dark:bg-[#131826] text-slate-800 dark:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span>Sign In</span>
          </button>
        )}

        {/* Light / Dark Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-[#131826] text-slate-700 dark:text-cyan-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-[18px] h-[18px]" />
          ) : (
            <Moon className="w-[18px] h-[18px]" />
          )}
        </button>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={`Notifications (${alertCount} items)`}
            aria-expanded={notifOpen}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-[#131826] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <Bell className="w-[18px] h-[18px]" />
            {alertCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-[10px] font-bold nv-tabular flex items-center justify-center">
                {alertCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/30 shadow-xl p-4 z-40">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Moderation Alerts
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigateReview();
                  }}
                  className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  Open Queue
                </button>
              </div>
              <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto">
                {pendingAppeals.slice(0, 2).map((appeal) => (
                  <button
                    key={appeal.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigateReview();
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-violet-700 dark:text-fuchsia-300">
                      Class Rep Appeal · {appeal.course}
                    </p>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-1 mt-0.5">
                      {appeal.applicant_name} ({appeal.applicant_email})
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {appeal.reason}
                    </p>
                  </button>
                ))}
                {pendingNotes.slice(0, 3).map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onSelectNote(note.id);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      Pending Approval · Sem {note.semester}
                    </p>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-1 mt-0.5">
                      {note.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Uploaded by {note.uploader_name}
                    </p>
                  </button>
                ))}
                {openReports.slice(0, 2).map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigateReview();
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                      Open Report · Flagged by {rep.reporter_name}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                      {rep.reason}
                    </p>
                  </button>
                ))}
                {alertCount === 0 && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                    All submissions, appeals, and reports are up to date.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile & Role Switcher Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label="Open account and role menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-[#131826] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            {!avatarError && userAvatar ? (
              <img
                src={userAvatar}
                alt={userName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-8 h-8 rounded-lg object-cover shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <div className="hidden xl:block text-left leading-tight">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 max-w-[128px] truncate">
                {userName}
              </p>
              <p className="text-[11px] font-medium text-indigo-600 dark:text-cyan-400 whitespace-nowrap">
                {userRole}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/30 shadow-xl p-4 z-40 space-y-3">
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {userEmail}
                </p>
                <p className="text-xs font-medium text-indigo-600 dark:text-cyan-400 mt-1">
                  {userRole} ·{' '}
                  {isCloudSignedIn
                    ? 'Google Cloud Sync'
                    : isCampusSignedIn
                    ? 'Campus Account'
                    : 'Guest Workspace'}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Switch Active Role
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSwitchRole('Student Contributor');
                    setProfileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    userRole === 'Student Contributor'
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4" />
                    Student Contributor
                  </span>
                  {userRole === 'Student Contributor' && <span>Active</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSwitchRole('Class Representative');
                    setProfileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    userRole === 'Class Representative'
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    Class Representative
                  </span>
                  {userRole === 'Class Representative' && <span>Active</span>}
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onOpenEditProfile();
                  }}
                  className="w-full py-2 px-3 rounded-xl text-xs font-semibold border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-700 dark:text-cyan-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors cursor-pointer"
                >
                  Edit Profile Details
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onOpenSignInModal();
                  }}
                  className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {isCloudSignedIn || isCampusSignedIn
                    ? 'Switch Account / Sign In'
                    : 'Sign In (First-Time or Returning)'}
                </button>

                {!isCloudSignedIn && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onGoogleSignIn();
                    }}
                    className="w-full py-2 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Continue with Google
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
