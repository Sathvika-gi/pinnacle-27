import {
  Bytes,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseDb } from '../lib/firebase';
import {
  MAX_PAYMENT_PROOF_BYTES,
  type CompressedPaymentProof,
} from '../utils/imageCompression';
import {
  validateCollegeName,
  validateDepartment,
  validateEmail,
  validateGender,
  validateInGameId,
  validatePersonName,
  validatePhone,
  validateTeamName,
  validateYearOfStudy,
  type Gender,
} from '../utils/validation';
import type { TeamMemberDetail } from '../types';

export interface RegistrationPayload {
  eventId: string;
  eventName: string;
  category: string;
  leadName: string;
  teamName?: string;
  memberDetails?: TeamMemberDetail[];
  /** Optional total team size cap (including leader) for validation. */
  maxMembers?: number;
  college: string;
  department: string;
  yearOfStudy: string;
  gender: Gender;
  email: string;
  phone: string;
  inGameId?: string;
  badmintonFormat?: string;
  participantUid?: string;
  paymentProof: CompressedPaymentProof;
}

export interface RegistrationResult {
  registrationId: string;
  createdAt: string;
}

export interface RegistrationGateStatus {
  open: boolean;
  pauseMessage: string;
}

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
  const gender = String(payload.gender ?? '').trim();
  const email = payload.email.trim();
  const phone = payload.phone.trim();
  const inGameId = payload.inGameId?.trim() ?? '';
  const badmintonFormat = payload.badmintonFormat?.trim() ?? '';
  const rawMemberDetails = payload.memberDetails ?? [];

  const maxExtraMembers =
    typeof payload.maxMembers === 'number' && Number.isFinite(payload.maxMembers)
      ? Math.max(0, Math.min(10, Math.floor(payload.maxMembers) - 1))
      : 10;

  if (rawMemberDetails.length > maxExtraMembers) {
    throw new Error(
      maxExtraMembers === 0
        ? 'This event does not allow additional team members.'
        : `You can add at most ${maxExtraMembers} additional participant${maxExtraMembers === 1 ? '' : 's'} for this event.`
    );
  }

  const memberDetails: TeamMemberDetail[] = rawMemberDetails.map((m) => ({
    name: String(m.name ?? '').trim(),
    phone: String(m.phone ?? '').trim(),
    college: String(m.college ?? '').trim(),
    department: String(m.department ?? '').trim(),
    yearOfStudy: String(m.yearOfStudy ?? '').trim(),
    gender: String(m.gender ?? '').trim() as Gender,
  }));

  if (!eventId || !eventName || !category) {
    throw new Error('Invalid event selection.');
  }
  const leadNameErr = validatePersonName(
    leadName,
    teamName || memberDetails.length > 0 ? 'Team lead name' : 'Participant name'
  );
  if (leadNameErr) throw new Error(leadNameErr);
  if (teamName) {
    const teamNameErr = validateTeamName(teamName);
    if (teamNameErr) throw new Error(teamNameErr);
  }
  for (let i = 0; i < memberDetails.length; i += 1) {
    const member = memberDetails[i];
    const labelPrefix = `Participant ${i + 2}`;
    const memberNameErr = validatePersonName(member.name, `${labelPrefix} name`);
    if (memberNameErr) throw new Error(memberNameErr);
    const memberPhoneErr = validatePhone(member.phone);
    if (memberPhoneErr) throw new Error(`${labelPrefix}: ${memberPhoneErr}`);
    const memberCollegeErr = validateCollegeName(member.college);
    if (memberCollegeErr) throw new Error(`${labelPrefix}: ${memberCollegeErr}`);
    const memberDeptErr = validateDepartment(member.department);
    if (memberDeptErr) throw new Error(`${labelPrefix}: ${memberDeptErr}`);
    if (member.yearOfStudy) {
      const memberYearErr = validateYearOfStudy(member.yearOfStudy);
      if (memberYearErr) throw new Error(`${labelPrefix}: ${memberYearErr}`);
    }
    const memberGenderErr = validateGender(member.gender);
    if (memberGenderErr) throw new Error(`${labelPrefix}: ${memberGenderErr}`);
  }
  const members = memberDetails.map((m) => m.name);
  const collegeErr = validateCollegeName(college);
  if (collegeErr) throw new Error(collegeErr);
  const deptErr = validateDepartment(department);
  if (deptErr) throw new Error(deptErr);
  const yearErr = validateYearOfStudy(yearOfStudy);
  if (yearErr) throw new Error(yearErr);
  const genderErr = validateGender(gender);
  if (genderErr) throw new Error(genderErr);
  const emailErr = validateEmail(email);
  if (emailErr) throw new Error(emailErr);
  const phoneErr = validatePhone(phone);
  if (phoneErr) throw new Error(phoneErr);
  if (inGameId) {
    const inGameErr = validateInGameId(inGameId);
    if (inGameErr) throw new Error(inGameErr);
  }
  const participantUid = payload.participantUid?.trim() ?? '';
  if (!participantUid) {
    throw new Error('Please sign in before submitting your registration.');
  }
  const proof = payload.paymentProof;
  if (!proof || !proof.bytes || proof.bytes.byteLength === 0) {
    throw new Error('Please attach a proof of payment screenshot.');
  }
  if (proof.bytes.byteLength > MAX_PAYMENT_PROOF_BYTES) {
    throw new Error('Compressed payment proof exceeds the maximum allowed document size.');
  }

  const db = getFirebaseDb();
  const gate = await getRegistrationSettings();
  if (!gate.open) {
    throw new Error(
      gate.pauseMessage ||
        'New registrations are currently paused by the organizers. Please check back later.'
    );
  }

  // Guard against duplicate registrations for the same event by the same user
  const existingSnap = await getDocs(
    query(
      collection(db, 'registrations'),
      where('participantUid', '==', participantUid),
      where('eventId', '==', eventId)
    )
  );
  if (!existingSnap.empty) {
    throw new Error(
      'You are already registered for this event. View your registration on the dashboard.'
    );
  }

  const registrationId = generateRegistrationId();
  const proofId = registrationId;

  const registrationRecord: Record<string, unknown> = {
    id: registrationId,
    eventId,
    eventName,
    category,
    leadName,
    college,
    department,
    yearOfStudy,
    gender,
    email,
    phone,
    participantUid,
    paymentProofId: proofId,
    createdAt: serverTimestamp(),
  };

  if (teamName) registrationRecord.teamName = teamName;
  if (memberDetails.length > 0) {
    registrationRecord.memberDetails = memberDetails;
    registrationRecord.members = members;
  }
  if (inGameId) registrationRecord.inGameId = inGameId;
  if (badmintonFormat) registrationRecord.badmintonFormat = badmintonFormat;

  const paymentProofRecord: Record<string, unknown> = {
    id: proofId,
    registrationId,
    eventId,
    eventName,
    participantUid,
    fileName: (proof.fileName || 'payment-proof').slice(0, 255),
    mimeType: proof.mimeType,
    originalSize: Math.round(proof.originalSize),
    compressedSize: proof.bytes.byteLength,
    width: Math.round(proof.width),
    height: Math.round(proof.height),
    data: Bytes.fromUint8Array(proof.bytes),
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'payment_proofs', proofId), paymentProofRecord);
  batch.set(doc(db, 'registrations', registrationId), registrationRecord);
  await batch.commit();

  return {
    registrationId,
    createdAt: new Date().toISOString(),
  };
}

