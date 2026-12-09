import React, { useEffect, useState } from 'react';
import { AlertTriangle, BookPlus, X } from 'lucide-react';
import {
  ALL_MAIN_SUBJECTS,
  COURSES,
  SUBJECT_CATALOG_GROUPS,
} from '../data/seedData';
import type { CustomSubjectRecord } from '../types/notes';
import { validateNewCustomSubject } from '../utils/workspaceLogic';
import { SubjectVisualIllustration } from './SectionVisuals';

interface AddSubjectModalProps {
  open: boolean;
  defaultCourse?: string;
  existingCustomSubjects: CustomSubjectRecord[];
  onClose: () => void;
  onAddSubject: (input: {
    name: string;
    category: string;
    course: string;
  }) => Promise<void> | void;
}

const CATEGORY_OPTIONS = [
  ...SUBJECT_CATALOG_GROUPS.map((g) => g.category),
  'Custom Academic Subjects',
];

export const AddSubjectModal: React.FC<AddSubjectModalProps> = ({
  open,
  defaultCourse = COURSES[0],
  existingCustomSubjects,
  onClose,
  onAddSubject,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(CATEGORY_OPTIONS[0]);
  const [course, setCourse] = useState<string>(defaultCourse);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName('');
    setCategory(CATEGORY_OPTIONS[0]);
    setCourse(defaultCourse || COURSES[0]);
    setError(null);
  }, [open, defaultCourse]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = validateNewCustomSubject(
      name,
      ALL_MAIN_SUBJECTS,
      existingCustomSubjects
    );
    if (!validation.valid || !validation.normalizedName) {
      setError(validation.error || 'Please enter a valid subject name.');
      return;
    }

    setSaving(true);
    try {
      await onAddSubject({
        name: validation.normalizedName,
        category,
        course,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save the new subject.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-subject-modal-title"
      data-testid="add-subject-modal"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/35 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <BookPlus className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="add-subject-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Add New Subject
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Make a new school or college subject available for everyone to upload &amp; filter notes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close add subject dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="new-subject-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Subject Name
            </label>
            <input
              id="new-subject-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Quantum Information Systems, Robotics Lab, or Business Law"
              required
              autoFocus
              className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="new-subject-course"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Course / Academic Level
              </label>
              <select
                id="new-subject-course"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {COURSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="All Courses">All Courses</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-subject-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Discipline Category
              </label>
              <select
                id="new-subject-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0F1422] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {name.trim().length >= 2 && (
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Live Subject Theme Preview
              </p>
              <SubjectVisualIllustration subject={name.trim()} compact />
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

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="save-new-subject-btn"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] disabled:opacity-50 text-white transition-colors cursor-pointer"
            >
              {saving ? 'Adding Subject...' : 'Save Subject to Catalog'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
