import React from 'react';
import { resolveSubjectVisual, type SubjectVisualKind } from '../utils/sectionThemes';

interface VisualProps {
  className?: string;
}

/** Approved Notes KPI Visual: Verified lecture stack with glowing seal */
export const KpiApprovedVisual: React.FC<VisualProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={`nv-section-visual ${className}`}>
    <defs>
      <linearGradient id="visApprovedBg" x1="6" y1="6" x2="50" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.18" />
      </linearGradient>
    </defs>
    <rect x="6" y="14" width="32" height="36" rx="6" fill="url(#visApprovedBg)" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" className="nv-visual-float" />
    <rect x="13" y="8" width="32" height="36" rx="6" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
    <path d="M20 18H36M20 24H33M20 30H28" stroke="rgba(255,255,255,0.85)" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="40" cy="39" r="10" fill="#22d3ee" fillOpacity="0.25" stroke="#a5f3fc" strokeWidth="1.5" className="nv-visual-pulse" />
    <path d="M36.2 39.2L38.8 41.8L44.2 36.4" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** My Bookmarks KPI Visual: Open study folio with rising neon ribbon */
export const KpiBookmarksVisual: React.FC<VisualProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={`nv-section-visual ${className}`}>
    <defs>
      <linearGradient id="visBookRibbon" x1="28" y1="8" x2="40" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#ec4899" />
      </linearGradient>
    </defs>
    <path d="M8 16C8 13.8 9.8 12 12 12H25C27.2 12 29 13.8 29 16V44C29 42.3 27.7 41 26 41H12C9.8 41 8 39.2 8 37V16Z" className="fill-indigo-500/12 dark:fill-indigo-400/15 stroke-indigo-500/60 dark:stroke-indigo-300/70" strokeWidth="1.4" />
    <path d="M48 16C48 13.8 46.2 12 44 12H31C28.8 12 27 13.8 27 16V44C27 42.3 28.3 41 30 41H44C46.2 41 48 39.2 48 37V16Z" className="fill-violet-500/12 dark:fill-fuchsia-400/15 stroke-violet-500/60 dark:stroke-fuchsia-300/70" strokeWidth="1.4" />
    <path d="M13 21H22M13 27H21M13 33H19" className="stroke-indigo-600/65 dark:stroke-indigo-200/70" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M34 8H42V29L38 25.2L34 29V8Z" fill="url(#visBookRibbon)" className="nv-visual-float" />
  </svg>
);

/** Pending Review KPI Visual: Moderation sheet under inspection lens */
export const KpiPendingVisual: React.FC<VisualProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={`nv-section-visual ${className}`}>
    <rect x="9" y="10" width="28" height="36" rx="5" className="fill-amber-500/12 dark:fill-amber-400/12 stroke-amber-500/65 dark:stroke-amber-300/70" strokeWidth="1.4" />
    <path d="M15 19H30M15 25H26M15 31H23" className="stroke-amber-600/65 dark:stroke-amber-200/70" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="37" cy="34" r="9.5" className="fill-white/80 dark:fill-slate-900/90 stroke-rose-500 dark:stroke-amber-300 nv-visual-float" strokeWidth="2" />
    <path d="M44 41L49 46" className="stroke-rose-500 dark:stroke-amber-300" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M37 30.5V34.5L39.8 36.2" className="stroke-amber-600 dark:stroke-amber-300" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Active Subjects KPI Visual: Interconnected curriculum constellation */
