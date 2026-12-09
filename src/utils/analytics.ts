import type {
  BookmarkRecord,
  FilterState,
  NoteRecord,
  ReportRecord,
} from '../types/notes';

export interface DashboardKpis {
  approvedNotes: number;
  approvedSharePct: number;
  myBookmarks: number;
  pendingReview: number;
  openReports: number;
  activeSubjects: number;
  activeSemesters: number;
}

export interface SemesterActivityDatum {
  semester: string;
  semesterNumber: number;
  Approved: number;
  Pending: number;
  Rejected: number;
  total: number;
}

export interface StatusDistributionDatum {
  name: 'Approved' | 'Pending' | 'Flagged';
  value: number;
  colorLight: string;
  colorDark: string;
}

export function filterNotes(
  notes: NoteRecord[],
  filters: FilterState
): NoteRecord[] {
  const query = filters.search.trim().toLowerCase();

  return notes.filter((note) => {
    if (filters.course !== 'All' && note.course !== filters.course) {
      return false;
    }
    if (
      filters.semester !== 'All' &&
      String(note.semester) !== filters.semester
    ) {
      return false;
    }
    if (filters.subject !== 'All' && note.subject !== filters.subject) {
      return false;
    }
    if (filters.unit !== 'All' && String(note.unit) !== filters.unit) {
      return false;
    }
    if (filters.status !== 'All' && note.status !== filters.status) {
      return false;
    }
    if (query) {
      const searchable = [
        note.title,
        note.subject,
        note.course,
        note.uploader_name,
        `sem ${note.semester}`,
        `semester ${note.semester}`,
        `unit ${note.unit}`,
        note.summary_preview,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function computeDashboardKpis(
  notes: NoteRecord[],
  bookmarks: BookmarkRecord[],
  reports: ReportRecord[],
  currentUserId: string
): DashboardKpis {
  const approvedNotes = notes.filter((n) => n.status === 'Approved').length;
  const pendingReview = notes.filter((n) => n.status === 'Pending').length;
  const openReports = reports.filter((r) => r.status === 'Open').length;
  const myBookmarks = bookmarks.filter((b) => b.user_id === currentUserId).length;
  const subjects = new Set(notes.map((n) => n.subject));
  const semesters = new Set(notes.map((n) => n.semester));

  return {
    approvedNotes,
    approvedSharePct:
      notes.length > 0 ? Math.round((approvedNotes / notes.length) * 100) : 0,
    myBookmarks,
    pendingReview,
    openReports,
    activeSubjects: subjects.size,
    activeSemesters: semesters.size,
  };
}

export function buildSemesterActivitySeries(
  notes: NoteRecord[]
): SemesterActivityDatum[] {
  const buckets: SemesterActivityDatum[] = Array.from({ length: 8 }, (_, idx) => ({
    semester: `Sem ${idx + 1}`,
    semesterNumber: idx + 1,
    Approved: 0,
    Pending: 0,
    Rejected: 0,
    total: 0,
  }));

  for (const note of notes) {
    const idx = note.semester - 1;
    if (idx >= 0 && idx < 8) {
      buckets[idx][note.status] += 1;
      buckets[idx].total += 1;
    }
  }
  return buckets;
}

export function buildStatusDistribution(
  notes: NoteRecord[],
  reports: ReportRecord[]
): StatusDistributionDatum[] {
  const flaggedNoteIds = new Set(
    reports.filter((r) => r.status === 'Open').map((r) => r.note_id)
  );
  const flaggedCount = notes.filter(
    (n) => n.status === 'Rejected' || flaggedNoteIds.has(n.id)
  ).length;
  const approvedCount = notes.filter(
    (n) => n.status === 'Approved' && !flaggedNoteIds.has(n.id)
  ).length;
  const pendingCount = notes.filter(
    (n) => n.status === 'Pending' && !flaggedNoteIds.has(n.id)
  ).length;

  return [
    {
      name: 'Approved',
      value: approvedCount,
      colorLight: '#4F46E5',
      colorDark: '#6366F1',
    },
    {
      name: 'Pending',
      value: pendingCount,
      colorLight: '#0EA5E9',
      colorDark: '#22D3EE',
    },
    {
      name: 'Flagged',
      value: flaggedCount,
      colorLight: '#F43F5E',
      colorDark: '#FB7185',
    },
  ];
}

export interface AnalyticsInsights {
  peakSemesterLabel: string;
  peakSemesterCount: number;
  approvalRatePct: number;
  statusShares: {
    Approved: number;
    Pending: number;
    Flagged: number;
  };
}

export function computeAnalyticsInsights(
  semesterSeries: SemesterActivityDatum[],
  statusDist: StatusDistributionDatum[]
): AnalyticsInsights {
  let peak = semesterSeries[0] ?? { semester: 'Sem 1', total: 0 };
  for (const item of semesterSeries) {
    if (item.total > peak.total) {
      peak = item;
    }
  }

  const total = statusDist.reduce((sum, d) => sum + d.value, 0);
  const getVal = (name: 'Approved' | 'Pending' | 'Flagged') =>
    statusDist.find((d) => d.name === name)?.value ?? 0;

  const approved = getVal('Approved');
  const pending = getVal('Pending');
  const flagged = getVal('Flagged');

  return {
    peakSemesterLabel: peak.semester,
    peakSemesterCount: peak.total,
    approvalRatePct: total > 0 ? Math.round((approved / total) * 100) : 0,
    statusShares: {
      Approved: total > 0 ? Math.round((approved / total) * 100) : 0,
      Pending: total > 0 ? Math.round((pending / total) * 100) : 0,
      Flagged: total > 0 ? Math.round((flagged / total) * 100) : 0,
    },
  };
}

export function validateUploadMetadata(input: {
  title: string;
  course: string;
  subject: string;
  semester: number;
  unit: number;
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 180) {
    return 'Note title must be between 3 and 180 characters.';
  }
  if (input.course.trim().length < 2) {
    return 'Please select a valid course.';
  }
  if (input.subject.trim().length < 2) {
    return 'Please select or enter a valid subject.';
  }
  if (!Number.isInteger(input.semester) || input.semester < 1 || input.semester > 8) {
    return 'Semester must be between 1 and 8.';
  }
  if (!Number.isInteger(input.unit) || input.unit < 1 || input.unit > 5) {
    return 'Unit must be between 1 and 5.';
  }
  return null;
}
