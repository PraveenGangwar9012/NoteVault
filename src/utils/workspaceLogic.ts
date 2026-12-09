import type {
  AssignedClassRepRecord,
  BookmarkRecord,
  CustomSubjectRecord,
  NoteRecord,
  ReportRecord,
  UserRole,
} from '../types/notes';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmailFormat(email: string): boolean {
  const normalized = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) && normalized.length <= 160;
}

/**
 * Generates a deterministic, Firestore-ID-safe UID from a campus email address
 * so returning users who sign out and sign back in restore their exact previous data.
 */
export function makeStableUidFromEmail(email: string): string {
  const normalized = normalizeEmail(email);
  const slug = normalized
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return `campus_${slug || 'user'}`;
}

export interface SubjectValidationResult {
  valid: boolean;
  normalizedName?: string;
  error?: string;
}

export function validateNewCustomSubject(
  rawName: string,
  builtInSubjects: readonly string[],
  existingCustomSubjects: readonly CustomSubjectRecord[]
): SubjectValidationResult {
  const normalizedName = rawName.trim().replace(/\s+/g, ' ');
  if (normalizedName.length < 2) {
    return {
      valid: false,
      error: 'Subject name must be at least 2 characters long.',
    };
  }
  if (normalizedName.length > 100) {
    return {
      valid: false,
      error: 'Subject name must be 100 characters or fewer.',
    };
  }

  const lower = normalizedName.toLowerCase();
  const builtInMatch = builtInSubjects.find((s) => s.toLowerCase() === lower);
  if (builtInMatch) {
    return {
      valid: false,
      error: `"${builtInMatch}" is already in the subject catalog.`,
    };
  }

  const customMatch = existingCustomSubjects.find(
    (s) => s.name.trim().toLowerCase() === lower
  );
  if (customMatch) {
    return {
      valid: false,
      error: `"${customMatch.name}" was already added by ${customMatch.created_by_name}.`,
    };
  }

  return {
    valid: true,
    normalizedName,
  };
}

export interface ClassRepAppealInput {
  applicantName: string;
  applicantEmail: string;
  course: string;
  semester: number;
  reason: string;
}

export function validateClassRepAppealInput(
  input: ClassRepAppealInput
): string | null {
  if (input.applicantName.trim().length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidEmailFormat(input.applicantEmail)) {
    return 'Please provide a valid university or school email address.';
  }
  if (input.course.trim().length < 2) {
    return 'Please select your course or academic level.';
  }
  if (!Number.isInteger(input.semester) || input.semester < 1 || input.semester > 8) {
    return 'Please choose a valid semester between 1 and 8.';
  }
  const cleanReason = input.reason.trim();
  if (cleanReason.length < 10) {
    return 'Please share a brief appeal note (at least 10 characters) explaining why you are applying as Class Representative.';
  }
  if (cleanReason.length > 400) {
    return 'Appeal reason must be 400 characters or fewer.';
  }
  return null;
}

export function resolveEffectiveRole(
  email: string,
  uid: string,
  assignedReps: readonly AssignedClassRepRecord[],
  ownerEmail: string
): UserRole {
  const normalized = normalizeEmail(email);
  if (normalized && normalized === normalizeEmail(ownerEmail)) {
    return 'Class Representative';
  }
  const matched = assignedReps.some(
    (rep) =>
      (rep.uid && rep.uid === uid) ||
      (normalized && normalizeEmail(rep.email) === normalized)
  );
  return matched ? 'Class Representative' : 'Student Contributor';
}

/**
 * Returns true strictly when an authenticated session email matches the platform owner email.
 * Guest/unauthenticated users and all non-owner students or Class Reps return false.
 */
export function isOwnerSession(
  signedInEmail: string | null | undefined,
  ownerEmail: string
): boolean {
  if (!signedInEmail || !ownerEmail) return false;
  return normalizeEmail(signedInEmail) === normalizeEmail(ownerEmail);
}

export interface RestoredUserSummary {
  uploadedNotesCount: number;
  bookmarksCount: number;
  reportsCount: number;
  customSubjectsCount: number;
  hasAnyPreviousData: boolean;
}

export function buildReturningUserSummary(
  uid: string,
  notes: readonly NoteRecord[],
  bookmarks: readonly BookmarkRecord[],
  reports: readonly ReportRecord[],
  customSubjects: readonly CustomSubjectRecord[]
): RestoredUserSummary {
  const uploadedNotesCount = notes.filter((n) => n.uploader_id === uid).length;
  const bookmarksCount = bookmarks.filter((b) => b.user_id === uid).length;
  const reportsCount = reports.filter((r) => r.user_id === uid).length;
  const customSubjectsCount = customSubjects.filter(
    (s) => s.created_by_uid === uid
  ).length;
  return {
    uploadedNotesCount,
    bookmarksCount,
    reportsCount,
    customSubjectsCount,
    hasAnyPreviousData:
      uploadedNotesCount > 0 ||
      bookmarksCount > 0 ||
      reportsCount > 0 ||
      customSubjectsCount > 0,
  };
}

export function mergeUniqueById<T extends { id: string }>(
  existing: readonly T[],
  incoming: readonly T[]
): T[] {
  const byId = new Map<string, T>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values());
}