export const KpiSubjectsVisual: React.FC<VisualProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={`nv-section-visual ${className}`}>
    <path d="M14 38L28 16L43 26L34 43L14 38Z" className="stroke-sky-500/55 dark:stroke-cyan-400/55" strokeWidth="1.4" strokeDasharray="3 2" />
    <path d="M28 16L34 43M14 38L43 26" className="stroke-indigo-500/45 dark:stroke-indigo-300/50" strokeWidth="1.2" />
    <circle cx="28" cy="16" r="5" className="fill-sky-500 dark:fill-cyan-400 nv-visual-pulse" />
    <circle cx="43" cy="26" r="4" className="fill-indigo-500 dark:fill-indigo-400" />
    <circle cx="34" cy="43" r="4.5" className="fill-cyan-500 dark:fill-sky-300" />
    <circle cx="14" cy="38" r="4" className="fill-violet-500 dark:fill-violet-400" />
    <circle cx="28" cy="16" r="9" className="stroke-sky-400/35 dark:stroke-cyan-400/40" strokeWidth="1.2" />
  </svg>
);

/** Notes Activity by Semester Visual: Rising semester bars & trend waveform */
export const ActivityChartVisual: React.FC<VisualProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
    <defs>
      <linearGradient id="visActBar" x1="0" y1="10" x2="0" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22d3ee" />
        <stop offset="100%" stopColor="#6366f1" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="40" height="40" rx="11" className="fill-indigo-50/90 dark:fill-indigo-950/60 stroke-indigo-200 dark:stroke-cyan-400/35" strokeWidth="1.2" />
    <rect x="11" y="25" width="5" height="12" rx="2" fill="url(#visActBar)" opacity="0.65" />
    <rect x="18.5" y="19" width="5" height="18" rx="2" fill="url(#visActBar)" opacity="0.82" />
    <rect x="26" y="22" width="5" height="15" rx="2" fill="url(#visActBar)" opacity="0.72" />
    <rect x="33.5" y="13" width="5" height="24" rx="2" fill="url(#visActBar)" className="nv-visual-float" />
    <path d="M11 20L19 14L27 17L36 10" className="stroke-cyan-500 dark:stroke-cyan-300" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="36" cy="10" r="2.2" className="fill-cyan-500 dark:fill-cyan-300" />
  </svg>
);

/** Repository Status Visual: Vault shield dial & verification arcs */
export const RepositoryStatusVisual: React.FC<VisualProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
    <rect x="4" y="4" width="40" height="40" rx="11" className="fill-violet-50/90 dark:fill-violet-950/50 stroke-violet-200 dark:stroke-fuchsia-400/35" strokeWidth="1.2" />
    <circle cx="24" cy="24" r="13" className="stroke-indigo-500/30 dark:stroke-cyan-400/30" strokeWidth="2.5" strokeDasharray="5 3" />
    <path d="M24 11A13 13 0 0 1 37 24" className="stroke-indigo-600 dark:stroke-cyan-400" strokeWidth="3" strokeLinecap="round" />
    <path d="M37 24A13 13 0 0 1 24 37" className="stroke-fuchsia-500 dark:stroke-fuchsia-400" strokeWidth="3" strokeLinecap="round" />
    <path d="M24 16L31 19V24.5C31 28.6 27.9 31.8 24 33C20.1 31.8 17 28.6 17 24.5V19L24 16Z" className="fill-indigo-600/15 dark:fill-cyan-400/15 stroke-indigo-600 dark:stroke-cyan-300 nv-visual-float" strokeWidth="1.5" />
    <path d="M21.3 24.4L23.2 26.3L27.1 22.4" className="stroke-indigo-600 dark:stroke-cyan-300" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** University Study Notes Archive Visual: Indexed syllabus folders & search lens */
export const NotesArchiveVisual: React.FC<VisualProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 52 52" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
    <rect x="4" y="4" width="44" height="44" rx="12" className="fill-sky-50/90 dark:fill-slate-900/80 stroke-sky-200 dark:stroke-cyan-400/35" strokeWidth="1.2" />
    <path d="M11 18C11 16.3 12.3 15 14 15H22L25 18H38C39.7 18 41 19.3 41 21V35C41 36.7 39.7 38 38 38H14C12.3 38 11 36.7 11 35V18Z" className="fill-indigo-500/12 dark:fill-indigo-500/20 stroke-indigo-500 dark:stroke-indigo-300" strokeWidth="1.5" />
    <rect x="16" y="12" width="18" height="10" rx="2.5" className="fill-white dark:fill-slate-800 stroke-cyan-500 dark:stroke-cyan-400 nv-visual-float" strokeWidth="1.3" />
    <path d="M19.5 16H30M19.5 19H27" className="stroke-cyan-600 dark:stroke-cyan-300" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="34" cy="31" r="5" className="fill-white dark:fill-slate-900 stroke-sky-500 dark:stroke-cyan-300" strokeWidth="1.7" />
    <path d="M37.8 34.8L41.5 38.5" className="stroke-sky-500 dark:stroke-cyan-300" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Upload Notes Magic-Byte Scanner Visual: Document + neon binary scan beam */
