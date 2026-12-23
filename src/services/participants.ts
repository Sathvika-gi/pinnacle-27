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
import type {
  EventScheduleOverride,
  ParticipantProfile,
  ParticipantRegistration,
} from '../types';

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
}

export async function saveParticipantProfile(
  input: SaveParticipantProfileInput
): Promise<ParticipantProfile> {
  const displayName = input.displayName.trim();
  const college = input.college.trim();
  const phone = input.phone.trim();
  const yearOfStudy = input.yearOfStudy.trim();
  const department = input.department?.trim() ?? '';
  const email = input.email.trim();

  if (displayName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (college.length < 2) {
    throw new Error('Please enter your college name.');
  }
  if (phone.replace(/\D/g, '').length < 7) {
    throw new Error('Please enter a valid phone number.');
  }
  if (!yearOfStudy) {
    throw new Error('Please select your year of study.');
  }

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
    college: String(d.college ?? ''),
    department: String(d.department ?? ''),
    yearOfStudy: String(d.yearOfStudy ?? ''),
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
