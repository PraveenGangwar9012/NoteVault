export type AllowedImageType = 'png' | 'jpg' | 'webp';

export interface ImageSignatureResult {
  valid: boolean;
  detectedType?: AllowedImageType;
  mimeType?: string;
  error?: string;
}

export interface ProfileDetailsInput {
  display_name: string;
  department: string;
  semester: number;
  dob?: string;
  roll_number?: string;
  phone?: string;
  bio?: string;
  avatar?: string;
}

export interface FormattedDob {
  formatted: string;
  age: number;
}

export const IMAGE_SECURITY_REJECTION_MESSAGE =
  'Invalid image file signature detected: please upload a genuine PNG, JPG, or WebP photo.';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function matchesPrefix(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i += 1) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

function isWebpSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  // RIFF....WEBP
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

/**
 * Inspects image magic bytes (not just filename extension) to verify genuine PNG, JPEG, or WebP files.
 */
export function validateImageSignature(
  filename: string,
  bytes: Uint8Array
): ImageSignatureResult {
  const lower = filename.trim().toLowerCase();
  const extMatch = lower.match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';

  if (!['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    return {
      valid: false,
      error: 'Unsupported image format. Only .png, .jpg, .jpeg, and .webp photos are allowed.',
    };
  }

  if (bytes.length < 12) {
    return {
      valid: false,
      error: IMAGE_SECURITY_REJECTION_MESSAGE,
    };
  }

  // Explicitly block Windows PE (MZ), ELF, Mach-O, or ZIP/script headers spoofed as image
  const isMzExe = bytes[0] === 0x4d && bytes[1] === 0x5a;
  const isElf =
    bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46;
  if (isMzExe || isElf) {
    return {
      valid: false,
      error: IMAGE_SECURITY_REJECTION_MESSAGE,
    };
  }

  if (ext === 'png') {
    if (!matchesPrefix(bytes, PNG_MAGIC)) {
      return { valid: false, error: IMAGE_SECURITY_REJECTION_MESSAGE };
    }
    return { valid: true, detectedType: 'png', mimeType: 'image/png' };
  }

  if (ext === 'jpg' || ext === 'jpeg') {
    if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) {
      return { valid: false, error: IMAGE_SECURITY_REJECTION_MESSAGE };
    }
    return { valid: true, detectedType: 'jpg', mimeType: 'image/jpeg' };
  }

  if (ext === 'webp') {
    if (!isWebpSignature(bytes)) {
      return { valid: false, error: IMAGE_SECURITY_REJECTION_MESSAGE };
    }
    return { valid: true, detectedType: 'webp', mimeType: 'image/webp' };
  }

  return { valid: false, error: IMAGE_SECURITY_REJECTION_MESSAGE };
}

export function isValidIsoDate(dob: string, referenceDate: Date = new Date()): string | null {
  const trimmed = dob.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return 'Date of birth must be in YYYY-MM-DD format.';
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1940 || month < 1 || month > 12 || day < 1 || day > 31) {
    return 'Please enter a valid date of birth.';
  }

  const constructed = new Date(year, month - 1, day);
  if (
    constructed.getFullYear() !== year ||
    constructed.getMonth() !== month - 1 ||
    constructed.getDate() !== day
  ) {
    return 'Please enter a valid calendar date.';
  }

  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  if (constructed > todayStart) {
    return 'Date of birth cannot be in the future.';
  }

  return null;
}

export function validateProfileDetails(
  input: ProfileDetailsInput,
  referenceDate: Date = new Date()
): string | null {
  const name = input.display_name.trim();
  if (name.length < 2 || name.length > 100) {
    return 'Full name must be between 2 and 100 characters.';
  }

  const dept = input.department.trim();
  if (dept.length < 2 || dept.length > 100) {
    return 'Please select a valid course or academic program.';
  }

  if (!Number.isInteger(input.semester) || input.semester < 1 || input.semester > 8) {
    return 'Semester must be between 1 and 8.';
  }

  if (input.dob && input.dob.trim().length > 0) {
    const dobErr = isValidIsoDate(input.dob, referenceDate);
    if (dobErr) return dobErr;
  }

  if (input.roll_number && input.roll_number.trim().length > 40) {
    return 'Student ID / Roll Number must be 40 characters or fewer.';
  }

  if (input.phone && input.phone.trim().length > 24) {
    return 'Phone number must be 24 characters or fewer.';
  }

  if (input.bio && input.bio.trim().length > 240) {
    return 'Short bio must be 240 characters or fewer.';
  }

  if (input.avatar && input.avatar.trim().length > 300) {
    return 'Profile photo path exceeds allowed length.';
  }

  return null;
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats an ISO YYYY-MM-DD date of birth without UTC timezone drift,
 * returning e.g. { formatted: 'Aug 19, 2003', age: 22 }.
 */
export function formatDobDisplay(
  dob?: string,
  referenceDate: Date = new Date()
): FormattedDob | null {
  if (!dob || !dob.trim()) return null;
  if (isValidIsoDate(dob, referenceDate) !== null) return null;

  const [yearStr, monthStr, dayStr] = dob.trim().split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const formatted = `${MONTH_SHORT[month - 1]} ${day}, ${year}`;

  let age = referenceDate.getFullYear() - year;
  const currentMonth = referenceDate.getMonth() + 1;
  const currentDay = referenceDate.getDate();
  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age -= 1;
  }

  return { formatted, age: Math.max(0, age) };
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'NV';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
