import React, { useState } from 'react';
import {
  Bookmark,
  Download,
  Eye,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { BookmarkRecord, NoteRecord } from '../types/notes';
import { StatusIndicator } from './BrowseNotesView';
import { InteractiveHeading, SectionFrame } from './SectionFrame';
import { LibraryShelfVisual, NotesArchiveVisual } from './SectionVisuals';

interface MyLibraryViewProps {
  notes: NoteRecord[];
  bookmarks: BookmarkRecord[];
  currentUserId: string;
  onViewNote: (noteId: string) => void;
  onToggleBookmark: (noteId: string) => void;
  onDownloadNote: (note: NoteRecord) => void;
  onNavigateBrowse: () => void;
  onNavigateUpload: () => void;
}

export const MyLibraryView: React.FC<MyLibraryViewProps> = ({
  notes,
  bookmarks,
  currentUserId,
  onViewNote,
  onToggleBookmark,
  onDownloadNote,
  onNavigateBrowse,
  onNavigateUpload,
}) => {
  const [activeTab, setActiveTab] = useState<'bookmarked' | 'uploaded'>(
    'bookmarked'
  );

  const bookmarkedNoteIds = new Set(
    bookmarks.filter((b) => b.user_id === currentUserId).map((b) => b.note_id)
  );
  const bookmarkedNotes = notes.filter((n) => bookmarkedNoteIds.has(n.id));
  const uploadedNotes = notes.filter((n) => n.uploader_id === currentUserId);

  return (
    <div className="space-y-6">
      {/* Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Library sections"
          className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/25"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookmarked'}
            onClick={() => setActiveTab('bookmarked')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'bookmarked'
                ? 'bg-[#5E5CE6] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Bookmarked Notes{' '}
            <span className="ml-1.5 nv-tabular text-xs opacity-85">
              ({bookmarkedNotes.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'uploaded'}
            onClick={() => setActiveTab('uploaded')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'uploaded'
                ? 'bg-[#5E5CE6] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            My Uploaded Notes{' '}
            <span className="ml-1.5 nv-tabular text-xs opacity-85">
              ({uploadedNotes.length})
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onNavigateUpload}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white transition-colors cursor-pointer"
        >
          <UploadCloud className="w-4 h-4" />
          Upload New Note
        </button>
      </div>

      {/* Bookmarked Tab */}
      {activeTab === 'bookmarked' && (
        <SectionFrame accent="violet-magenta" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-3.5">
            <LibraryShelfVisual />
            <div>
              <InteractiveHeading
                as="h2"
                accent="violet-magenta"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Bookmarked Study Shelf
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Saved lecture packets pinned for rapid pre-exam review
              </p>
            </div>
          </div>
          {bookmarkedNotes.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Bookmark className="w-9 h-9 text-slate-400 mx-auto" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                No bookmarked notes yet
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Bookmark high-yield lecture packets while browsing to keep them one click away during exams.
              </p>
              <button
                type="button"
                onClick={onNavigateBrowse}
                className="mt-2 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                Explore Browse Notes
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {bookmarkedNotes.map((note) => (
                <div
                  key={note.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-indigo-600 dark:text-cyan-400">
                        {note.subject}
                      </span>
                      <span>·</span>
                      <span className="nv-tabular">
                        Sem {note.semester} · Unit {note.unit}
                      </span>
                      <span>·</span>
                      <StatusIndicator status={note.status} />
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewNote(note.id)}
                      className="text-left text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                    >
                      {note.title}
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Uploaded by {note.uploader_name} · {note.file_type.toUpperCase()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewNote(note.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadNote(note)}
                      aria-label={`Download ${note.title}`}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(note.id)}
                      aria-label={`Remove ${note.title} from bookmarks`}
                      className="p-2 rounded-xl border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionFrame>
      )}

      {/* My Uploaded Notes Tab */}
      {activeTab === 'uploaded' && (
        <SectionFrame accent="sky-indigo" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-3.5">
            <NotesArchiveVisual />
            <div>
              <InteractiveHeading
                as="h2"
                accent="sky-indigo"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                My Uploaded Submissions
              </InteractiveHeading>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Track Class Representative verification status across your contributions
              </p>
            </div>
          </div>
          {uploadedNotes.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <UploadCloud className="w-9 h-9 text-slate-400 mx-auto" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                You haven&apos;t uploaded any notes yet
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Share verified PDF, DOCX, or PPTX study packets to help peers across your department.
              </p>
              <button
                type="button"
                onClick={onNavigateUpload}
                className="mt-2 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                Upload First Note
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800/80 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                    <th className="py-3.5 pl-5 pr-3">Title</th>
                    <th className="py-3.5 px-3">Subject &amp; Unit</th>
                    <th className="py-3.5 px-3">Class Rep Approval</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                  {uploadedNotes.map((note) => (
                    <tr
                      key={note.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <button
                          type="button"
                          onClick={() => onViewNote(note.id)}
                          className="text-left font-semibold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-cyan-400 cursor-pointer"
                        >
                          {note.title}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-medium">{note.subject}</span>
                        <span className="mx-1.5 text-slate-400">·</span>
                        <span className="nv-tabular">
                          Sem {note.semester} / Unit {note.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusIndicator status={note.status} />
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewNote(note.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 dark:text-cyan-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionFrame>
      )}
    </div>
  );
};
