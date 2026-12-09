export type NoteStatus = 'Approved' | 'Pending' | 'Rejected';

export type AllowedFileType = 'pdf' | 'docx' | 'pptx';

export type UserRole = 'Student Contributor' | 'Class Representative';

export type NavSection =
  | 'browse'
  | 'upload'
  | 'library'
  | 'review'
  | 'admin'
  | 'settings'
  | 'details';

export interface NotePreviewSection {
  heading: string;
  bullets: string[];
}

export interface NoteRecord {
  id: string;
  uploader_id: string;
  uploader_name: string;
  course: string;
  subject: string;
  semester: number;
  unit: number;
  title: string;
  storage_path: string;
  file_type: AllowedFileType;
  file_size_kb: number;
  status: NoteStatus;
  summary_preview: string;
  created_at: string;
  updated_at: string;
  downloads?: number;
  pages?: number;
  sections?: NotePreviewSection[];
}

export interface BookmarkRecord {
  id: string;
  user_id: string;
  note_id: string;
  created_at: string;
}

export interface ReportRecord {
  id: string;
  user_id: string;
  reporter_name: string;
  note_id: string;
  reason: string;
  status: 'Open' | 'Resolved';
  created_at: string;
  updated_at: string;
}

export interface StudyHelperResult {
  summary: string;
  keyTopics: string[];
  examTips: string[];
  practiceQuestions: string[];
  sourceMode: 'gemini-api' | 'labelled-mock';
  modelLabel: string;
}

export interface FilterState {
  search: string;
  course: string;
  semester: string;
  subject: string;
  unit: string;
  status: string;
}

export type ClassRepAppealStatus = 'Pending' | 'Approved' | 'Declined';

export interface ClassRepAppealRecord {
  id: string;
  applicant_uid: string;
  applicant_name: string;
  applicant_email: string;
  course: string;
  semester: number;
  reason: string;
  status: ClassRepAppealStatus;
  created_at: string;
  updated_at: string;
}

export interface AssignedClassRepRecord {
  id: string;
  email: string;
  display_name: string;
  course: string;
  assigned_by: string;
  kind: 'owner' | 'uid' | 'invite';
  uid?: string;
  created_at: string;
}

export interface CustomSubjectRecord {
  id: string;
  name: string;
  category: string;
  course: string;
  created_by_uid: string;
  created_by_name: string;
  created_at: string;
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  display_name: string;
  department: string;
  semester: number;
  onboarding_completed: boolean;
  requested_role: UserRole;
  avatar?: string;
  dob?: string;
  roll_number?: string;
  phone?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

export interface CampusAccountSession {
  uid: string;
  email: string;
  displayName: string;
  avatar?: string;
  provider: 'google' | 'campus';
}

