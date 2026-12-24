export const ALLOWED_YEARS_OF_STUDY = [
  'I Year',
  'II Year',
  'III Year',
  'IV Year',
  'PG',
] as const;

export const ALLOWED_GENDERS = [
  'Male',
  'Female',
  'Do not disclose',
] as const;

export type Gender = (typeof ALLOWED_GENDERS)[number];

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const DIGITS_ONLY_RE = /^\d+$/;
const PERSON_NAME_RE = /^[\p{L}\s.'-]+$/u;
const HAS_LETTER_RE = /\p{L}/gu;
const HAS_ALNUM_RE = /[\p{L}\d]/u;
const TEAM_NAME_RE = /^[\p{L}\d\s\-_.'&]+$/u;
const INSTITUTION_RE = /^[\p{L}\d\s.,\-&'()/]+$/u;
const IN_GAME_ID_RE = /^[\p{L}\d\s\-_.#,/:@]+$/u;

export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10);
}

export function validatePersonName(value: string, label = 'Name'): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return `${label} is required.`;
  }
  if (trimmed.length < 2) {
    return `${label} must be at least 2 characters.`;
  }
  if (trimmed.length > 80) {
    return `${label} must be 80 characters or fewer.`;
  }
  if (!PERSON_NAME_RE.test(trimmed)) {
    return `${label} can only contain letters, spaces, dots, hyphens, and apostrophes.`;
  }
  const letters = trimmed.match(HAS_LETTER_RE) ?? [];
  if (letters.length < 2) {
    return `${label} must contain at least 2 letters.`;
  }
  return null;
}

export function validateTeamName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Team name is required.';
  }
  if (trimmed.length < 2) {
    return 'Team name must be at least 2 characters.';
  }
  if (trimmed.length > 60) {
    return 'Team name must be 60 characters or fewer.';
  }
  if (!TEAM_NAME_RE.test(trimmed) || !HAS_ALNUM_RE.test(trimmed)) {
    return 'Team name contains invalid characters.';
  }
  return null;
}

export function validateCollegeName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'College name is required.';
  }
  if (trimmed.length < 2) {
    return 'College name must be at least 2 characters.';
  }
  if (trimmed.length > 120) {
    return 'College name must be 120 characters or fewer.';
  }
  if (!INSTITUTION_RE.test(trimmed)) {
    return 'College name contains invalid characters.';
  }
  const letters = trimmed.match(HAS_LETTER_RE) ?? [];
  if (letters.length < 2) {
    return 'Please enter a valid college name.';
  }
  return null;
}

export function validateDepartment(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Department is required.';
  }
  if (trimmed.length < 2) {
    return 'Department must be at least 2 characters.';
  }
  if (trimmed.length > 80) {
    return 'Department must be 80 characters or fewer.';
  }
  if (!INSTITUTION_RE.test(trimmed)) {
    return 'Department contains invalid characters.';
  }
  const letters = trimmed.match(HAS_LETTER_RE) ?? [];
  if (letters.length < 2) {
    return 'Please enter a valid department name.';
  }
  return null;
}

export function validateYearOfStudy(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || !(ALLOWED_YEARS_OF_STUDY as readonly string[]).includes(trimmed)) {
    return 'Please select a valid year of study.';
  }
  return null;
}

export function validateGender(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || !(ALLOWED_GENDERS as readonly string[]).includes(trimmed)) {
    return 'Please select a valid gender option.';
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (trimmed.length > 254 || trimmed.includes('..') || !EMAIL_RE.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Phone number is required.';
  }
  if (!DIGITS_ONLY_RE.test(trimmed)) {
    return 'Phone number must contain numbers only.';
  }
  if (trimmed.length !== 10) {
    return 'Please enter a valid 10-digit mobile number.';
  }
  return null;
}

export function validateInGameId(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'In-game ID is required.';
  }
  if (trimmed.length < 3) {
    return 'In-game ID must be at least 3 characters.';
  }
  if (trimmed.length > 200) {
    return 'In-game ID must be 200 characters or fewer.';
  }
  if (!IN_GAME_ID_RE.test(trimmed) || !HAS_ALNUM_RE.test(trimmed)) {
    return 'In-game ID contains invalid characters.';
  }
  return null;
}
