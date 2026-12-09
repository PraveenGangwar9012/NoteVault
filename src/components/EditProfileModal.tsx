import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  GraduationCap,
  Hash,
  Loader2,
  Phone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { COURSES, DEMO_USERS } from '../data/seedData';
import {
  formatDobDisplay,
  getInitials,
  validateImageSignature,
  validateProfileDetails,
} from '../utils/profileLogic';

export interface ProfileSavePayload {
  display_name: string;
  department: string;
  semester: number;
  dob: string;
  roll_number: string;
  phone: string;
  bio: string;
  avatar: string;
}

interface EditProfileModalProps {
  open: boolean;
  userEmail: string;
  userRole: string;
  initialProfile: ProfileSavePayload;
  onClose: () => void;
  onSave: (payload: ProfileSavePayload) => void | Promise<void>;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  open,
  userEmail,
  userRole,
  initialProfile,
  onClose,
  onSave,
}) => {
  const [displayName, setDisplayName] = useState(initialProfile.display_name);
  const [department, setDepartment] = useState(initialProfile.department);
  const [semester, setSemester] = useState(initialProfile.semester);
  const [dob, setDob] = useState(initialProfile.dob);
  const [rollNumber, setRollNumber] = useState(initialProfile.roll_number);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [bio, setBio] = useState(initialProfile.bio);
  const [avatar, setAvatar] = useState(initialProfile.avatar);

  const [avatarError, setAvatarError] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(initialProfile.display_name);
    setDepartment(initialProfile.department || COURSES[0]);
    setSemester(initialProfile.semester || 5);
    setDob(initialProfile.dob || '');
    setRollNumber(initialProfile.roll_number || '');
    setPhone(initialProfile.phone || '');
    setBio(initialProfile.bio || '');
    setAvatar(initialProfile.avatar || '');
    setAvatarError(false);
    setPhotoStatus(null);
    setFormError(null);
    setSaving(false);
  }, [open, initialProfile]);

  useEffect(() => {
    setAvatarError(false);
  }, [avatar]);

  if (!open) return null;

  const formattedDob = formatDobDisplay(dob);
  const initials = getInitials(displayName || 'Student');

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormError(null);
    setPhotoStatus(null);

    if (file.size > 3 * 1024 * 1024) {
      setFormError('Profile photo must be 3 MB or smaller.');
      e.target.value = '';
      return;
    }

    try {
      const headerBuffer = await file.slice(0, 32).arrayBuffer();
      const sigCheck = validateImageSignature(file.name, new Uint8Array(headerBuffer));
      if (!sigCheck.valid) {
        setFormError(sigCheck.error ?? 'Invalid image signature detected.');
        e.target.value = '';
        return;
      }

      setUploadingPhoto(true);
      const formData = new FormData();
      formData.append('avatar', file);

      const response = await fetch('/api/upload-avatar', {
        method: 'POST',
        body: formData,
      });
      const data = (await response.json()) as {
        ok?: boolean;
        avatar_url?: string;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.avatar_url) {
        setFormError(data.error ?? 'Unable to upload profile photo.');
        return;
      }

      setAvatar(data.avatar_url);
      setPhotoStatus('Photo verified & uploaded');
    } catch {
      setFormError('Network error while uploading profile photo.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPayload: ProfileSavePayload = {
      display_name: displayName.trim(),
      department: department.trim(),
      semester: Number(semester),
      dob: dob.trim(),
      roll_number: rollNumber.trim(),
      phone: phone.trim(),
      bio: bio.trim(),
      avatar: avatar.trim(),
    };

    const validationError = validateProfileDetails(trimmedPayload);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      await onSave(trimmedPayload);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
      data-testid="edit-profile-modal"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#131826] border border-slate-200 dark:border-indigo-500/35 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100 dark:border-slate-800/90">
          <div>
            <h2
              id="edit-profile-modal-title"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Edit Profile Details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize your profile photo, date of birth, academic program, and bio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile dialog"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Profile Photo Picker */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="relative shrink-0">
              {!avatarError && avatar ? (
                <img
                  src={avatar}
                  alt={displayName || 'Profile photo'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-indigo-500/35 shadow-sm"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 dark:from-indigo-500 dark:to-cyan-500 text-white text-xl font-bold flex items-center justify-center shadow-sm">
                  {initials}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                aria-label="Upload new profile photo"
                className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-[#5E5CE6] hover:bg-[#4F46E5] dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 flex items-center justify-center shadow-md cursor-pointer transition-colors disabled:opacity-60"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoSelect}
                  data-testid="profile-photo-input"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5E5CE6] hover:bg-[#4F46E5] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvatar(DEMO_USERS.student.avatar);
                    setPhotoStatus(null);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Student Preset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvatar(DEMO_USERS.classRep.avatar);
                    setPhotoStatus(null);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Class Rep Preset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvatar('');
                    setPhotoStatus(null);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Use Initials
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                PNG, JPG, or WebP up to 3 MB. Account: <span className="font-medium text-slate-700 dark:text-slate-300">{userEmail}</span> ({userRole})
              </p>
              {photoStatus && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{photoStatus}</span>
                </p>
              )}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              data-testid="profile-form-error"
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/40 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Core Identity & Personal Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-display-name"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <User className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
                <span>Full Name</span>
              </label>
              <input
                id="profile-display-name"
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                data-testid="profile-name-input"
                placeholder="Enter your full name"
                className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0D1220] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 dark:focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-dob"
                className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
                  <span>Date of Birth</span>
                </span>
                {formattedDob && (
                  <span className="text-[11px] font-medium text-indigo-600 dark:text-cyan-400 nv-tabular">
                    {formattedDob.age} yrs
                  </span>
                )}
              </label>
              <input
                id="profile-dob"
                type="date"
                value={dob}
                max={new Date().toISOString().slice(0, 10)}
                min="1940-01-01"
                onChange={(e) => setDob(e.target.value)}
                data-testid="profile-dob-input"
                className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0D1220] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 dark:focus:border-cyan-400 nv-tabular"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-roll"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Hash className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
                <span>Student ID / Roll Number</span>
              </label>
              <input
                id="profile-roll"
                type="text"
                maxLength={40}
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                data-testid="profile-roll-input"
                placeholder="e.g., CS2026-042"
                className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0D1220] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 dark:focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-phone"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Phone className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
                <span>Phone Number (Optional)</span>
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={24}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                data-testid="profile-phone-input"
                placeholder="e.g., +91 98765 43210"
                className="w-full h-10 px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0D1220] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 dark:focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-course"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <GraduationCap className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
                <span>Course / Academic Level</span>
              </label>
              <select
                id="profile-course"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                data-testid="profile-course-select"
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0D1220] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 dark:focus:border-cyan-400 cursor-pointer"
              >
                {COURSES.map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-semester"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
                <span>Current Semester</span>
              </label>
              <select
                id="profile-semester"
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                data-testid="profile-semester-select"
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0D1220] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 dark:focus:border-cyan-400 cursor-pointer"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Short Bio */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="profile-bio"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Academic Bio / Study Focus (Optional)
              </label>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 nv-tabular">
                {bio.length} / 240
              </span>
            </div>
            <textarea
              id="profile-bio"
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              data-testid="profile-bio-input"
              placeholder="e.g., Sharing structured notes for Operating Systems, Digital Electronics, and Java."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0D1220] border border-slate-200 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 dark:focus:border-cyan-400 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              data-testid="save-profile-btn"
              className="h-10 px-5 rounded-xl text-xs font-semibold text-white bg-[#5E5CE6] hover:bg-[#4F46E5] dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
