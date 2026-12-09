import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookPlus,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Grid2X2,
  List,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { AnalyticsSection } from './AnalyticsSection';
import type {
  BookmarkRecord,
  CustomSubjectRecord,
  FilterState,
  NoteRecord,
  NoteStatus,
  ReportRecord,
} from '../types/notes';
import {
  buildSemesterActivitySeries,
  buildStatusDistribution,
  computeDashboardKpis,
  filterNotes,
} from '../utils/analytics';
import { COURSES } from '../data/seedData';
import { InteractiveHeading, SectionFrame } from './SectionFrame';
import {
  KpiApprovedVisual,
  KpiBookmarksVisual,
  KpiPendingVisual,
  KpiSubjectsVisual,
  NotesArchiveVisual,
  SubjectVisualIllustration,
} from './SectionVisuals';
import { resolveSubjectVisual } from '../utils/sectionThemes';

interface BrowseNotesViewProps {
  notes: NoteRecord[];
  bookmarks: BookmarkRecord[];
  reports: ReportRecord[];
  customSubjects: CustomSubjectRecord[];
  currentUserId: string;
  filters: FilterState;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onViewNote: (noteId: string) => void;
  onToggleBookmark: (noteId: string) => void;
  onDownloadNote: (note: NoteRecord) => void;
  onNavigateLibrary: () => void;
  onNavigateReview: () => void;
  onNavigateUpload: () => void;
  onOpenAddSubject: () => void;
  theme: 'light' | 'dark';
}

export function StatusIndicator({ status }: { status: NoteStatus }) {
  if (status === 'Approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Approved
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      Rejected
    </span>
  );
}

