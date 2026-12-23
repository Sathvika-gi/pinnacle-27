export interface OrganizerEventStat {
  eventId: string;
  total: number;
  verified: number;
}

export interface OrganizerRegistrationRecord {
  id: string;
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
  createdAt: string | null;
  verified: boolean;
  verifiedAt: string | null;
  attendance: Record<string, boolean>;
}

const TOKEN_STORAGE_KEY = 'pinnacle27_organizer_token';

export function getStoredOrganizerToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredOrganizerToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function organizerRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const authToken = token ?? getStoredOrganizerToken();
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

export async function organizerLogin(password: string): Promise<{ token: string; expiresAt: string }> {
  const data = await organizerRequest<{ ok: true; token: string; expiresAt: string }>(
    '/api/organizer/login',
    {
      method: 'POST',
      body: JSON.stringify({ password }),
    },
    null
  );
  setStoredOrganizerToken(data.token);
  return { token: data.token, expiresAt: data.expiresAt };
}

export async function verifyOrganizerSession(): Promise<boolean> {
  await organizerRequest<{ ok: true }>('/api/organizer/session');
  return true;
}

export async function fetchOrganizerEventStats(): Promise<OrganizerEventStat[]> {
  const data = await organizerRequest<{ ok: true; stats: OrganizerEventStat[] }>(
    '/api/organizer/events'
  );
  return data.stats;
}

export async function fetchOrganizerEventRegistrations(
  eventId: string
): Promise<OrganizerRegistrationRecord[]> {
  const data = await organizerRequest<{
    ok: true;
    registrations: OrganizerRegistrationRecord[];
  }>(`/api/organizer/events/${encodeURIComponent(eventId)}/registrations`);
  return data.registrations;
}

export async function toggleRegistrationVerification(
  id: string,
  verified: boolean
): Promise<{ id: string; verified: boolean; verifiedAt: string | null }> {
  const data = await organizerRequest<{
    ok: true;
    id: string;
    verified: boolean;
    verifiedAt: string | null;
  }>(`/api/organizer/registrations/${encodeURIComponent(id)}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ verified }),
  });
  return { id: data.id, verified: data.verified, verifiedAt: data.verifiedAt };
}

export async function updateParticipantAttendance(
  id: string,
  memberIndex: number,
  present: boolean,
  memberName: string
): Promise<{ id: string; attendance: Record<string, boolean> }> {
  const data = await organizerRequest<{
    ok: true;
    id: string;
    attendance: Record<string, boolean>;
  }>(`/api/organizer/registrations/${encodeURIComponent(id)}/attendance`, {
    method: 'PATCH',
    body: JSON.stringify({ memberIndex, present, memberName }),
  });
  return { id: data.id, attendance: data.attendance };
}
