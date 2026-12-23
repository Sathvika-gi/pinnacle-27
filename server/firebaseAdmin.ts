import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';

export interface FirebaseAdminStatus {
  configured: boolean;
  projectId: string | null;
  clientEmailConfigured: boolean;
  privateKeyConfigured: boolean;
  missingEnvKeys: string[];
  error: string | null;
}

let cachedApp: App | null = null;
let cachedInitError: string | null = null;

function resolveCredentials(): {
  serviceAccount: ServiceAccount | null;
  projectId: string | null;
  missingEnvKeys: string[];
  parseError: string | null;
} {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const projectId =
        typeof parsed.project_id === 'string' ? parsed.project_id : null;
      const clientEmail =
        typeof parsed.client_email === 'string' ? parsed.client_email : null;
      const privateKey =
        typeof parsed.private_key === 'string'
          ? parsed.private_key.replace(/\\n/g, '\n')
          : null;

      if (!projectId || !clientEmail || !privateKey) {
        return {
          serviceAccount: null,
          projectId,
          missingEnvKeys: ['FIREBASE_SERVICE_ACCOUNT_JSON (incomplete fields)'],
          parseError:
            'FIREBASE_SERVICE_ACCOUNT_JSON is missing project_id, client_email, or private_key.',
        };
      }

      return {
        serviceAccount: { projectId, clientEmail, privateKey },
        projectId,
        missingEnvKeys: [],
        parseError: null,
      };
    } catch {
      return {
        serviceAccount: null,
        projectId: null,
        missingEnvKeys: ['FIREBASE_SERVICE_ACCOUNT_JSON (invalid JSON)'],
        parseError: 'FIREBASE_SERVICE_ACCOUNT_JSON could not be parsed as valid JSON.',
      };
    }
  }

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    '';
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim() || '';
  const privateKeyRaw = process.env.FIREBASE_ADMIN_PRIVATE_KEY || '';
  const privateKey = privateKeyRaw.replace(/^"|"$/g, '').replace(/\\n/g, '\n').trim();

  const missingEnvKeys: string[] = [];
  if (!projectId) missingEnvKeys.push('FIREBASE_ADMIN_PROJECT_ID');
  if (!clientEmail) missingEnvKeys.push('FIREBASE_ADMIN_CLIENT_EMAIL');
  if (!privateKey) missingEnvKeys.push('FIREBASE_ADMIN_PRIVATE_KEY');

  if (missingEnvKeys.length > 0) {
    return {
      serviceAccount: null,
      projectId: projectId || null,
      missingEnvKeys,
      parseError: null,
    };
  }

  return {
    serviceAccount: { projectId, clientEmail, privateKey },
    projectId,
    missingEnvKeys: [],
    parseError: null,
  };
}

export function getFirebaseAdminStatus(): FirebaseAdminStatus {
  const creds = resolveCredentials();
  const configured = creds.missingEnvKeys.length === 0 && !creds.parseError;
  return {
    configured,
    projectId: creds.projectId,
    clientEmailConfigured: !creds.missingEnvKeys.includes('FIREBASE_ADMIN_CLIENT_EMAIL'),
    privateKeyConfigured: !creds.missingEnvKeys.includes('FIREBASE_ADMIN_PRIVATE_KEY'),
    missingEnvKeys: creds.missingEnvKeys,
    error: cachedInitError || creds.parseError,
  };
}

function getOrInitAdminApp(): App {
  if (cachedApp) return cachedApp;
  if (getApps().length > 0) {
    cachedApp = getApps()[0];
    return cachedApp;
  }

  const creds = resolveCredentials();
  if (creds.parseError) {
    cachedInitError = creds.parseError;
    throw new Error(creds.parseError);
  }
  if (!creds.serviceAccount) {
    const msg = `Firebase Admin SDK is not configured. Missing: ${creds.missingEnvKeys.join(', ')}`;
    throw new Error(msg);
  }

  try {
    cachedApp = initializeApp({
      credential: cert(creds.serviceAccount),
      projectId: creds.projectId ?? undefined,
    });
    cachedInitError = null;
    return cachedApp;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to initialize Firebase Admin SDK.';
    cachedInitError = msg;
    throw new Error(msg);
  }
}

export function getAdminDb(): Firestore {
  return getFirestore(getOrInitAdminApp());
}

export function getAdminAuth(): Auth {
  return getAuth(getOrInitAdminApp());
}

export interface AuditLogInput {
  action:
    | 'ADMIN_LOGIN'
    | 'ORGANIZER_LOGIN'
    | 'REGISTRATIONS_PAUSED'
    | 'REGISTRATIONS_RESUMED'
    | 'REGISTRATION_DELETED'
    | 'REGISTRATION_VERIFIED'
    | 'REGISTRATION_UNVERIFIED'
    | 'ATTENDANCE_UPDATED'
    | 'USER_DELETED';
  actor?: 'super_admin' | 'organizer';
  targetId?: string;
  targetLabel?: string;
  details?: string;
}

export async function logAdminAudit(entry: AuditLogInput): Promise<void> {
  try {
    const db = getAdminDb();
    await db.collection('admin_audit_logs').add({
      action: entry.action,
      targetId: entry.targetId ?? null,
      targetLabel: entry.targetLabel ?? null,
      details: entry.details ?? null,
      actor: entry.actor ?? 'super_admin',
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.warn('[admin-audit] Failed to write audit log:', err);
  }
}