export interface UpdateRegistrationMembersInput {
  registrationId: string;
  teamName?: string;
  memberDetails: TeamMemberDetail[];
  maxMembers?: number;
}

export async function updateRegistrationMembers(
  input: UpdateRegistrationMembersInput
): Promise<{
  teamName?: string;
  memberDetails: TeamMemberDetail[];
  members: string[];
}> {
  const registrationId = input.registrationId.trim();
  if (!registrationId) {
    throw new Error('Missing registration ID.');
  }

  const gate = await getRegistrationSettings();
  if (!gate.open) {
    throw new Error(
      gate.pauseMessage ||
        'Registrations are currently paused. Team members can no longer be edited.'
    );
  }

  const teamName = input.teamName?.trim() ?? '';
  if (teamName) {
    const teamNameErr = validateTeamName(teamName);
    if (teamNameErr) throw new Error(teamNameErr);
  }

  const maxExtraMembers =
    typeof input.maxMembers === 'number' && Number.isFinite(input.maxMembers)
      ? Math.max(0, Math.min(10, Math.floor(input.maxMembers) - 1))
      : 10;

  if (input.memberDetails.length > maxExtraMembers) {
    throw new Error(
      maxExtraMembers === 0
        ? 'This event does not allow additional team members.'
        : `You can add at most ${maxExtraMembers} additional participant${maxExtraMembers === 1 ? '' : 's'} for this event.`
    );
  }

  const memberDetails: TeamMemberDetail[] = input.memberDetails.map((m) => ({
    name: String(m.name ?? '').trim(),
    phone: String(m.phone ?? '').trim(),
    college: String(m.college ?? '').trim(),
    department: String(m.department ?? '').trim(),
    yearOfStudy: String(m.yearOfStudy ?? '').trim(),
    gender: String(m.gender ?? '').trim() as Gender,
  }));

  for (let i = 0; i < memberDetails.length; i += 1) {
    const member = memberDetails[i];
    const labelPrefix = `Participant ${i + 2}`;
    const memberNameErr = validatePersonName(member.name, `${labelPrefix} name`);
    if (memberNameErr) throw new Error(memberNameErr);
    const memberPhoneErr = validatePhone(member.phone);
    if (memberPhoneErr) throw new Error(`${labelPrefix}: ${memberPhoneErr}`);
    const memberCollegeErr = validateCollegeName(member.college);
    if (memberCollegeErr) throw new Error(`${labelPrefix}: ${memberCollegeErr}`);
    const memberDeptErr = validateDepartment(member.department);
    if (memberDeptErr) throw new Error(`${labelPrefix}: ${memberDeptErr}`);
    if (member.yearOfStudy) {
      const memberYearErr = validateYearOfStudy(member.yearOfStudy);
      if (memberYearErr) throw new Error(`${labelPrefix}: ${memberYearErr}`);
    }
    const memberGenderErr = validateGender(member.gender);
    if (memberGenderErr) throw new Error(`${labelPrefix}: ${memberGenderErr}`);
  }

  const members = memberDetails.map((m) => m.name);
  const db = getFirebaseDb();
  const updatePayload: Record<string, unknown> = {
    memberDetails,
    members,
  };
  if (teamName) {
    updatePayload.teamName = teamName;
  }

  await updateDoc(doc(db, 'registrations', registrationId), updatePayload);

  return {
    teamName: teamName || undefined,
    memberDetails,
    members,
  };
}
