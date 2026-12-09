import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Calendar,
  Crown,
  GraduationCap,
  Hash,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Pencil,
  Settings,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import type { NavSection, UserRole } from '../types/notes';
import { formatDobDisplay, getInitials } from '../utils/profileLogic';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  pendingCount: number;
  bookmarkCount: number;
  userRole: UserRole;
  userName: string;
  userEmail: string;
  userAvatar: string;
  userCourse: string;
  userSemester: number;
  userDob?: string;
  userRollNumber?: string;
  userBio?: string;
  onOpenEditProfile: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenHelp: () => void;
  onLogout: () => void;
  isCloudSignedIn: boolean;
  isOwner: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  pendingCount,
  bookmarkCount,
  userRole,
  userName,
  userEmail,
  userAvatar,
  userCourse,
  userSemester,
  userDob,
  userRollNumber,
  userBio,
  onOpenEditProfile,
  mobileOpen,
  onCloseMobile,
  onOpenHelp,
  onLogout,
  isCloudSignedIn,
  isOwner,
}) => {
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [userAvatar]);

  const formattedDob = formatDobDisplay(userDob);
  const initials = getInitials(userName);

  const navItems: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'browse', label: 'Browse Notes', icon: LayoutDashboard },
    { id: 'upload', label: 'Upload Notes', icon: UploadCloud },
    {
      id: 'library',
      label: 'My Library',
      icon: Bookmark,
      count: bookmarkCount > 0 ? bookmarkCount : undefined,
    },
    {
      id: 'review',
      label: 'Review Queue',
      icon: ShieldCheck,
      count: pendingCount > 0 ? pendingCount : undefined,
    },
    ...(isOwner
      ? [
          {
            id: 'admin' as NavSection,
            label: 'Admin Panel',
            icon: Crown,
          },
        ]
      : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const handleEditProfileClick = () => {
    onOpenEditProfile();
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white/95 dark:bg-[#0F1422]/95 border-r border-slate-200/90 dark:border-indigo-500/20 backdrop-blur-xl">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-6 h-[72px] border-b border-slate-100 dark:border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('browse')}
          className="flex items-center gap-3 text-left group cursor-pointer"
          aria-label="NoteVault Home"
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 dark:from-indigo-500 dark:to-cyan-500 flex items-center justify-center text-white shadow-sm shrink-0">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 4.5C5 3.67 5.67 3 6.5 3H15L19 7V19.5C19 20.33 18.33 21 17.5 21H6.5C5.67 21 5 20.33 5 19.5V4.5Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M14.5 3V7.5H19"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 12H15.5M8.5 15.5H13"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="text-[19px] font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            NoteVault
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Profile + Primary Navigation */}
      <div className="flex-1 px-4 py-4 overflow-y-auto">
        {/* Sidebar Profile Details Section */}
        <section
          aria-label="Profile details"
          data-testid="sidebar-profile-card"
          className="pb-4 mb-4 border-b border-slate-100 dark:border-slate-800/80 px-1.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Profile Details
            </span>
            <button
              type="button"
              onClick={handleEditProfileClick}
              data-testid="sidebar-edit-profile-btn"
              aria-label="Edit profile details"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-indigo-600 dark:text-cyan-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="w-3 h-3 shrink-0" />
              <span>Edit</span>
            </button>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            {!avatarError && userAvatar ? (
              <img
                src={userAvatar}
                alt={userName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                data-testid="sidebar-profile-avatar"
                className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-indigo-500/30 shrink-0"
              />
            ) : (
              <span
                data-testid="sidebar-profile-initials"
                className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 dark:from-indigo-500 dark:to-cyan-500 text-white text-sm font-bold flex items-center justify-center shrink-0"
              >
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p
                data-testid="sidebar-profile-name"
                className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate"
              >
                {userName}
              </p>
              <p className="text-[11px] font-semibold text-indigo-600 dark:text-cyan-400 truncate">
                {userRole}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {userEmail}
              </p>
            </div>
          </div>

          <dl className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2 min-w-0">
              <GraduationCap className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
              <dd className="truncate">
                {userCourse} · <span className="nv-tabular font-medium">Sem {userSemester}</span>
              </dd>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
              <dd data-testid="sidebar-profile-dob" className="truncate">
                {formattedDob ? (
                  <span>
                    DOB:{' '}
                    <span className="font-medium text-slate-800 dark:text-slate-200 nv-tabular">
                      {formattedDob.formatted}
                    </span>{' '}
                    <span className="text-slate-400 dark:text-slate-500 nv-tabular">
                      ({formattedDob.age}y)
                    </span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleEditProfileClick}
                    className="text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-cyan-400 underline underline-offset-2 cursor-pointer"
                  >
                    Add date of birth
                  </button>
                )}
              </dd>
            </div>

            {userRollNumber && (
              <div className="flex items-center gap-2 min-w-0">
                <Hash className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                <dd data-testid="sidebar-profile-roll" className="truncate nv-tabular">
                  ID: <span className="font-medium text-slate-800 dark:text-slate-200">{userRollNumber}</span>
                </dd>
              </div>
            )}
          </dl>

          {userBio && (
            <p
              data-testid="sidebar-profile-bio"
              className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2"
            >
              {userBio}
            </p>
          )}

          <button
            type="button"
            onClick={handleEditProfileClick}
            className="w-full h-8.5 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-indigo-500/30 bg-slate-50/90 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 dark:hover:bg-indigo-950/50 dark:hover:text-cyan-300 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>Edit Profile Details</span>
          </button>
        </section>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeSection === item.id ||
              (activeSection === 'details' && item.id === 'browse');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#5E5CE6] text-white shadow-sm dark:bg-gradient-to-r dark:from-indigo-600 dark:to-violet-600 dark:shadow-[0_0_20px_rgba(99,102,241,0.4)]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-400 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`text-xs nv-tabular font-semibold ${
                      isActive
                        ? 'text-indigo-100'
                        : 'text-slate-400 dark:text-cyan-300/90'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utility Links */}
      <div className="px-4 py-4 border-t border-slate-100 dark:border-slate-800/80 space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenHelp();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
        >
          <HelpCircle className="w-[18px] h-[18px] text-slate-400 shrink-0" />
          <span>Help &amp; Guidelines</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onLogout();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-[18px] h-[18px] text-slate-400 shrink-0" />
          <span>{isCloudSignedIn ? 'Logout' : 'Logout / Reset'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
