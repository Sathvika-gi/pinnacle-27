import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getFirebaseDb } from '../lib/firebase';

export interface RegistrationPayload {
  eventId: string;
  eventName: string;
  category: string;
  leadName: string;
  teamName?: string;
  members?: string[];
  college: string;
  department: string;
  yearOfStudy: string;
  email: string;
  phone: string;
  inGameId?: string;
  badmintonFormat?: string;
  participantUid?: string;
}

export interface RegistrationResult {
  registrationId: string;
  createdAt: string;
}

export interface RegistrationGateStatus {
  open: boolean;
  pauseMessage: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateRegistrationId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PIN27-${timestamp}-${suffix}`;
}

export async function getRegistrationSettings(): Promise<RegistrationGateStatus> {
  try {
    const db = getFirebaseDb();
    const snap = await getDoc(doc(db, 'settings', 'registrations'));
    if (!snap.exists()) {
      return { open: true, pauseMessage: '' };
    }
    const data = snap.data();
    return {
      open: data.open !== false,
      pauseMessage: typeof data.pauseMessage === 'string' ? data.pauseMessage : '',
    };
  } catch {
    // If settings doc cannot be read yet (or env vars missing), default to open
    // so submitRegistration surfaces any real config/rules error cleanly.
    return { open: true, pauseMessage: '' };
  }
}

export async function submitRegistration(
  payload: RegistrationPayload
): Promise<RegistrationResult> {
  const eventId = payload.eventId.trim();
  const eventName = payload.eventName.trim();
  const category = payload.category.trim();
  const leadName = payload.leadName.trim();
  const teamName = payload.teamName?.trim() ?? '';
  const college = payload.college.trim();
  const department = payload.department.trim();
  const yearOfStudy = payload.yearOfStudy.trim();
  const email = payload.email.trim();
  const phone = payload.phone.trim();
  const inGameId = payload.inGameId?.trim() ?? '';
  const badmintonFormat = payload.badmintonFormat?.trim() ?? '';
  const members = (payload.members ?? [])
    .map((m) => m.trim())
    .filter((m) => m.length > 0);

  if (!eventId || !eventName || !category) {
    throw new Error('Invalid event selection.');
  }
  if (leadName.length < 2) {
    throw new Error('Participant or team lead name is required.');
  }
  if (college.length < 2 || department.length < 2 || !yearOfStudy) {
    throw new Error('College, department, and year of study are required.');
  }
  if (!EMAIL_RE.test(email)) {
    throw new Error('Please provide a valid email address.');
  }
  if (phone.replace(/\D/g, '').length < 7) {
    throw new Error('Please provide a valid phone number.');
  }

  const db = getFirebaseDb();
  const gate = await getRegistrationSettings();
  if (!gate.open) {
    throw new Error(
      gate.pauseMessage ||
        'New registrations are currently paused by the organizers. Please check back later.'
    );
  }

  const registrationId = generateRegistrationId();

  const record: Record<string, unknown> = {
    id: registrationId,
    eventId,
    eventName,
    category,
    leadName,
    college,
    department,
    yearOfStudy,
    email,
    phone,
    createdAt: serverTimestamp(),
  };

  if (teamName) record.teamName = teamName;
  if (members.length > 0) record.members = members;
  if (inGameId) record.inGameId = inGameId;
  if (badmintonFormat) record.badmintonFormat = badmintonFormat;
  if (payload.participantUid) record.participantUid = payload.participantUid;

  await setDoc(doc(db, 'registrations', registrationId), record);

  return {
    registrationId,
    createdAt: new Date().toISOString(),
  };
}