export const UploadScannerVisual: React.FC<VisualProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 60 60" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
    <defs>
      <linearGradient id="visScanBeam" x1="8" y1="30" x2="52" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.1" />
        <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#818cf8" stopOpacity="0.1" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="52" height="52" rx="14" className="fill-indigo-50/90 dark:fill-slate-900/80 stroke-indigo-200 dark:stroke-cyan-400/35" strokeWidth="1.2" />
    <path d="M18 14H34L42 22V46H18V14Z" className="fill-white dark:fill-slate-800/90 stroke-indigo-500 dark:stroke-indigo-300" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M34 14V22H42" className="stroke-indigo-500 dark:stroke-indigo-300" strokeWidth="1.5" strokeLinejoin="round" />
    <text x="22" y="29" className="fill-indigo-600 dark:fill-cyan-300" fontSize="6.5" fontFamily="monospace" fontWeight="700">25 50</text>
    <text x="22" y="38" className="fill-slate-500 dark:fill-slate-400" fontSize="6.5" fontFamily="monospace" fontWeight="600">44 46</text>
    <line x1="11" y1="32" x2="49" y2="32" stroke="url(#visScanBeam)" strokeWidth="2.5" strokeLinecap="round" className="nv-visual-scan" />
  </svg>
);

/** Library Shelf Visual: Curated books & glowing bookmark */
export const LibraryShelfVisual: React.FC<VisualProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 52 52" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
    <rect x="4" y="4" width="44" height="44" rx="12" className="fill-violet-50/90 dark:fill-slate-900/80 stroke-violet-200 dark:stroke-violet-400/35" strokeWidth="1.2" />
    <rect x="11" y="15" width="7" height="23" rx="2" className="fill-indigo-500/20 stroke-indigo-500 dark:stroke-indigo-300" strokeWidth="1.4" />
    <rect x="20" y="12" width="8" height="26" rx="2" className="fill-cyan-500/20 stroke-cyan-600 dark:stroke-cyan-300 nv-visual-float" strokeWidth="1.4" />
    <rect x="30" y="17" width="8" height="21" rx="2" transform="rotate(-7 30 17)" className="fill-fuchsia-500/20 stroke-fuchsia-500 dark:stroke-fuchsia-300" strokeWidth="1.4" />
    <line x1="9" y1="40" x2="43" y2="40" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Moderation Queue Visual: Approval Seal or Report Flag Beacon */
export const ReviewModerationVisual: React.FC<VisualProps & { mode: 'pending' | 'reported' }> = ({
  mode,
  className = 'w-12 h-12',
}) =>
  mode === 'pending' ? (
    <svg viewBox="0 0 52 52" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
      <rect x="4" y="4" width="44" height="44" rx="12" className="fill-emerald-50/90 dark:fill-slate-900/80 stroke-emerald-200 dark:stroke-emerald-400/35" strokeWidth="1.2" />
      <path d="M26 11L38 16V25C38 32.5 32.8 38.2 26 40.5C19.2 38.2 14 32.5 14 25V16L26 11Z" className="fill-emerald-500/15 stroke-emerald-600 dark:stroke-emerald-300 nv-visual-float" strokeWidth="1.6" />
      <path d="M21 25.5L24.5 29L31.5 22" className="stroke-emerald-600 dark:stroke-emerald-300" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 52 52" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
      <rect x="4" y="4" width="44" height="44" rx="12" className="fill-rose-50/90 dark:fill-slate-900/80 stroke-rose-200 dark:stroke-rose-400/35" strokeWidth="1.2" />
      <path d="M17 13V39" className="stroke-rose-600 dark:stroke-rose-300" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 15H36L32 21.5L36 28H17V15Z" className="fill-rose-500/20 stroke-rose-500 dark:stroke-rose-300 nv-visual-float" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="36" cy="36" r="4" className="fill-amber-400/30 stroke-amber-500 dark:stroke-amber-300" strokeWidth="1.5" />
    </svg>
  );

