import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CheckCircle2, X } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { BrowseNotesView } from './components/BrowseNotesView';
import { UploadNotesView } from './components/UploadNotesView';
import { NoteDetailsView } from './components/NoteDetailsView';
import { MyLibraryView } from './components/MyLibraryView';
import { ReviewQueueView } from './components/ReviewQueueView';
import {
  HelpGuidelinesModal,
  SettingsView,
} from './components/SettingsAndModals';
import {
  OnboardingModal,
  type OnboardingSubmitPayload,
  type SignInAccountSubmit,
} from './components/OnboardingModal';
import { AddSubjectModal } from './components/AddSubjectModal';
import {
  EditProfileModal,
  type ProfileSavePayload,
} from './components/EditProfileModal';
import { AdminPanelView } from './components/AdminPanelView';
import { AmbientCursorLight } from './components/AmbientCursorLight';
import {
  COURSES,
  DEMO_USERS,
  SEED_ASSIGNED_CLASS_REPS,
  SEED_BOOKMARKS,
  SEED_CLASS_REP_APPEALS,
  SEED_NOTES,
  SEED_REPORTS,
} from './data/seedData';
import {
  assignClassRepByEmail,
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  checkAndClaimClassRepInvite,
  checkIsUserAdmin,
  createCustomSubject,
  createFirestoreNote,
  createFirestoreReport,
  deleteCustomSubject,
  fetchAssignedClassReps,
  fetchClassRepAppeals,
  fetchCustomSubjects,
  fetchFirestoreNotes,
  fetchFirestoreReports,
  fetchUserBookmarks,
  fetchUserProfile,
  removeFirestoreBookmark,
  resolveFirestoreReport,
  reviewClassRepAppeal,
  revokeClassRepRecord,
  saveFirestoreBookmark,
  saveUserProfile,
  signInWithGoogle,
  signOutFirebase,
  submitClassRepAppeal,
  updateFirestoreNoteStatus,
} from './lib/firebase';
import type {
  AssignedClassRepRecord,
  BookmarkRecord,
  CampusAccountSession,
  ClassRepAppealRecord,
  CustomSubjectRecord,
  FilterState,
  NavSection,
  NoteRecord,
  ReportRecord,
  UserProfileRecord,
  UserRole,
} from './types/notes';
import {
  buildReturningUserSummary,
  isOwnerSession,
  makeStableUidFromEmail,
  mergeUniqueById,
  normalizeEmail,
  resolveEffectiveRole,
} from './utils/workspaceLogic';

const STORAGE_KEYS = {
  theme: 'notevault_theme_v1',
  notes: 'notevault_notes_v1',
  bookmarks: 'notevault_bookmarks_v1',
  reports: 'notevault_reports_v1',
  role: 'notevault_role_v1',
  appeals: 'notevault_class_rep_appeals_v1',
  assignedReps: 'notevault_assigned_class_reps_v1',
  customSubjects: 'notevault_custom_subjects_v1',
  profiles: 'notevault_user_profiles_v1',
  campusSession: 'notevault_campus_session_v1',
};

