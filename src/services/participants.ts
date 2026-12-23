import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseDb } from '../lib/firebase';
import {
  ALLOWED_GENDERS,
  validateCollegeName,
  validateGender,
  validatePersonName,
  validatePhone,
  validateYearOfStudy,
  type Gender,
} from '../utils/validation';
import type {
  EventScheduleOverride,
  ParticipantProfile,
  ParticipantRegistration,
  TeamMemberDetail,
} from '../types';

function parseGender(value: unknown): Gender | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return (ALLOWED_GENDERS as readonly string[]).includes(trimmed)
    ? (trimmed as Gender)
    : undefined;
}

function parseMemberDetails(value: unknown): TeamMemberDetail[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const parsed: TeamMemberDetail[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const name = typeof m.name === 'string' ? m.name.trim() : '';
    if (!name) continue;
    parsed.push({
      name,
      phone: typeof m.phone === 'string' ? m.phone.trim() : '',
      college: typeof m.college === 'string' ? m.college.trim() : '',
      department: typeof m.department === 'string' ? m.department.trim() : '',
      yearOfStudy: typeof m.yearOfStudy === 'string' ? m.yearOfStudy.trim() : undefined,
      gender: parseGender(m.gender) ?? 'Do not disclose',
    });
  }
  return parsed.length > 0 ? parsed : undefined;
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

export async function getParticipantProfile(
  uid: string
): Promise<ParticipantProfile | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'participants', uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  const college = typeof d.college === 'string' ? d.college.trim() : '';
  const phone = typeof d.phone === 'string' ? d.phone.trim() : '';
  const yearOfStudy = typeof d.yearOfStudy === 'string' ? d.yearOfStudy.trim() : '';
  const profileComplete =
    Boolean(d.profileComplete) ||
    (college.length >= 2 && phone.replace(/\D/g, '').length >= 7 && yearOfStudy.length > 0);

  return {
    uid: String(d.uid ?? uid),
    email: String(d.email ?? ''),
    displayName: String(d.displayName ?? ''),
    photoURL: typeof d.photoURL === 'string' ? d.photoURL : null,
    phone,
    college,
    yearOfStudy,
    department: typeof d.department === 'string' ? d.department : '',
    gender: parseGender(d.gender),
    profileComplete,
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  };
}

export interface SaveParticipantProfileInput {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  phone: string;
  college: string;
  yearOfStudy: string;
  department?: string;
  gender: Gender;
}

export async function saveParticipantProfile(
  input: SaveParticipantProfileInput
): Promise<ParticipantProfile> {
  const displayName = input.displayName.trim();
  const college = input.college.trim();
  const phone = input.phone.trim();
  const yearOfStudy = input.yearOfStudy.trim();
  const department = input.department?.trim() ?? '';
  const gender = String(input.gender ?? '').trim();
  const email = input.email.trim();

  const nameErr = validatePersonName(displayName, 'Full name');
  if (nameErr) throw new Error(nameErr);
  const collegeErr = validateCollegeName(college);
  if (collegeErr) throw new Error(collegeErr);
  const phoneErr = validatePhone(phone);
  if (phoneErr) throw new Error(phoneErr);
  const yearErr = validateYearOfStudy(yearOfStudy);
  if (yearErr) throw new Error(yearErr);
  const genderErr = validateGender(gender);
  if (genderErr) throw new Error(genderErr);

  const db = getFirebaseDb();
  const ref = doc(db, 'participants', input.uid);

  const payload: Record<string, unknown> = {
    uid: input.uid,
    email,
    displayName,
    photoURL: input.photoURL,
    phone,
    college,
    yearOfStudy,
    department,
    gender,
    profileComplete: true,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      payload.createdAt = serverTimestamp();
    }
  } catch {
    // Ignore read error here so setDoc can still proceed and surface any real write error
    payload.createdAt = serverTimestamp();
  }

  await setDoc(ref, payload, { merge: true });

  return {
    uid: input.uid,
    email,
    displayName,
    photoURL: input.photoURL,
    phone,
    college,
    yearOfStudy,
    department,
    gender: gender as Gender,
    profileComplete: true,
    updatedAt: new Date().toISOString(),
  };
}

function mapRegistrationDoc(id: string, d: Record<string, unknown>): ParticipantRegistration {
  return {
    id,
    eventId: String(d.eventId ?? ''),
    eventName: String(d.eventName ?? ''),
    category: String(d.category ?? ''),
    leadName: String(d.leadName ?? ''),
    teamName: typeof d.teamName === 'string' ? d.teamName : undefined,
    members: Array.isArray(d.members) ? d.members.map(String) : undefined,
    memberDetails: parseMemberDetails(d.memberDetails),
    college: String(d.college ?? ''),
    department: String(d.department ?? ''),
    yearOfStudy: String(d.yearOfStudy ?? ''),
    gender: parseGender(d.gender),
    email: String(d.email ?? ''),
    phone: String(d.phone ?? ''),
    inGameId: typeof d.inGameId === 'string' ? d.inGameId : undefined,
    badmintonFormat:
      typeof d.badmintonFormat === 'string' ? d.badmintonFormat : undefined,
    participantUid: typeof d.participantUid === 'string' ? d.participantUid : undefined,
    verified: d.verified === true,
    createdAt: toIso(d.createdAt),
  };
}

export async function getParticipantRegistrations(
  uid: string,
  email?: string | null
): Promise<ParticipantRegistration[]> {
  const db = getFirebaseDb();
  const byId = new Map<string, ParticipantRegistration>();

  try {
    const uidSnap = await getDocs(
      query(collection(db, 'registrations'), where('participantUid', '==', uid))
    );
    for (const docSnap of uidSnap.docs) {
      byId.set(docSnap.id, mapRegistrationDoc(docSnap.id, docSnap.data()));
    }
  } catch (err) {
    console.warn('Could not query registrations by participantUid:', err);
  }

  // Fallback merge for any older registrations created with the same Google email
  if (email && email.trim().length > 0) {
    try {
      const emailSnap = await getDocs(
        query(collection(db, 'registrations'), where('email', '==', email.trim()))
      );
      for (const docSnap of emailSnap.docs) {
        if (!byId.has(docSnap.id)) {
          byId.set(docSnap.id, mapRegistrationDoc(docSnap.id, docSnap.data()));
        }
      }
    } catch {
      // Ignore fallback query errors
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });
}

export async function getEventScheduleOverrides(): Promise<
  Record<string, EventScheduleOverride>
> {
  try {
    const db = getFirebaseDb();
    const snap = await getDocs(collection(db, 'event_schedules'));
    const map: Record<string, EventScheduleOverride> = {};
    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      map[docSnap.id] = {
        eventId: docSnap.id,
        venue: typeof d.venue === 'string' ? d.venue.trim() : '',
        time: typeof d.time === 'string' ? d.time.trim() : '',
        date: typeof d.date === 'string' ? d.date.trim() : undefined,
        updatedAt: toIso(d.updatedAt),
      };
    }
    return map;
  } catch {
    return {};
  }
}