/** AI Study Helper Visual: Neural study node network */
export const AiStudyVisual: React.FC<VisualProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 52 52" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
    <rect x="4" y="4" width="44" height="44" rx="12" className="fill-indigo-50/90 dark:fill-slate-900/80 stroke-indigo-200 dark:stroke-cyan-400/35" strokeWidth="1.2" />
    <path d="M15 26H26M26 26L35 16M26 26L36 35M26 26L18 16M26 26L18 36" className="stroke-indigo-500/60 dark:stroke-cyan-400/60" strokeWidth="1.5" />
    <circle cx="26" cy="26" r="5" className="fill-indigo-600 dark:fill-cyan-400 nv-visual-pulse" />
    <circle cx="35" cy="16" r="3.2" className="fill-cyan-500 dark:fill-indigo-300" />
    <circle cx="36" cy="35" r="3.2" className="fill-fuchsia-500 dark:fill-fuchsia-300" />
    <circle cx="18" cy="16" r="3" className="fill-violet-500 dark:fill-violet-300" />
    <circle cx="18" cy="36" r="3" className="fill-sky-500 dark:fill-sky-300" />
    <circle cx="14" cy="26" r="2.6" className="fill-indigo-400" />
  </svg>
);

/** Settings Section Visuals: Role, Dual-Theme Prism, Cloud Sync */
export const SettingsVisual: React.FC<
  VisualProps & { kind: 'role' | 'theme' | 'cloud' }
