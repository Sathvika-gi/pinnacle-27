import type { TeamMemberDetail } from '../types';

export interface FirebaseAdminStatus {
  configured: boolean;
  projectId: string | null;
  clientEmailConfigured: boolean;
  privateKeyConfigured: boolean;
  missingEnvKeys: string[];
  error: string | null;
}

export interface AdminRegistrationSettings {
  open: boolean;
  pauseMessage: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface AdminOverview {
  adminStatus: FirebaseAdminStatus;
  settings: AdminRegistrationSettings;
  counts: {
    registrations: number;
    users: number;
    auditLogs: number;
  };
  serverTime: string;
}

export interface AdminRegistrationRecord {
  id: string;
  eventId: string;
  eventName: string;
  category: string;
  leadName: string;
  gender?: string;
  teamName?: string;
  members?: string[];
  memberDetails?: TeamMemberDetail[];
  college: string;
  department: string;
  yearOfStudy: string;
  email: string;
  phone: string;
  inGameId?: string;
  badmintonFormat?: string;
  participantUid?: string;
  paymentProofId?: string;
  createdAt: string | null;
}

export interface PaymentProofRecord {
  id: string;
  registrationId: string;
  eventId: string;
  eventName: string;
  participantUid: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  dataUrl: string;
  createdAt: string | null;
}

export interface AdminAuthUserRecord {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  disabled: boolean;
  providerIds: string[];
  createdAt: string | null;
  lastSignInAt: string | null;
}

export interface AdminAuditLogRecord {
  id: string;
  action: string;
  targetId: string | null;
  targetLabel: string | null;
  details: string | null;
  actor: string;
  createdAt: string | null;
}

const TOKEN_STORAGE_KEY = 'pinnacle27_super_admin_token';

export function getStoredAdminToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (e.g., restricted browsing contexts)
  }
}

async function adminRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const authToken = token ?? getStoredAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(path, { ...options, headers });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error(`Unexpected response from server (${res.status}).`);
  }

  if (!res.ok || data.ok === false) {
    const err = new Error(
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}.`
    ) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return data as T;
}

export async function adminLogin(password: string): Promise<{ token: string; expiresAt: string }> {
  const data = await adminRequest<{ ok: true; token: string; expiresAt: string }>(
    '/api/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ password }),
    },
    null
  );
  setStoredAdminToken(data.token);
  return { token: data.token, expiresAt: data.expiresAt };
}

export async function verifyAdminSession(): Promise<{ adminStatus: FirebaseAdminStatus }> {
  const data = await adminRequest<{ ok: true; adminStatus: FirebaseAdminStatus }>(
    '/api/admin/session'
  );
  return { adminStatus: data.adminStatus };
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const data = await adminRequest<{ ok: true } & AdminOverview>('/api/admin/overview');
  return {
    adminStatus: data.adminStatus,
    settings: data.settings,
    counts: data.counts,
    serverTime: data.serverTime,
  };
}

export async function updateRegistrationSettings(
  open: boolean,
  pauseMessage: string
): Promise<AdminRegistrationSettings> {
  const data = await adminRequest<{ ok: true; settings: AdminRegistrationSettings }>(
    '/api/admin/settings',
    {
      method: 'PATCH',
      body: JSON.stringify({ open, pauseMessage }),
    }
  );
  return data.settings;
}

export async function fetchAdminRegistrations(): Promise<AdminRegistrationRecord[]> {
  const data = await adminRequest<{ ok: true; registrations: AdminRegistrationRecord[] }>(
    '/api/admin/registrations'
  );
  return data.registrations;
}

export async function fetchAdminPaymentProof(
  proofId: string,
  token?: string | null
): Promise<PaymentProofRecord> {
  const data = await adminRequest<{ ok: true; proof: PaymentProofRecord }>(
    `/api/admin/payment-proofs/${encodeURIComponent(proofId)}`,
    {},
    token
  );
  return data.proof;
}

export async function deleteAdminRegistration(id: string): Promise<void> {
  await adminRequest<{ ok: true }>(`/api/admin/registrations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface AdminUsersResponse {
  users: AdminAuthUserRecord[];
  authEnabled: boolean;
  notice?: string;
}

export async function fetchAdminUsers(): Promise<AdminUsersResponse> {
  const data = await adminRequest<{
    ok: true;
    users: AdminAuthUserRecord[];
    authEnabled?: boolean;
    notice?: string;
  }>('/api/admin/users');
  return {
    users: data.users,
    authEnabled: data.authEnabled !== false,
    notice: data.notice,
  };
}

export interface DeleteAdminUserResult {
  uid: string;
  deletedAuthUser: boolean;
  deletedProfile: boolean;
  deletedRegistrations: number;
  deletedRegistrationIds: string[];
}

export async function deleteAdminUser(uid: string): Promise<DeleteAdminUserResult> {
  const data = await adminRequest<{
    ok: true;
    uid: string;
    deletedAuthUser: boolean;
    deletedProfile: boolean;
    deletedRegistrations: number;
    deletedRegistrationIds: string[];
  }>(`/api/admin/users/${encodeURIComponent(uid)}`, {
    method: 'DELETE',
  });
  return {
    uid: data.uid,
    deletedAuthUser: data.deletedAuthUser,
    deletedProfile: data.deletedProfile,
    deletedRegistrations: data.deletedRegistrations,
    deletedRegistrationIds: data.deletedRegistrationIds ?? [],
  };
}

export async function fetchAdminAuditLogs(): Promise<AdminAuditLogRecord[]> {
  const data = await adminRequest<{ ok: true; logs: AdminAuditLogRecord[] }>(
    '/api/admin/audit-logs'
  );
  return data.logs;
}