const INITIAL_FILTERS: FilterState = {
  search: '',
  course: 'All',
  semester: 'All',
  subject: 'All',
  unit: 'All',
  status: 'All',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activeSection, setActiveSection] = useState<NavSection>('browse');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const [userRole, setUserRole] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.role);
      return saved === 'Class Representative'
        ? 'Class Representative'
        : 'Student Contributor';
    } catch {
      return 'Student Contributor';
    }
  });

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [campusSession, setCampusSession] = useState<CampusAccountSession | null>(
    () => loadJson<CampusAccountSession | null>(STORAGE_KEYS.campusSession, null)
  );
  const [profilesByEmail, setProfilesByEmail] = useState<
    Record<string, UserProfileRecord>
  >(() => loadJson<Record<string, UserProfileRecord>>(STORAGE_KEYS.profiles, {}));

  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [restoredBanner, setRestoredBanner] = useState<string | null>(null);

  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);
  const [onboardingMode, setOnboardingMode] = useState<'signin' | 'onboarding'>(
    'signin'
  );
  const [pendingOnboardingIdentity, setPendingOnboardingIdentity] = useState<{
    uid: string;
    name: string;
    email: string;
  } | null>(null);

  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [addSubjectPresetCourse, setAddSubjectPresetCourse] = useState<string>(
    COURSES[0]
  );
  const [newlyAddedSubjectName, setNewlyAddedSubjectName] = useState<string | null>(
    null
  );
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const [notes, setNotes] = useState<NoteRecord[]>(() =>
    loadJson<NoteRecord[]>(STORAGE_KEYS.notes, SEED_NOTES)
  );
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>(() =>
    loadJson<BookmarkRecord[]>(STORAGE_KEYS.bookmarks, SEED_BOOKMARKS)
  );
  const [reports, setReports] = useState<ReportRecord[]>(() =>
    loadJson<ReportRecord[]>(STORAGE_KEYS.reports, SEED_REPORTS)
  );
  const [appeals, setAppeals] = useState<ClassRepAppealRecord[]>(() =>
    loadJson<ClassRepAppealRecord[]>(STORAGE_KEYS.appeals, SEED_CLASS_REP_APPEALS)
  );
  const [assignedClassReps, setAssignedClassReps] = useState<
    AssignedClassRepRecord[]
  >(() =>
    loadJson<AssignedClassRepRecord[]>(
      STORAGE_KEYS.assignedReps,
      SEED_ASSIGNED_CLASS_REPS
    )
  );
  const [customSubjects, setCustomSubjects] = useState<CustomSubjectRecord[]>(
    () => loadJson<CustomSubjectRecord[]>(STORAGE_KEYS.customSubjects, [])
  );

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  // Refs for latest state inside auth callback
  const notesRef = useRef(notes);
  const bookmarksRef = useRef(bookmarks);
  const reportsRef = useRef(reports);
  const customSubjectsRef = useRef(customSubjects);
  const assignedRepsRef = useRef(assignedClassReps);
  const profilesRef = useRef(profilesByEmail);

  notesRef.current = notes;
  bookmarksRef.current = bookmarks;
  reportsRef.current = reports;
  customSubjectsRef.current = customSubjects;
  assignedRepsRef.current = assignedClassReps;
  profilesRef.current = profilesByEmail;

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3600);
  };

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Ensure every navigated screen or note detail opens cleanly at the top
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeSection, selectedNoteId]);

  // Persist local campus workspace state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(reports));
    } catch {
      // ignore
    }
  }, [reports]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.role, userRole);
    } catch {
      // ignore
    }
  }, [userRole]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.appeals, JSON.stringify(appeals));
    } catch {
      // ignore
    }
  }, [appeals]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.assignedReps,
        JSON.stringify(assignedClassReps)
      );
    } catch {
      // ignore
    }
  }, [assignedClassReps]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.customSubjects,
        JSON.stringify(customSubjects)
      );
    } catch {
      // ignore
    }
  }, [customSubjects]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.profiles,
        JSON.stringify(profilesByEmail)
      );
    } catch {
      // ignore
    }
  }, [profilesByEmail]);

  useEffect(() => {
    try {
      if (campusSession) {
        localStorage.setItem(
          STORAGE_KEYS.campusSession,
          JSON.stringify(campusSession)
        );
      } else {
        localStorage.removeItem(STORAGE_KEYS.campusSession);
      }
    } catch {
      // ignore
    }
  }, [campusSession]);

  // Firebase Auth & Firestore Synchronization + First-Time / Returning User Detection
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) return;

      const userEmail = normalizeEmail(user.email || '');
      const isOwner =
        userEmail === normalizeEmail(BOOTSTRAPPED_ADMIN_EMAIL) &&
        user.emailVerified;

      let isCloudRep = isOwner;
      if (!isCloudRep) {
        const claimed = await checkAndClaimClassRepInvite(user);
        isCloudRep = claimed || (await checkIsUserAdmin(user.uid));
      }

      const effectiveRole: UserRole = isCloudRep
        ? 'Class Representative'
        : resolveEffectiveRole(
            userEmail,
            user.uid,
            assignedRepsRef.current,
            BOOTSTRAPPED_ADMIN_EMAIL
          );
      setUserRole(effectiveRole);

      try {
        const [
          cloudProfile,
          cloudNotes,
          cloudBookmarks,
          cloudReports,
          cloudAppeals,
          cloudCustomSubjects,
          cloudAssignedReps,
        ] = await Promise.all([
          fetchUserProfile(user.uid).catch(() => null),
          fetchFirestoreNotes(isCloudRep, user.uid).catch(() => []),
          fetchUserBookmarks(user.uid).catch(() => []),
          fetchFirestoreReports(user.uid, isCloudRep).catch(() => []),
          fetchClassRepAppeals(user.uid, isCloudRep).catch(() => []),
          fetchCustomSubjects().catch(() => []),
          isCloudRep ? fetchAssignedClassReps().catch(() => []) : Promise.resolve([]),
        ]);

        const mergedNotes =
          cloudNotes.length > 0
            ? mergeUniqueById(notesRef.current, cloudNotes)
            : notesRef.current;
        const mergedBookmarks =
          cloudBookmarks.length > 0
            ? mergeUniqueById(bookmarksRef.current, cloudBookmarks)
            : bookmarksRef.current;
        const mergedReports =
          cloudReports.length > 0
            ? mergeUniqueById(reportsRef.current, cloudReports)
            : reportsRef.current;
        const mergedSubjects =
          cloudCustomSubjects.length > 0
            ? mergeUniqueById(customSubjectsRef.current, cloudCustomSubjects)
            : customSubjectsRef.current;

        if (cloudNotes.length > 0) setNotes(mergedNotes);
        if (cloudBookmarks.length > 0) setBookmarks(mergedBookmarks);
        if (cloudReports.length > 0) setReports(mergedReports);
        if (cloudAppeals.length > 0) {
          setAppeals((prev) => mergeUniqueById(prev, cloudAppeals));
        }
        if (cloudCustomSubjects.length > 0) setCustomSubjects(mergedSubjects);
        if (cloudAssignedReps.length > 0) {
          setAssignedClassReps((prev) => mergeUniqueById(prev, cloudAssignedReps));
        }

        const localProfile = profilesRef.current[userEmail];
        const resolvedProfile = cloudProfile ?? localProfile ?? null;

        if (resolvedProfile?.onboarding_completed) {
          setProfilesByEmail((prev) => ({
            ...prev,
            [userEmail]: resolvedProfile,
          }));
          const summary = buildReturningUserSummary(
            user.uid,
            mergedNotes,
            mergedBookmarks,
            mergedReports,
            mergedSubjects
          );
          const detailParts = [
            `${summary.uploadedNotesCount} uploaded note${summary.uploadedNotesCount === 1 ? '' : 's'}`,
            `${summary.bookmarksCount} bookmark${summary.bookmarksCount === 1 ? '' : 's'}`,
            ...(summary.customSubjectsCount > 0
              ? [
                  `${summary.customSubjectsCount} added subject${summary.customSubjectsCount === 1 ? '' : 's'}`,
                ]
              : []),
          ];
          const bannerMsg = `Welcome back, ${resolvedProfile.display_name}! Restored your previous account data (${detailParts.join(', ')}) · ${resolvedProfile.department}, Sem ${resolvedProfile.semester}.`;
          setRestoredBanner(bannerMsg);
          setOnboardingModalOpen(false);
        } else {
          // First-time sign-in: prompt Student vs. Appeal as Class Representative
          setPendingOnboardingIdentity({
            uid: user.uid,
            name: user.displayName || userEmail.split('@')[0] || 'Student',
            email: userEmail,
          });
          setOnboardingMode('onboarding');
          setOnboardingModalOpen(true);
        }
      } catch {
        // Error already logged by handleFirestoreError; retain local workspace seamlessly
      }
    });

    return unsubscribe;
  }, []);

  const demoProfile =
    userRole === 'Class Representative' ? DEMO_USERS.classRep : DEMO_USERS.student;

  const activeEmail = normalizeEmail(
    firebaseUser?.email ?? campusSession?.email ?? demoProfile.email
  );
  const savedActiveProfile = profilesByEmail[activeEmail] ?? null;

  const currentUserId =
    firebaseUser?.uid ?? campusSession?.uid ?? DEMO_USERS.student.uid;
  const currentUserName =
    savedActiveProfile?.display_name ??
    firebaseUser?.displayName ??
    campusSession?.displayName ??
    demoProfile.name;
  const currentUserEmail =
    firebaseUser?.email ?? campusSession?.email ?? demoProfile.email;
  const currentUserAvatar =
    savedActiveProfile && savedActiveProfile.avatar !== undefined
      ? savedActiveProfile.avatar
      : firebaseUser?.photoURL ?? campusSession?.avatar ?? demoProfile.avatar;
  const currentUserCourse =
    savedActiveProfile?.department ?? demoProfile.department;
  const currentUserSemester =
    savedActiveProfile?.semester ?? demoProfile.semester;
  const currentUserDob = savedActiveProfile?.dob ?? '';
  const currentUserRollNumber = savedActiveProfile?.roll_number ?? '';
  const currentUserPhone = savedActiveProfile?.phone ?? '';
  const currentUserBio = savedActiveProfile?.bio ?? '';

  const isPlatformOwner = isOwnerSession(
    firebaseUser?.email ?? campusSession?.email,
    BOOTSTRAPPED_ADMIN_EMAIL
  );

  useEffect(() => {
    if (activeSection === 'admin' && !isPlatformOwner) {
      setActiveSection('browse');
    }
  }, [activeSection, isPlatformOwner]);

  const pendingNotes = useMemo(
    () => notes.filter((n) => n.status === 'Pending'),
    [notes]
  );
  const openReports = useMemo(
    () => reports.filter((r) => r.status === 'Open'),
    [reports]
  );
  const pendingAppeals = useMemo(
    () => appeals.filter((a) => a.status === 'Pending'),
    [appeals]
  );
  const myBookmarkCount = useMemo(
    () => bookmarks.filter((b) => b.user_id === currentUserId).length,
    [bookmarks, currentUserId]
  );

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  );

  const handleUpdateFilters = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleSearchFromHeader = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value }));
    if (activeSection !== 'browse' && value.trim().length > 0) {
      setActiveSection('browse');
    }
  };

  const handleSemesterFromHeader = (value: string) => {
    setFilters((prev) => ({ ...prev, semester: value }));
    if (activeSection !== 'browse') {
      setActiveSection('browse');
    }
  };

  const handleViewNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    setActiveSection('details');
  };

  const handleToggleBookmark = async (noteId: string) => {
    const existing = bookmarks.find(
      (b) => b.user_id === currentUserId && b.note_id === noteId
    );

    if (existing) {
      setBookmarks((prev) => prev.filter((b) => b.id !== existing.id));
      showToast('Removed note from your bookmarks.');
      if (firebaseUser) {
        try {
          await removeFirestoreBookmark(firebaseUser.uid, noteId);
        } catch {
          // handled
        }
      }
    } else {
      const newBookmark: BookmarkRecord = {
        id: `${currentUserId}_${noteId}`,
        user_id: currentUserId,
        note_id: noteId,
        created_at: new Date().toISOString(),
      };
      setBookmarks((prev) => [newBookmark, ...prev]);
      showToast('Saved note to My Library.');
      if (firebaseUser) {
        try {
          await saveFirestoreBookmark(firebaseUser.uid, noteId);
        } catch {
          // handled
        }
      }
    }
  };

  const handleDownloadNote = (note: NoteRecord) => {
    const link = document.createElement('a');
    link.href = note.storage_path;
    link.download = `${note.title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.${note.file_type}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Downloading "${note.title}"...`);
  };

  const handleNoteCreated = async (newNote: NoteRecord) => {
    setNotes((prev) => [newNote, ...prev]);
    showToast(`"${newNote.title}" submitted for Class Representative review.`);
    if (firebaseUser) {
      try {
        await createFirestoreNote(newNote);
      } catch {
        // handled
      }
    }
  };

  const handleApproveNote = async (noteId: string) => {
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, status: 'Approved', updated_at: now } : n
      )
    );
    showToast('Note approved and published to Browse Notes.');
    if (firebaseUser) {
      try {
        await updateFirestoreNoteStatus(noteId, 'Approved');
      } catch {
        // handled
      }
    }
  };

  const handleRejectNote = async (noteId: string) => {
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, status: 'Rejected', updated_at: now } : n
      )
    );
    showToast('Note marked as Rejected.');
    if (firebaseUser) {
      try {
        await updateFirestoreNoteStatus(noteId, 'Rejected');
      } catch {
        // handled
      }
    }
  };

  const handleSubmitReport = async (noteId: string, reason: string) => {
    const now = new Date().toISOString();
    const newReport: ReportRecord = {
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      user_id: currentUserId,
      reporter_name: currentUserName,
      note_id: noteId,
      reason,
      status: 'Open',
      created_at: now,
      updated_at: now,
    };
    setReports((prev) => [newReport, ...prev]);
    showToast('Report submitted to Class Representative Review Queue.');
    if (firebaseUser) {
      try {
        await createFirestoreReport(newReport);
      } catch {
        // handled
      }
    }
  };

  const handleResolveReport = async (
    reportId: string,
    alsoRejectNote = false
  ) => {
    const target = reports.find((r) => r.id === reportId);
    const now = new Date().toISOString();
    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId ? { ...r, status: 'Resolved', updated_at: now } : r
      )
    );
    if (alsoRejectNote && target) {
      await handleRejectNote(target.note_id);
    } else {
      showToast('Report marked as resolved.');
    }
    if (firebaseUser) {
      try {
        await resolveFirestoreReport(reportId);
      } catch {
        // handled
      }
    }
  };

  // Campus Sign-In (supports both first-time onboarding & returning-user restoration)
  const handleCampusSignIn = (payload: SignInAccountSubmit) => {
    const cleanEmail = normalizeEmail(payload.email);
    const uid = makeStableUidFromEmail(cleanEmail);
    const existingProfile = profilesByEmail[cleanEmail];
    const effectiveRole = resolveEffectiveRole(
      cleanEmail,
      uid,
      assignedClassReps,
      BOOTSTRAPPED_ADMIN_EMAIL
    );

    const nextSession: CampusAccountSession = {
      uid,
      email: cleanEmail,
      displayName: existingProfile?.display_name || payload.name,
      provider: 'campus',
    };
    setCampusSession(nextSession);
    setUserRole(effectiveRole);

    if (isOwnerSession(cleanEmail, BOOTSTRAPPED_ADMIN_EMAIL)) {
      if (!existingProfile?.onboarding_completed) {
        const now = new Date().toISOString();
        setProfilesByEmail((prev) => ({
          ...prev,
          [cleanEmail]: {
            uid,
            email: cleanEmail,
            display_name: existingProfile?.display_name || payload.name || 'Praveen Gangwar',
            department: existingProfile?.department || COURSES[0],
            semester: existingProfile?.semester || 6,
            onboarding_completed: true,
            requested_role: 'Class Representative',
            avatar: existingProfile?.avatar,
            dob: existingProfile?.dob,
            roll_number: existingProfile?.roll_number,
            phone: existingProfile?.phone,
            bio: existingProfile?.bio,
            created_at: existingProfile?.created_at || now,
            updated_at: now,
          },
        }));
      }
      setOnboardingModalOpen(false);
      showToast('Signed in as Platform Owner. Admin Panel is now available in the sidebar.');
      return;
    }

    if (existingProfile?.onboarding_completed) {
      const summary = buildReturningUserSummary(
        uid,
        notes,
        bookmarks,
        reports,
        customSubjects
      );
      const parts = [
        `${summary.uploadedNotesCount} uploaded note${summary.uploadedNotesCount === 1 ? '' : 's'}`,
        `${summary.bookmarksCount} bookmark${summary.bookmarksCount === 1 ? '' : 's'}`,
        ...(summary.customSubjectsCount > 0
          ? [
              `${summary.customSubjectsCount} added subject${summary.customSubjectsCount === 1 ? '' : 's'}`,
            ]
          : []),
      ];
      const msg = `Welcome back, ${existingProfile.display_name}! Restored your previous account data (${parts.join(', ')}) · ${existingProfile.department}, Sem ${existingProfile.semester}.`;
      setRestoredBanner(msg);
      setOnboardingModalOpen(false);
      showToast(`Signed back in as ${existingProfile.display_name} (${effectiveRole}).`);
    } else {
      // First-time sign-in -> open role selector (Student vs Appeal as Class Rep)
      setPendingOnboardingIdentity({
        uid,
        name: payload.name,
        email: cleanEmail,
      });
      setOnboardingMode('onboarding');
      setOnboardingModalOpen(true);
    }
  };

  const handleCompleteOnboarding = async (payload: OnboardingSubmitPayload) => {
    const cleanEmail = normalizeEmail(payload.email);
    const uid =
      pendingOnboardingIdentity?.uid ??
      firebaseUser?.uid ??
      campusSession?.uid ??
      makeStableUidFromEmail(cleanEmail);
    const now = new Date().toISOString();

    const newProfile: UserProfileRecord = {
      uid,
      email: cleanEmail,
      display_name: payload.displayName,
      department: payload.course,
      semester: payload.semester,
      onboarding_completed: true,
      requested_role: payload.selectedRole,
      created_at: now,
      updated_at: now,
    };

    setProfilesByEmail((prev) => ({
      ...prev,
      [cleanEmail]: newProfile,
    }));

    if (!firebaseUser) {
      setCampusSession({
        uid,
        email: cleanEmail,
        displayName: payload.displayName,
        provider: 'campus',
      });
    } else {
      try {
        await saveUserProfile(firebaseUser.uid, {
          display_name: payload.displayName,
          email: cleanEmail,
          department: payload.course,
          semester: payload.semester,
          onboarding_completed: true,
          requested_role: payload.selectedRole,
        });
      } catch {
        // handled
      }
    }

    const alreadyAssignedRep =
      resolveEffectiveRole(
        cleanEmail,
        uid,
        assignedClassReps,
        BOOTSTRAPPED_ADMIN_EMAIL
      ) === 'Class Representative';

    if (payload.selectedRole === 'Class Representative' && !alreadyAssignedRep) {
      const appealRecord: ClassRepAppealRecord = {
        id: `appeal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        applicant_uid: uid,
        applicant_name: payload.displayName,
        applicant_email: cleanEmail,
        course: payload.course,
        semester: payload.semester,
        reason: payload.appealReason,
        status: 'Pending',
        created_at: now,
        updated_at: now,
      };
      setAppeals((prev) => [appealRecord, ...prev]);
      setUserRole('Student Contributor');
      if (firebaseUser) {
        try {
          await submitClassRepAppeal(appealRecord);
        } catch {
          // handled
        }
      }
      showToast(
        'Class Representative appeal submitted! Visible to the owner in Review Queue while you start as a Student.'
      );
    } else if (alreadyAssignedRep) {
      setUserRole('Class Representative');
      showToast(`Welcome, ${payload.displayName}! Class Representative access active.`);
    } else {
      setUserRole('Student Contributor');
      showToast(`Welcome to NoteVault, ${payload.displayName}!`);
    }

    setRestoredBanner(null);
    setPendingOnboardingIdentity(null);
    setOnboardingModalOpen(false);
  };

  // Class Representative Appeal Review (Approve / Decline)
  const handleReviewAppeal = async (
    appealId: string,
    decision: 'Approved' | 'Declined'
  ) => {
    const target = appeals.find((a) => a.id === appealId);
    if (!target) return;
    const now = new Date().toISOString();

    setAppeals((prev) =>
      prev.map((a) =>
        a.id === appealId ? { ...a, status: decision, updated_at: now } : a
      )
    );

    if (decision === 'Approved') {
      const normalized = normalizeEmail(target.applicant_email);
      setAssignedClassReps((prev) => {
        if (prev.some((r) => normalizeEmail(r.email) === normalized)) return prev;
        const newRep: AssignedClassRepRecord = {
          id: `rep_${target.applicant_uid}`,
          uid: target.applicant_uid,
          email: normalized,
          display_name: target.applicant_name,
          course: target.course,
          assigned_by: currentUserEmail,
          kind: 'uid',
          created_at: now,
        };
        return [...prev, newRep];
      });
      showToast(
        `${target.applicant_name} approved as Class Representative!`
      );
    } else {
      showToast(`Declined Class Representative appeal from ${target.applicant_name}.`);
    }

    if (firebaseUser) {
      try {
        await reviewClassRepAppeal(target, decision, currentUserEmail);
      } catch {
        // handled
      }
    }
  };

  // Assign Someone Else as Class Rep by Email
  const handleAssignClassRep = async (input: {
    displayName: string;
    email: string;
    course: string;
  }) => {
    const cleanEmail = normalizeEmail(input.email);
    const now = new Date().toISOString();
    const newRep: AssignedClassRepRecord = {
      id: `invite_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      display_name: input.displayName,
      course: input.course,
      assigned_by: currentUserEmail,
      kind: 'invite',
      created_at: now,
    };

    setAssignedClassReps((prev) => [...prev, newRep]);
    showToast(
      `Assigned ${input.displayName} (${cleanEmail}) as a Class Representative.`
    );

    if (firebaseUser) {
      try {
        await assignClassRepByEmail(newRep);
      } catch {
        // handled
      }
    }
  };

  const handleRevokeClassRep = async (rep: AssignedClassRepRecord) => {
    if (rep.kind === 'owner') return;
    setAssignedClassReps((prev) => prev.filter((r) => r.id !== rep.id));
    showToast(`Removed ${rep.display_name} from Class Representatives.`);
    if (firebaseUser) {
      try {
        await revokeClassRepRecord(rep);
      } catch {
        // handled
      }
    }
  };

  // Add New Custom Subject (Persisted across Upload Notes & Browse Notes)
  const handleAddCustomSubject = async (input: {
    name: string;
    category: string;
    course: string;
  }) => {
    const now = new Date().toISOString();
    const newSubject: CustomSubjectRecord = {
      id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: input.name,
      category: input.category,
      course: input.course,
      created_by_uid: currentUserId,
      created_by_name: currentUserName,
      created_at: now,
    };

    setCustomSubjects((prev) => [newSubject, ...prev]);
    setNewlyAddedSubjectName(newSubject.name);
    showToast(`Added "${newSubject.name}" to the shared subject catalog!`);

    if (firebaseUser) {
      try {
        await createCustomSubject(newSubject);
      } catch {
        // handled
      }
    }
  };

  const handleSaveProfileDetails = async (payload: ProfileSavePayload) => {
    const now = new Date().toISOString();
    const existing = profilesByEmail[activeEmail];

    const updatedProfile: UserProfileRecord = {
      uid: existing?.uid ?? currentUserId,
      email: activeEmail,
      display_name: payload.display_name,
      department: payload.department,
      semester: payload.semester,
      onboarding_completed: existing?.onboarding_completed ?? true,
      requested_role: existing?.requested_role ?? userRole,
      avatar: payload.avatar,
      dob: payload.dob,
      roll_number: payload.roll_number,
      phone: payload.phone,
      bio: payload.bio,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };

    setProfilesByEmail((prev) => ({
      ...prev,
      [activeEmail]: updatedProfile,
    }));

    if (campusSession && normalizeEmail(campusSession.email) === activeEmail) {
      setCampusSession((prev) =>
        prev
          ? {
              ...prev,
              displayName: payload.display_name,
              avatar: payload.avatar,
            }
          : prev
      );
    }

    if (firebaseUser) {
      try {
        await saveUserProfile(firebaseUser.uid, {
          display_name: updatedProfile.display_name,
          email: updatedProfile.email,
          department: updatedProfile.department,
          semester: updatedProfile.semester,
          onboarding_completed: updatedProfile.onboarding_completed,
          requested_role: updatedProfile.requested_role,
          avatar: payload.avatar,
          dob: payload.dob,
          roll_number: payload.roll_number,
          phone: payload.phone,
          bio: payload.bio,
        });
      } catch {
        // handled cleanly; local profile state remains updated
      }
    }

    setEditProfileOpen(false);
    showToast('Profile details updated and saved.');
  };

  const handleDeleteCustomSubject = async (subjectId: string) => {
    setCustomSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    showToast('Removed custom subject from catalog.');
    if (firebaseUser) {
      try {
        await deleteCustomSubject(subjectId);
      } catch {
        // handled
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthNotice(null);
    try {
      const user = await signInWithGoogle();
      setOnboardingModalOpen(false);
      showToast(`Signed in as ${user.displayName || user.email}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in popup was dismissed or blocked.';
      setAuthNotice(msg);
    }
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      await signOutFirebase();
    }
    setCampusSession(null);
    setRestoredBanner(null);
    setFilters(INITIAL_FILTERS);
    setUserRole('Student Contributor');
    setActiveSection('browse');
    showToast(
      'Signed out cleanly. Your notes, bookmarks, and profile are saved for when you sign back in.'
    );
  };

  return (
    <div className="min-h-screen nv-backdrop text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <AmbientCursorLight />
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(section) => {
          setActiveSection(section);
          if (section !== 'details') setSelectedNoteId(null);
        }}
        pendingCount={
          pendingNotes.length + openReports.length + pendingAppeals.length
        }
        bookmarkCount={myBookmarkCount}
        userRole={userRole}
        userName={currentUserName}
        userEmail={currentUserEmail}
        userAvatar={currentUserAvatar}
        userCourse={currentUserCourse}
        userSemester={currentUserSemester}
        userDob={currentUserDob}
        userRollNumber={currentUserRollNumber}
        userBio={currentUserBio}
        onOpenEditProfile={() => setEditProfileOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenHelp={() => setHelpOpen(true)}
        onLogout={handleLogout}
        isCloudSignedIn={Boolean(firebaseUser || campusSession)}
        isOwner={isPlatformOwner}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <TopHeader
          activeSection={activeSection}
          searchQuery={filters.search}
          onSearchChange={handleSearchFromHeader}
          selectedSemester={filters.semester}
          onSemesterChange={handleSemesterFromHeader}
          onNavigateUpload={() => setActiveSection('upload')}
          onNavigateReview={() => setActiveSection('review')}
          onSelectNote={handleViewNote}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          userName={currentUserName}
          userEmail={currentUserEmail}
          userRole={userRole}
          userAvatar={currentUserAvatar}
          onSwitchRole={(role) => {
            setUserRole(role);
            showToast(`Switched active role to ${role}.`);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          pendingNotes={pendingNotes}
          openReports={openReports}
          pendingAppeals={pendingAppeals}
          isCloudSignedIn={Boolean(firebaseUser)}
          isCampusSignedIn={Boolean(campusSession)}
          onGoogleSignIn={handleGoogleSignIn}
          onOpenSignInModal={() => {
            setOnboardingMode('signin');
            setOnboardingModalOpen(true);
          }}
          onOpenEditProfile={() => setEditProfileOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto space-y-5">
          {/* Returning-User Restored Data Banner */}
          {restoredBanner && (
            <div
              role="status"
              data-testid="returning-user-banner"
              className="nv-card px-4 py-3 border-emerald-200 dark:border-cyan-500/40 bg-emerald-50/85 dark:bg-cyan-950/35 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 text-xs font-semibold text-emerald-900 dark:text-cyan-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-cyan-400 shrink-0" />
                <span>{restoredBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setRestoredBanner(null)}
                aria-label="Dismiss welcome back notice"
                className="p-1 rounded-lg text-emerald-700 dark:text-cyan-300 hover:bg-emerald-100 dark:hover:bg-cyan-900/40 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeSection === 'browse' && (
            <BrowseNotesView
              notes={notes}
              bookmarks={bookmarks}
              reports={reports}
              customSubjects={customSubjects}
              currentUserId={currentUserId}
              filters={filters}
              onUpdateFilters={handleUpdateFilters}
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
              onViewNote={handleViewNote}
              onToggleBookmark={handleToggleBookmark}
              onDownloadNote={handleDownloadNote}
              onNavigateLibrary={() => setActiveSection('library')}
              onNavigateReview={() => setActiveSection('review')}
              onNavigateUpload={() => setActiveSection('upload')}
              onOpenAddSubject={() => {
                setAddSubjectPresetCourse(
                  filters.course !== 'All' ? filters.course : COURSES[0]
                );
                setAddSubjectOpen(true);
              }}
              theme={theme}
            />
          )}

          {activeSection === 'upload' && (
            <UploadNotesView
              currentUserId={currentUserId}
              currentUserName={currentUserName}
              customSubjects={customSubjects}
              newlyAddedSubjectName={newlyAddedSubjectName}
              onClearNewlyAddedSubject={() => setNewlyAddedSubjectName(null)}
              onOpenAddSubject={(presetCourse) => {
                setAddSubjectPresetCourse(presetCourse);
                setAddSubjectOpen(true);
              }}
              onNoteCreated={handleNoteCreated}
              onNavigateLibrary={() => setActiveSection('library')}
              onNavigateReview={() => setActiveSection('review')}
            />
          )}

          {activeSection === 'details' && selectedNote && (
            <NoteDetailsView
              note={selectedNote}
              isBookmarked={bookmarks.some(
                (b) =>
                  b.user_id === currentUserId && b.note_id === selectedNote.id
              )}
              onBack={() => setActiveSection('browse')}
              onToggleBookmark={handleToggleBookmark}
              onDownload={handleDownloadNote}
              onSubmitReport={handleSubmitReport}
            />
          )}

          {activeSection === 'library' && (
            <MyLibraryView
              notes={notes}
              bookmarks={bookmarks}
              currentUserId={currentUserId}
              onViewNote={handleViewNote}
              onToggleBookmark={handleToggleBookmark}
              onDownloadNote={handleDownloadNote}
              onNavigateBrowse={() => setActiveSection('browse')}
              onNavigateUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'review' && (
            <ReviewQueueView
              notes={notes}
              reports={reports}
              appeals={appeals}
              userRole={userRole}
              onSwitchToClassRep={() => {
                setUserRole('Class Representative');
                showToast('Switched active role to Class Representative.');
              }}
              onApproveNote={handleApproveNote}
              onRejectNote={handleRejectNote}
              onResolveReport={handleResolveReport}
              onReviewAppeal={handleReviewAppeal}
              onViewNote={handleViewNote}
              onOpenSettingsManageReps={() => setActiveSection('admin')}
              isOwner={isPlatformOwner}
            />
          )}

          {activeSection === 'admin' && isPlatformOwner && (
            <AdminPanelView
              userRole={userRole}
              currentUserEmail={currentUserEmail}
              ownerEmail={BOOTSTRAPPED_ADMIN_EMAIL}
              notes={notes}
              reports={reports}
              appeals={appeals}
              assignedClassReps={assignedClassReps}
              customSubjects={customSubjects}
              profiles={Object.values(profilesByEmail)}
              onActivateAdminMode={() => {
                setUserRole('Class Representative');
                showToast('Owner Admin controls enabled.');
              }}
              onApproveNote={handleApproveNote}
              onRejectNote={handleRejectNote}
              onResolveReport={handleResolveReport}
              onReviewAppeal={handleReviewAppeal}
              onAssignClassRep={handleAssignClassRep}
              onRevokeClassRep={handleRevokeClassRep}
              onDeleteCustomSubject={handleDeleteCustomSubject}
              onOpenAddSubject={() => {
                setAddSubjectPresetCourse(COURSES[0]);
                setAddSubjectOpen(true);
              }}
              onViewNote={handleViewNote}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              userName={currentUserName}
              userEmail={currentUserEmail}
              userRole={userRole}
              userCourse={currentUserCourse}
              userSemester={currentUserSemester}
              restoredSummaryText={restoredBanner}
              onSwitchRole={(role) => {
                setUserRole(role);
                showToast(`Switched active role to ${role}.`);
              }}
              theme={theme}
              onSetTheme={setTheme}
              isCloudSignedIn={Boolean(firebaseUser)}
              isCampusSignedIn={Boolean(campusSession)}
              onGoogleSignIn={handleGoogleSignIn}
              onGoogleSignOut={handleLogout}
              onOpenSignInModal={() => {
                setOnboardingMode('signin');
                setOnboardingModalOpen(true);
              }}
              onOpenRoleOnboardingModal={() => {
                setPendingOnboardingIdentity({
                  uid: currentUserId,
                  name: currentUserName,
                  email: currentUserEmail,
                });
                setOnboardingMode('onboarding');
                setOnboardingModalOpen(true);
              }}
              authNotice={authNotice}
              assignedClassReps={assignedClassReps}
              appeals={appeals}
              onAssignClassRep={handleAssignClassRep}
              onRevokeClassRep={handleRevokeClassRep}
              onReviewAppeal={handleReviewAppeal}
            />
          )}
        </main>
      </div>

      <HelpGuidelinesModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <OnboardingModal
        open={onboardingModalOpen}
        mode={onboardingMode}
        initialName={
          onboardingMode === 'onboarding'
            ? pendingOnboardingIdentity?.name ?? currentUserName
            : ''
        }
        initialEmail={
          onboardingMode === 'onboarding'
            ? pendingOnboardingIdentity?.email ?? currentUserEmail
            : ''
        }
        initialCourse={currentUserCourse}
        initialSemester={currentUserSemester}
        canDismiss={onboardingMode === 'signin'}
        authNotice={authNotice}
        onClose={() => setOnboardingModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onCampusSignIn={handleCampusSignIn}
        onCompleteOnboarding={handleCompleteOnboarding}
      />

      <AddSubjectModal
        open={addSubjectOpen}
        defaultCourse={addSubjectPresetCourse}
        existingCustomSubjects={customSubjects}
        onClose={() => setAddSubjectOpen(false)}
        onAddSubject={handleAddCustomSubject}
      />

      <EditProfileModal
        open={editProfileOpen}
        userEmail={currentUserEmail}
        userRole={userRole}
        initialProfile={{
          display_name: currentUserName,
          department: currentUserCourse,
          semester: currentUserSemester,
          dob: currentUserDob,
          roll_number: currentUserRollNumber,
          phone: currentUserPhone,
          bio: currentUserBio,
          avatar: currentUserAvatar,
        }}
        onClose={() => setEditProfileOpen(false)}
        onSave={handleSaveProfileDetails}
      />

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold shadow-xl border border-slate-700/60 dark:border-slate-300"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