> = ({ kind, className = 'w-11 h-11' }) => {
  if (kind === 'role') {
    return (
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
        <rect x="4" y="4" width="40" height="40" rx="11" className="fill-indigo-50/90 dark:fill-slate-900/80 stroke-indigo-200 dark:stroke-indigo-400/35" strokeWidth="1.2" />
        <circle cx="20" cy="19" r="5" className="fill-indigo-500/20 stroke-indigo-600 dark:stroke-cyan-300" strokeWidth="1.6" />
        <path d="M12 34C12 29.8 15.6 27 20 27C24.4 27 28 29.8 28 34" className="stroke-indigo-600 dark:stroke-cyan-300" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M32 15L38 17.5V22.5C38 26.2 35.4 29 32 30.2C28.6 29 26 26.2 26 22.5V17.5L32 15Z" className="fill-cyan-500/20 stroke-cyan-600 dark:stroke-cyan-300 nv-visual-float" strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === 'theme') {
    return (
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
        <rect x="4" y="4" width="40" height="40" rx="11" className="fill-violet-50/90 dark:fill-slate-900/80 stroke-violet-200 dark:stroke-fuchsia-400/35" strokeWidth="1.2" />
        <circle cx="24" cy="24" r="10" className="stroke-indigo-500 dark:stroke-cyan-300" strokeWidth="1.6" />
        <path d="M24 14A10 10 0 0 1 24 34V14Z" className="fill-indigo-600/80 dark:fill-cyan-400/80" />
        <circle cx="17" cy="17" r="2" className="fill-amber-400 nv-visual-pulse" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={`nv-section-visual shrink-0 ${className}`}>
      <rect x="4" y="4" width="40" height="40" rx="11" className="fill-sky-50/90 dark:fill-slate-900/80 stroke-sky-200 dark:stroke-cyan-400/35" strokeWidth="1.2" />
      <path d="M16 31H33C36 31 38 28.8 38 26C38 23.4 36.1 21.3 33.6 21C32.8 16.8 29.1 14 24.8 14C20.3 14 16.6 17.3 16 21.6C13.1 22.1 11 24.5 11 27.3C11 29.4 13.2 31 16 31Z" className="fill-sky-500/18 stroke-sky-600 dark:stroke-cyan-300 nv-visual-float" strokeWidth="1.6" />
      <path d="M24 21V28M21 25L24 28L27 25" className="stroke-indigo-600 dark:stroke-cyan-300" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/**
 * Subject-specific visual illustration for Note Cards & Note Details header.
 * Visually depicts the exact engineering discipline of the note!
 */
export const SubjectVisualIllustration: React.FC<{
  subject: string;
  compact?: boolean;
}> = ({ subject, compact = false }) => {
  const { kind, shortLabel } = resolveSubjectVisual(subject);

  const renderGraphic = (visualKind: SubjectVisualKind) => {
    switch (visualKind) {
      case 'algorithms':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M60 14L34 32M60 14L86 32M34 32L20 46M34 32L48 46M86 32L72 46M86 32L100 46" className="stroke-indigo-500/60 dark:stroke-cyan-400/60" strokeWidth="1.6" />
            <circle cx="60" cy="14" r="5.5" className="fill-indigo-600 dark:fill-cyan-400 nv-visual-pulse" />
            <circle cx="34" cy="32" r="4.5" className="fill-violet-500 dark:fill-indigo-400" />
            <circle cx="86" cy="32" r="4.5" className="fill-sky-500 dark:fill-sky-300" />
            <circle cx="20" cy="46" r="3.5" className="fill-indigo-400/80 dark:fill-cyan-300/80" />
            <circle cx="48" cy="46" r="3.5" className="fill-indigo-400/80 dark:fill-cyan-300/80" />
            <circle cx="72" cy="46" r="3.5" className="fill-violet-400/80 dark:fill-fuchsia-300/80" />
            <circle cx="100" cy="46" r="3.5" className="fill-sky-400/80 dark:fill-cyan-300/80" />
          </svg>
        );
      case 'os':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <circle cx="60" cy="28" r="21" className="stroke-violet-500/35 dark:stroke-fuchsia-400/35" strokeWidth="1.4" strokeDasharray="4 3" />
            <circle cx="60" cy="28" r="14" className="stroke-indigo-500/60 dark:stroke-violet-300/70" strokeWidth="1.6" />
            <rect x="53" y="21" width="14" height="14" rx="3" className="fill-violet-600/20 dark:fill-fuchsia-500/25 stroke-violet-600 dark:stroke-fuchsia-300 nv-visual-float" strokeWidth="1.6" />
            <path d="M30 28H46M74 28H90M60 7V14M60 42V49" className="stroke-indigo-500/50 dark:stroke-cyan-400/50" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );
      case 'networks':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M22 36L48 16L76 20L98 38L62 44L22 36Z" className="stroke-sky-500/55 dark:stroke-cyan-400/55" strokeWidth="1.4" />
            <path d="M48 16L62 44M22 36L76 20" className="stroke-indigo-500/45 dark:stroke-indigo-300/45" strokeWidth="1.2" strokeDasharray="3 2" />
            <circle cx="22" cy="36" r="4" className="fill-sky-500 dark:fill-cyan-400" />
            <circle cx="48" cy="16" r="4.5" className="fill-indigo-600 dark:fill-indigo-400 nv-visual-pulse" />
            <circle cx="76" cy="20" r="4" className="fill-cyan-500 dark:fill-sky-300" />
            <circle cx="98" cy="38" r="4" className="fill-violet-500 dark:fill-violet-300" />
            <circle cx="62" cy="44" r="3.5" className="fill-sky-400 dark:fill-cyan-300" />
          </svg>
        );
      case 'database':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <ellipse cx="60" cy="15" rx="22" ry="6.5" className="fill-emerald-500/18 stroke-emerald-600 dark:stroke-emerald-300" strokeWidth="1.5" />
            <path d="M38 15V28C38 31.6 47.8 34.5 60 34.5C72.2 34.5 82 31.6 82 28V15" className="stroke-emerald-600 dark:stroke-emerald-300" strokeWidth="1.5" />
            <path d="M38 28V41C38 44.6 47.8 47.5 60 47.5C72.2 47.5 82 44.6 82 41V28" className="stroke-cyan-600 dark:stroke-cyan-300" strokeWidth="1.5" />
            <path d="M46 24H74M46 37H74" className="stroke-emerald-500/45 dark:stroke-cyan-400/50" strokeWidth="1.3" strokeDasharray="3 3" />
          </svg>
        );
      case 'ai':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M26 16L60 12M26 16L60 28M26 40L60 28M26 40L60 44M60 12L94 28M60 28L94 28M60 44L94 28" className="stroke-amber-500/55 dark:stroke-rose-400/55" strokeWidth="1.4" />
            <circle cx="26" cy="16" r="4" className="fill-amber-500 dark:fill-amber-300" />
            <circle cx="26" cy="40" r="4" className="fill-rose-500 dark:fill-rose-300" />
            <circle cx="60" cy="12" r="4" className="fill-indigo-500 dark:fill-cyan-300" />
            <circle cx="60" cy="28" r="5" className="fill-rose-500 dark:fill-amber-300 nv-visual-pulse" />
            <circle cx="60" cy="44" r="4" className="fill-violet-500 dark:fill-fuchsia-300" />
            <circle cx="94" cy="28" r="5" className="fill-amber-500 dark:fill-rose-400" />
          </svg>
        );
      case 'math':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M18 44H102M26 10V48" className="stroke-slate-400/60 dark:stroke-slate-500/60" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M26 42C38 40 44 16 60 16C76 16 80 38 98 14" className="stroke-indigo-600 dark:stroke-cyan-400 nv-visual-float" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M44 44V26M60 44V16M76 44V28" className="stroke-indigo-400/45 dark:stroke-cyan-400/40" strokeWidth="1.4" strokeDasharray="2 2" />
            <circle cx="60" cy="16" r="3.5" className="fill-indigo-600 dark:fill-cyan-300" />
          </svg>
        );
      case 'electronics':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M14 20H34M14 36H34M72 28H106" className="stroke-amber-500/70 dark:stroke-amber-300/75" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M34 14H52C62 14 70 20 70 28C70 36 62 42 52 42H34V14Z" className="fill-amber-500/15 dark:fill-rose-500/20 stroke-amber-600 dark:stroke-amber-300 nv-visual-float" strokeWidth="1.7" />
            <circle cx="74" cy="28" r="3.2" className="fill-rose-500 dark:fill-rose-400" />
            <path d="M84 42V34H92V42H100V34H106" className="stroke-rose-500/70 dark:stroke-cyan-300/75" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'programming':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M40 16L24 28L40 40" className="stroke-sky-600 dark:stroke-cyan-300" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M80 16L96 28L80 40" className="stroke-indigo-600 dark:stroke-indigo-300" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M66 13L54 43" className="stroke-cyan-500 dark:stroke-cyan-400 nv-visual-float" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        );
      case 'design':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M22 28L44 12L66 28L44 44L22 28Z" className="fill-violet-500/15 stroke-violet-600 dark:stroke-violet-300" strokeWidth="1.6" />
            <path d="M54 28L76 12L98 28L76 44L54 28Z" className="fill-fuchsia-500/15 stroke-fuchsia-500 dark:stroke-fuchsia-300 nv-visual-float" strokeWidth="1.6" />
            <circle cx="60" cy="28" r="4" className="fill-indigo-600 dark:fill-cyan-300" />
          </svg>
        );
      case 'science':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <ellipse cx="60" cy="28" rx="30" ry="11" transform="rotate(-24 60 28)" className="stroke-emerald-500/65 dark:stroke-emerald-300/65" strokeWidth="1.5" />
            <ellipse cx="60" cy="28" rx="30" ry="11" transform="rotate(24 60 28)" className="stroke-cyan-500/65 dark:stroke-cyan-300/65" strokeWidth="1.5" />
            <circle cx="60" cy="28" r="5" className="fill-emerald-600 dark:fill-cyan-300 nv-visual-pulse" />
            <circle cx="86" cy="18" r="2.8" className="fill-cyan-500 dark:fill-emerald-300" />
            <circle cx="34" cy="38" r="2.8" className="fill-emerald-500 dark:fill-cyan-300" />
          </svg>
        );
      case 'commerce':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <rect x="24" y="32" width="12" height="14" rx="2.5" className="fill-amber-500/30 stroke-amber-600 dark:stroke-amber-300" strokeWidth="1.4" />
            <rect x="44" y="24" width="12" height="22" rx="2.5" className="fill-rose-500/25 stroke-rose-500 dark:stroke-rose-300" strokeWidth="1.4" />
            <rect x="64" y="16" width="12" height="30" rx="2.5" className="fill-amber-500/40 stroke-amber-600 dark:stroke-amber-300 nv-visual-float" strokeWidth="1.4" />
            <path d="M26 24L50 18L70 11L94 15" className="stroke-rose-500 dark:stroke-amber-300" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="94" cy="15" r="3" className="fill-rose-500 dark:fill-amber-300" />
          </svg>
        );
      case 'humanities':
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <path d="M28 15C28 13.3 29.3 12 31 12H56C58.2 12 60 13.8 60 16V44C60 42.3 58.7 41 57 41H31C29.3 41 28 39.7 28 38V15Z" className="fill-violet-500/15 stroke-violet-600 dark:stroke-violet-300" strokeWidth="1.5" />
            <path d="M92 15C92 13.3 90.7 12 89 12H64C61.8 12 60 13.8 60 16V44C60 42.3 61.3 41 63 41H89C90.7 41 92 39.7 92 38V15Z" className="fill-fuchsia-500/15 stroke-fuchsia-500 dark:stroke-fuchsia-300" strokeWidth="1.5" />
            <path d="M35 21H52M35 27H50M68 21H85M68 27H83M68 33H79" className="stroke-violet-600/65 dark:stroke-fuchsia-200/70" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );
      case 'systems':
      default:
        return (
          <svg viewBox="0 0 120 56" fill="none" aria-hidden="true" className="w-full h-full">
            <rect x="20" y="12" width="24" height="14" rx="3.5" className="fill-indigo-500/15 stroke-indigo-500 dark:stroke-cyan-300" strokeWidth="1.4" />
            <rect x="76" y="12" width="24" height="14" rx="3.5" className="fill-cyan-500/15 stroke-cyan-600 dark:stroke-indigo-300" strokeWidth="1.4" />
            <rect x="46" y="34" width="28" height="14" rx="3.5" className="fill-violet-500/18 stroke-violet-500 dark:stroke-fuchsia-300 nv-visual-float" strokeWidth="1.4" />
            <path d="M44 19H76M32 26V41H46M88 26V41H74" className="stroke-indigo-500/55 dark:stroke-cyan-400/55" strokeWidth="1.4" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`relative rounded-xl border border-slate-200/80 dark:border-slate-700/70 bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 dark:from-[#0C1222] dark:via-[#11192E] dark:to-[#0F172A] overflow-hidden flex items-center justify-between ${
        compact ? 'h-14 px-3' : 'h-20 px-4'
      }`}
    >
      <div className="min-w-0 pr-2">
        <span className="text-[11px] font-semibold text-indigo-600 dark:text-cyan-300 tracking-wide">
          {shortLabel}
        </span>
      </div>
      <div className={compact ? 'w-24 h-12 shrink-0' : 'w-32 h-16 shrink-0'}>
        {renderGraphic(kind)}
      </div>
    </div>
  );
};