export const BrowseNotesView: React.FC<BrowseNotesViewProps> = ({
  notes,
  bookmarks,
  reports,
  customSubjects,
  currentUserId,
  filters,
  onUpdateFilters,
  onResetFilters,
  onViewNote,
  onToggleBookmark,
  onDownloadNote,
  onNavigateLibrary,
  onNavigateReview,
  onNavigateUpload,
  onOpenAddSubject,
  theme,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const kpis = useMemo(
    () => computeDashboardKpis(notes, bookmarks, reports, currentUserId),
    [notes, bookmarks, reports, currentUserId]
  );

  const semesterSeries = useMemo(() => buildSemesterActivitySeries(notes), [notes]);
  const statusDist = useMemo(
    () => buildStatusDistribution(notes, reports),
    [notes, reports]
  );

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const note of notes) {
      if (filters.course === 'All' || note.course === filters.course) {
        set.add(note.subject);
      }
    }
    for (const cs of customSubjects) {
      if (
        filters.course === 'All' ||
        cs.course === 'All Courses' ||
        cs.course === filters.course
      ) {
        set.add(cs.name);
      }
    }
    return Array.from(set).sort();
  }, [notes, customSubjects, filters.course]);

  const filteredNotes = useMemo(() => filterNotes(notes, filters), [notes, filters]);

  const bookmarkedIds = useMemo(
    () =>
      new Set(
        bookmarks.filter((b) => b.user_id === currentUserId).map((b) => b.note_id)
      ),
    [bookmarks, currentUserId]
  );

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.course !== 'All' ||
    filters.semester !== 'All' ||
    filters.subject !== 'All' ||
    filters.unit !== 'All' ||
    filters.status !== 'All';

  return (
    <div className="space-y-6">
      {/* Mobile Search + Upload Bar (shown < md) */}
      <div className="md:hidden flex items-center gap-2">
        <label className="sr-only" htmlFor="mobile-search-input">
          Search notes
        </label>
        <input
          id="mobile-search-input"
          type="search"
          value={filters.search}
          onChange={(e) => onUpdateFilters({ search: e.target.value })}
          placeholder="Search notes, subjects, units..."
          className="flex-1 min-w-0 h-11 px-3.5 rounded-xl text-sm bg-white dark:bg-[#131826] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        />
        <button
          type="button"
          onClick={onNavigateUpload}
          className="h-11 px-3.5 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          Upload
        </button>
      </div>

      {/* 1. Top KPI Summary Row (4 Cards) */}
      <section aria-label="Repository summary metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Highlight KPI Card */}
        <SectionFrame
          as="div"
          variant="highlight"
          accent="indigo-cyan"
          data-testid="kpi-card-approved"
          className="p-5 text-white flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-indigo-100 tracking-tight">
                Total Approved Notes
              </p>
              <p className="text-[11px] text-indigo-100/80 mt-0.5">
                Peer-verified study packets
              </p>
            </div>
            <KpiApprovedVisual />
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-2">
            <p className="text-3xl font-bold nv-tabular nv-interactive-metric tracking-tight" data-testid="kpi-approved-count">
              {kpis.approvedNotes}
            </p>
            <span className="text-xs font-medium text-indigo-100 nv-tabular">
              {kpis.approvedSharePct}% of {notes.length} total
            </span>
          </div>
        </SectionFrame>

        {/* My Bookmarks KPI */}
        <SectionFrame
          as="div"
          accent="violet-magenta"
          data-testid="kpi-card-bookmarks"
          className="p-0"
        >
          <button
            type="button"
            onClick={onNavigateLibrary}
            className="w-full h-full p-5 text-left flex flex-col justify-between cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-violet-600 dark:group-hover:text-fuchsia-300 transition-colors">
                  My Bookmarks
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Personal exam shelf
                </p>
              </div>
              <KpiBookmarksVisual />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-2">
              <p className="text-3xl font-bold nv-tabular nv-interactive-metric text-slate-900 dark:text-white" data-testid="kpi-bookmarks-count">
                {kpis.myBookmarks}
              </p>
              <span className="text-xs font-semibold text-indigo-600 dark:text-fuchsia-300 nv-interactive-link">
                Saved in Library
              </span>
            </div>
          </button>
        </SectionFrame>

        {/* Pending Review KPI */}
        <SectionFrame
          as="div"
          accent="amber-rose"
          data-testid="kpi-card-pending"
          className="p-0"
        >
          <button
            type="button"
            onClick={onNavigateReview}
            className="w-full h-full p-5 text-left flex flex-col justify-between cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors">
                  Pending Review
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Class Rep moderation
                </p>
              </div>
              <KpiPendingVisual />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-2">
              <p className="text-3xl font-bold nv-tabular nv-interactive-metric text-slate-900 dark:text-white" data-testid="kpi-pending-count">
                {kpis.pendingReview}
              </p>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 nv-tabular">
                {kpis.openReports} open reports
              </span>
            </div>
          </button>
        </SectionFrame>

        {/* Active Subjects & Semesters KPI */}
        <SectionFrame
          as="div"
          accent="sky-indigo"
          data-testid="kpi-card-subjects"
          className="p-5 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-cyan-300 transition-colors">
                Active Subjects
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Engineering syllabus map
              </p>
            </div>
            <KpiSubjectsVisual />
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-2">
            <p className="text-3xl font-bold nv-tabular nv-interactive-metric text-slate-900 dark:text-white">
              {kpis.activeSubjects}
            </p>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 nv-tabular">
              Across {kpis.activeSemesters} Semesters
            </span>
          </div>
        </SectionFrame>
      </section>

      {/* 2. Interactive Analytics & Repository Status Section */}
      <AnalyticsSection
        semesterSeries={semesterSeries}
        statusDist={statusDist}
        totalNotes={notes.length}
        activeSemesterFilter={filters.semester}
        activeStatusFilter={filters.status}
        onSelectSemesterFilter={(semester) => onUpdateFilters({ semester })}
        onSelectStatusFilter={(status) => onUpdateFilters({ status })}
        onNavigateReview={onNavigateReview}
        theme={theme}
      />

      {/* 3. Filterable Notes Repository */}
      <SectionFrame
        as="section"
        accent="emerald-cyan"
        aria-label="Course notes repository"
        data-testid="section-notes-repository"
        className="overflow-hidden"
      >
        {/* Filter Toolbar */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <NotesArchiveVisual />
              <div>
                <InteractiveHeading
                  as="h2"
                  accent="emerald-cyan"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  University Study Notes
                </InteractiveHeading>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 nv-tabular">
                  Showing {filteredNotes.length} of {notes.length} documents
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="browse-add-subject-btn"
                onClick={onOpenAddSubject}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-indigo-200 dark:border-cyan-500/40 text-indigo-700 dark:text-cyan-300 hover:bg-indigo-50 dark:hover:bg-cyan-950/30 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookPlus className="w-3.5 h-3.5" />
                Add Subject
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Filters
                </button>
              )}

              <div
                className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90"
                role="group"
                aria-label="Layout view mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-pressed={viewMode === 'table'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-[#131826] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-pressed={viewMode === 'grid'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-[#131826] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Grid2X2 className="w-3.5 h-3.5" />
                  Grid
                </button>
              </div>
            </div>
          </div>

          {/* Filter Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label
                htmlFor="filter-course"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Course
              </label>
              <select
                id="filter-course"
                value={filters.course}
                onChange={(e) =>
                  onUpdateFilters({ course: e.target.value, subject: 'All' })
                }
                className="w-full h-9 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="All">All Courses</option>
                {COURSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-semester"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Semester
              </label>
              <select
                id="filter-semester"
                value={filters.semester}
                onChange={(e) => onUpdateFilters({ semester: e.target.value })}
                className="w-full h-9 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="All">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-subject"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Subject
              </label>
              <select
                id="filter-subject"
                value={filters.subject}
                onChange={(e) => onUpdateFilters({ subject: e.target.value })}
                className="w-full h-9 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="All">All Subjects</option>
                {availableSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-unit"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Unit
              </label>
              <select
                id="filter-unit"
                value={filters.unit}
                onChange={(e) => onUpdateFilters({ unit: e.target.value })}
                className="w-full h-9 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="All">All Units</option>
                {[1, 2, 3, 4, 5].map((u) => (
                  <option key={u} value={String(u)}>
                    Unit {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-status"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Status
              </label>
              <select
                id="filter-status"
                value={filters.status}
                onChange={(e) => onUpdateFilters({ status: e.target.value })}
                className="w-full h-9 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="All">All Statuses</option>
                <option value="Approved">Approved</option>
                <option value="Pending">Pending</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredNotes.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <AlertCircle className="w-9 h-9 text-slate-400 mx-auto" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              No matching notes found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Try broadening your semester, subject, or keyword filters to explore other verified university notes.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        ) : viewMode === 'table' ? (
          /* Table Mode */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                  <th className="py-3.5 pl-5 pr-3">Note Title</th>
                  <th className="py-3.5 px-3">Subject &amp; Scope</th>
                  <th className="py-3.5 px-3">Uploader</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {filteredNotes.map((note) => {
                  const isBookmarked = bookmarkedIds.has(note.id);
                  return (
                    <tr
                      key={note.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 max-w-xs">
                        <button
                          type="button"
                          onClick={() => onViewNote(note.id)}
                          className="text-left group/row cursor-pointer"
                        >
                          <p className="font-semibold text-slate-900 dark:text-slate-100 group-hover/row:text-indigo-600 dark:group-hover/row:text-cyan-400 nv-interactive-link line-clamp-1">
                            {note.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {note.file_type.toUpperCase()} ·{' '}
                            <span className="nv-tabular">
                              {(note.file_size_kb / 1024).toFixed(2)} MB
                            </span>
                          </p>
                        </button>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                          {note.subject}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 nv-tabular">
                          Sem {note.semester} · Unit {note.unit} · {note.course}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {note.uploader_name}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusIndicator status={note.status} />
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewNote(note.id)}
                            aria-label={`View details for ${note.title}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 dark:text-cyan-300 bg-indigo-50/80 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadNote(note)}
                            aria-label={`Download ${note.title}`}
                            title="Download note"
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(note.id)}
                            aria-label={
                              isBookmarked
                                ? `Remove bookmark for ${note.title}`
                                : `Bookmark ${note.title}`
                            }
                            aria-pressed={isBookmarked}
                            title={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              isBookmarked
                                ? 'text-indigo-600 dark:text-cyan-400 bg-indigo-50 dark:bg-cyan-500/15'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                            />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid Mode */
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredNotes.map((note) => {
              const isBookmarked = bookmarkedIds.has(note.id);
              const subjectVisual = resolveSubjectVisual(note.subject);
              return (
                <SectionFrame
                  as="article"
                  key={note.id}
                  accent={subjectVisual.accent}
                  className="p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <SubjectVisualIllustration subject={note.subject} compact />
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="nv-tabular font-medium">
                        Sem {note.semester} · Unit {note.unit} · {note.file_type.toUpperCase()}
                      </span>
                      <StatusIndicator status={note.status} />
                    </div>
                    <h3 className="text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                      <button
                        type="button"
                        onClick={() => onViewNote(note.id)}
                        className="text-left hover:text-indigo-600 dark:hover:text-cyan-400 nv-interactive-link cursor-pointer"
                      >
                        {note.title}
                      </button>
                    </h3>
                    <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                      {note.subject}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {note.summary_preview}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{note.uploader_name}</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onViewNote(note.id)}
                        aria-label={`View details for ${note.title}`}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 dark:text-cyan-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadNote(note)}
                        aria-label={`Download ${note.title}`}
                        className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(note.id)}
                        aria-label={
                          isBookmarked
                            ? `Remove bookmark for ${note.title}`
                            : `Bookmark ${note.title}`
                        }
                        aria-pressed={isBookmarked}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          isBookmarked
                            ? 'text-indigo-600 dark:text-cyan-400'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                        />
                      </button>
                    </div>
                  </div>
                </SectionFrame>
              );
            })}
          </div>
        )}
      </SectionFrame>
    </div>
  );
};
