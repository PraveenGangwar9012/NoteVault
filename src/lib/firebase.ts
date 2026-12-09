import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AssignedClassRepRecord,
  BookmarkRecord,
  ClassRepAppealRecord,
  CustomSubjectRecord,
  NoteRecord,
  NoteStatus,
  ReportRecord,
  UserProfileRecord,
  UserRole,
} from '../types/notes';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'praveengangwar9012@gmail.com';

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function serializeTimestamp(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export async function fetchUserProfile(uid: string): Promise<UserProfileRecord | null> {
  const path = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid,
      email: String(d.email ?? ''),
      display_name: String(d.display_name ?? 'Student'),
      department: String(d.department ?? 'B.Tech Computer Engineering'),
      semester: Number(d.semester ?? 5),
      onboarding_completed: Boolean(d.onboarding_completed),
      requested_role:
        d.requested_role === 'Class Representative'
          ? 'Class Representative'
          : 'Student Contributor',
      avatar: typeof d.avatar_url === 'string' && d.avatar_url ? d.avatar_url : undefined,
      dob: typeof d.dob === 'string' && d.dob ? d.dob : undefined,
      roll_number:
        typeof d.roll_number === 'string' && d.roll_number ? d.roll_number : undefined,
      phone: typeof d.phone === 'string' && d.phone ? d.phone : undefined,
      bio: typeof d.bio === 'string' && d.bio ? d.bio : undefined,
      created_at: serializeTimestamp(d.updated_at),
      updated_at: serializeTimestamp(d.updated_at),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: {
    display_name: string;
    email: string;
    department: string;
    semester: number;
    onboarding_completed: boolean;
    requested_role: UserRole;
    avatar?: string;
    dob?: string;
    roll_number?: string;
    phone?: string;
    bio?: string;
  }
): Promise<void> {
  const path = `users/${uid}/private/profile`;
  try {
    const payload: Record<string, unknown> = {
      display_name: profile.display_name.trim().slice(0, 100),
      email: profile.email.trim().toLowerCase().slice(0, 160),
      department: profile.department.trim().slice(0, 100),
      semester: Math.max(1, Math.min(8, Math.round(profile.semester))),
      onboarding_completed: Boolean(profile.onboarding_completed),
      requested_role: profile.requested_role,
      updated_at: serverTimestamp(),
    };

    if (profile.dob !== undefined) {
      payload.dob = profile.dob.trim().slice(0, 10);
    }
    if (profile.roll_number !== undefined) {
      payload.roll_number = profile.roll_number.trim().slice(0, 40);
    }
    if (profile.phone !== undefined) {
      payload.phone = profile.phone.trim().slice(0, 24);
    }
    if (profile.bio !== undefined) {
      payload.bio = profile.bio.trim().slice(0, 240);
    }
    if (profile.avatar !== undefined) {
      payload.avatar_url = profile.avatar.trim().slice(0, 300);
    }

    await setDoc(doc(db, 'users', uid, 'private', 'profile'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIsUserAdmin(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function checkAndClaimClassRepInvite(user: User): Promise<boolean> {
  if (!user.email || !user.emailVerified) return false;
  const normalizedEmail = user.email.trim().toLowerCase();
  try {
    const alreadyAdmin = await checkIsUserAdmin(user.uid);
    if (alreadyAdmin) return true;

    const inviteSnap = await getDocs(
      query(
        collection(db, 'class_rep_invites'),
        where('email', '==', normalizedEmail),
        limit(1)
      )
    );
    if (inviteSnap.empty) return false;

    const inviteDoc = inviteSnap.docs[0];
    const inviteData = inviteDoc.data();
    await setDoc(doc(db, 'admins', user.uid), {
      uid: sanitizeId(user.uid),
      email: normalizedEmail.slice(0, 160),
      display_name: String(
        user.displayName || inviteData.display_name || 'Class Representative'
      ).slice(0, 100),
      course: String(inviteData.course || 'B.Tech Computer Engineering').slice(0, 80),
      assigned_by: String(inviteData.assigned_by || BOOTSTRAPPED_ADMIN_EMAIL).slice(0, 160),
      invite_id: sanitizeId(inviteDoc.id),
      created_at: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchClassRepAppeals(
  uid: string,
  isRep: boolean
): Promise<ClassRepAppealRecord[]> {
  try {
    const q = isRep
      ? query(collection(db, 'class_rep_appeals'), limit(80))
      : query(
          collection(db, 'class_rep_appeals'),
          where('applicant_uid', '==', uid),
          limit(20)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        applicant_uid: String(data.applicant_uid ?? ''),
        applicant_name: String(data.applicant_name ?? 'Student'),
        applicant_email: String(data.applicant_email ?? ''),
        course: String(data.course ?? 'B.Tech Computer Engineering'),
        semester: Number(data.semester ?? 5),
        reason: String(data.reason ?? ''),
        status: (data.status as ClassRepAppealRecord['status']) ?? 'Pending',
        created_at: serializeTimestamp(data.created_at),
        updated_at: serializeTimestamp(data.updated_at),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'class_rep_appeals');
  }
}

export async function submitClassRepAppeal(
  appeal: ClassRepAppealRecord
): Promise<void> {
  const safeId = sanitizeId(appeal.id);
  const path = `class_rep_appeals/${safeId}`;
  try {
    await setDoc(doc(db, 'class_rep_appeals', safeId), {
      id: safeId,
      applicant_uid: sanitizeId(appeal.applicant_uid),
      applicant_name: appeal.applicant_name.trim().slice(0, 100),
      applicant_email: appeal.applicant_email.trim().toLowerCase().slice(0, 160),
      course: appeal.course.trim().slice(0, 80),
      semester: Math.max(1, Math.min(8, Math.round(appeal.semester))),
      reason: appeal.reason.trim().slice(0, 400),
      status: 'Pending',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reviewClassRepAppeal(
  appeal: ClassRepAppealRecord,
  decision: 'Approved' | 'Declined',
  reviewedByEmail: string
): Promise<void> {
  const safeAppealId = sanitizeId(appeal.id);
  const path = `class_rep_appeals/${safeAppealId}`;
  try {
    await updateDoc(doc(db, 'class_rep_appeals', safeAppealId), {
      status: decision,
      updated_at: serverTimestamp(),
    });

    if (decision === 'Approved') {
      const safeUid = sanitizeId(appeal.applicant_uid);
      await setDoc(doc(db, 'admins', safeUid), {
        uid: safeUid,
        email: appeal.applicant_email.trim().toLowerCase().slice(0, 160),
        display_name: appeal.applicant_name.trim().slice(0, 100),
        course: appeal.course.trim().slice(0, 80),
        assigned_by: reviewedByEmail.trim().toLowerCase().slice(0, 160),
        created_at: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAssignedClassReps(): Promise<AssignedClassRepRecord[]> {
  try {
    const [adminsSnap, invitesSnap] = await Promise.all([
      getDocs(query(collection(db, 'admins'), limit(60))),
      getDocs(query(collection(db, 'class_rep_invites'), limit(60))),
    ]);

    const records: AssignedClassRepRecord[] = [];
    const seenEmails = new Set<string>();

    adminsSnap.forEach((d) => {
      const data = d.data();
      const email = String(data.email ?? '').toLowerCase();
      seenEmails.add(email);
      records.push({
        id: d.id,
        uid: String(data.uid ?? d.id),
        email,
        display_name: String(data.display_name ?? email),
        course: String(data.course ?? 'All Courses'),
        assigned_by: String(data.assigned_by ?? BOOTSTRAPPED_ADMIN_EMAIL),
        kind: 'uid',
        created_at: serializeTimestamp(data.created_at),
      });
    });

    invitesSnap.forEach((d) => {
      const data = d.data();
      const email = String(data.email ?? '').toLowerCase();
      if (seenEmails.has(email)) return;
      records.push({
        id: d.id,
        email,
        display_name: String(data.display_name ?? email),
        course: String(data.course ?? 'All Courses'),
        assigned_by: String(data.assigned_by ?? BOOTSTRAPPED_ADMIN_EMAIL),
        kind: 'invite',
        created_at: serializeTimestamp(data.created_at),
      });
    });

    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function assignClassRepByEmail(
  invite: AssignedClassRepRecord
): Promise<void> {
  const safeId = sanitizeId(invite.id);
  const path = `class_rep_invites/${safeId}`;
  try {
    await setDoc(doc(db, 'class_rep_invites', safeId), {
      id: safeId,
      email: invite.email.trim().toLowerCase().slice(0, 160),
      display_name: invite.display_name.trim().slice(0, 100),
      course: invite.course.trim().slice(0, 80),
      assigned_by: invite.assigned_by.trim().toLowerCase().slice(0, 160),
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeClassRepRecord(
  rep: AssignedClassRepRecord
): Promise<void> {
  if (rep.kind === 'owner') return;
  const colName = rep.kind === 'uid' ? 'admins' : 'class_rep_invites';
  const safeId = sanitizeId(rep.kind === 'uid' && rep.uid ? rep.uid : rep.id);
  const path = `${colName}/${safeId}`;
  try {
    await deleteDoc(doc(db, colName, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCustomSubjects(): Promise<CustomSubjectRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'custom_subjects'), limit(120)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        category: String(data.category ?? 'Custom Academic Subjects'),
        course: String(data.course ?? 'All Courses'),
        created_by_uid: String(data.created_by_uid ?? ''),
        created_by_name: String(data.created_by_name ?? 'Student'),
        created_at: serializeTimestamp(data.created_at),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'custom_subjects');
  }
}

export async function createCustomSubject(
  subject: CustomSubjectRecord
): Promise<void> {
  const safeId = sanitizeId(subject.id);
  const path = `custom_subjects/${safeId}`;
  try {
    await setDoc(doc(db, 'custom_subjects', safeId), {
      id: safeId,
      name: subject.name.trim().slice(0, 100),
      category: subject.category.trim().slice(0, 100),
      course: subject.course.trim().slice(0, 80),
      created_by_uid: sanitizeId(subject.created_by_uid),
      created_by_name: subject.created_by_name.trim().slice(0, 100),
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomSubject(subjectId: string): Promise<void> {
  const safeId = sanitizeId(subjectId);
  const path = `custom_subjects/${safeId}`;
  try {
    await deleteDoc(doc(db, 'custom_subjects', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchFirestoreNotes(isRep: boolean, uid?: string): Promise<NoteRecord[]> {
  const notesRef = collection(db, 'notes');
  const results = new Map<string, NoteRecord>();

  try {
    if (isRep && uid) {
      const snap = await getDocs(query(notesRef, limit(80)));
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        results.set(docSnap.id, {
          id: docSnap.id,
          uploader_id: String(d.uploader_id ?? ''),
          uploader_name: String(d.uploader_name ?? 'Student'),
          course: String(d.course ?? ''),
          subject: String(d.subject ?? ''),
          semester: Number(d.semester ?? 1),
          unit: Number(d.unit ?? 1),
          title: String(d.title ?? ''),
          storage_path: String(d.storage_path ?? ''),
          file_type: (d.file_type as NoteRecord['file_type']) ?? 'pdf',
          file_size_kb: Number(d.file_size_kb ?? 100),
          status: (d.status as NoteStatus) ?? 'Pending',
          summary_preview: String(d.summary_preview ?? ''),
          created_at: serializeTimestamp(d.created_at),
          updated_at: serializeTimestamp(d.updated_at),
        });
      });
    } else {
      const approvedSnap = await getDocs(
        query(notesRef, where('status', '==', 'Approved'), limit(60))
      );
      approvedSnap.forEach((docSnap) => {
        const d = docSnap.data();
        results.set(docSnap.id, {
          id: docSnap.id,
          uploader_id: String(d.uploader_id ?? ''),
          uploader_name: String(d.uploader_name ?? 'Student'),
          course: String(d.course ?? ''),
          subject: String(d.subject ?? ''),
          semester: Number(d.semester ?? 1),
          unit: Number(d.unit ?? 1),
          title: String(d.title ?? ''),
          storage_path: String(d.storage_path ?? ''),
          file_type: (d.file_type as NoteRecord['file_type']) ?? 'pdf',
          file_size_kb: Number(d.file_size_kb ?? 100),
          status: (d.status as NoteStatus) ?? 'Approved',
          summary_preview: String(d.summary_preview ?? ''),
          created_at: serializeTimestamp(d.created_at),
          updated_at: serializeTimestamp(d.updated_at),
        });
      });

      if (uid) {
        const mySnap = await getDocs(
          query(notesRef, where('uploader_id', '==', uid), limit(30))
        );
        mySnap.forEach((docSnap) => {
          const d = docSnap.data();
          results.set(docSnap.id, {
            id: docSnap.id,
            uploader_id: String(d.uploader_id ?? ''),
            uploader_name: String(d.uploader_name ?? 'Student'),
            course: String(d.course ?? ''),
            subject: String(d.subject ?? ''),
            semester: Number(d.semester ?? 1),
            unit: Number(d.unit ?? 1),
            title: String(d.title ?? ''),
            storage_path: String(d.storage_path ?? ''),
            file_type: (d.file_type as NoteRecord['file_type']) ?? 'pdf',
            file_size_kb: Number(d.file_size_kb ?? 100),
            status: (d.status as NoteStatus) ?? 'Pending',
            summary_preview: String(d.summary_preview ?? ''),
            created_at: serializeTimestamp(d.created_at),
            updated_at: serializeTimestamp(d.updated_at),
          });
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notes');
  }

  return Array.from(results.values());
}

export async function createFirestoreNote(note: NoteRecord): Promise<void> {
  const path = `notes/${note.id}`;
  try {
    await setDoc(doc(db, 'notes', note.id), {
      id: note.id.slice(0, 128),
      uploader_id: note.uploader_id.slice(0, 128),
      uploader_name: note.uploader_name.slice(0, 100),
      course: note.course.slice(0, 80),
      subject: note.subject.slice(0, 120),
      semester: note.semester,
      unit: note.unit,
      title: note.title.slice(0, 180),
      storage_path: note.storage_path.slice(0, 300),
      file_type: note.file_type,
      file_size_kb: note.file_size_kb,
      status: note.status,
      summary_preview: note.summary_preview.slice(0, 1200),
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreNoteStatus(
  noteId: string,
  status: NoteStatus
): Promise<void> {
  const path = `notes/${noteId}`;
  try {
    await updateDoc(doc(db, 'notes', noteId), {
      status,
      updated_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserBookmarks(uid: string): Promise<BookmarkRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'bookmarks'), where('user_id', '==', uid), limit(100))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        user_id: String(data.user_id ?? uid),
        note_id: String(data.note_id ?? ''),
        created_at: serializeTimestamp(data.created_at),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookmarks');
  }
}

export async function saveFirestoreBookmark(
  userId: string,
  noteId: string
): Promise<void> {
  const bookmarkId = `${userId}_${noteId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `bookmarks/${bookmarkId}`;
  try {
    await setDoc(doc(db, 'bookmarks', bookmarkId), {
      user_id: userId,
      note_id: noteId,
      created_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFirestoreBookmark(
  userId: string,
  noteId: string
): Promise<void> {
  const bookmarkId = `${userId}_${noteId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `bookmarks/${bookmarkId}`;
  try {
    await deleteDoc(doc(db, 'bookmarks', bookmarkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchFirestoreReports(
  uid: string,
  isRep: boolean
): Promise<ReportRecord[]> {
  try {
    const q = isRep
      ? query(collection(db, 'reports'), limit(80))
      : query(collection(db, 'reports'), where('user_id', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        user_id: String(data.user_id ?? ''),
        reporter_name: String(data.reporter_name ?? 'Student'),
        note_id: String(data.note_id ?? ''),
        reason: String(data.reason ?? ''),
        status: (data.status as 'Open' | 'Resolved') ?? 'Open',
        created_at: serializeTimestamp(data.created_at),
        updated_at: serializeTimestamp(data.updated_at),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function createFirestoreReport(report: ReportRecord): Promise<void> {
  const path = `reports/${report.id}`;
  try {
    await setDoc(doc(db, 'reports', report.id), {
      user_id: report.user_id,
      reporter_name: report.reporter_name.slice(0, 100),
      note_id: report.note_id,
      reason: report.reason.slice(0, 500),
      status: 'Open',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resolveFirestoreReport(reportId: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status: 'Resolved',
      updated_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
