import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { FieldValue } from 'firebase-admin/firestore';
import {
  getAdminAuth,
  getAdminDb,
  getFirebaseAdminStatus,
  logAdminAudit,
} from './server/firebaseAdmin.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function getAdminSigningKey(): string | null {
  const custom = process.env.SUPER_ADMIN_SESSION_SECRET?.trim();
  if (custom) return custom;
  const pwd = process.env.SUPER_ADMIN_PASSWORD?.trim();
  if (!pwd) return null;
  return crypto.createHmac('sha256', 'pinnacle27-admin-session-v1').update(pwd).digest('hex');
}

function createAdminToken(): { token: string; expiresAt: string } {
  const secret = getAdminSigningKey();
  if (!secret) {
    throw new Error('SUPER_ADMIN_PASSWORD is not configured on the server.');
  }
  const now = Date.now();
  const exp = now + ADMIN_SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ role: 'super_admin', iat: now, exp }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt: new Date(exp).toISOString() };
}

function verifyAdminToken(token: string): boolean {
  const secret = getAdminSigningKey();
  if (!secret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'super_admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function getOrganizerSigningKey(): string | null {
  const custom = process.env.ORGANIZER_SESSION_SECRET?.trim();
  if (custom) return custom;
  const pwd = process.env.ORGANIZER_PASSWORD?.trim();
  if (!pwd) return null;
  return crypto.createHmac('sha256', 'pinnacle27-organizer-session-v1').update(pwd).digest('hex');
}

function createOrganizerToken(): { token: string; expiresAt: string } {
  const secret = getOrganizerSigningKey();
  if (!secret) {
    throw new Error('ORGANIZER_PASSWORD is not configured on the server.');
  }
  const now = Date.now();
  const exp = now + ADMIN_SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ role: 'organizer', iat: now, exp }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt: new Date(exp).toISOString() };
}

function verifyOrganizerToken(token: string): boolean {
  const secret = getOrganizerSigningKey();
  if (!secret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'organizer' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireOrganizer(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !verifyOrganizerToken(token)) {
    res.status(401).json({ ok: false, error: 'Unauthorized. Please sign in again.' });
    return;
  }
  next();
}

function requireSuperAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ ok: false, error: 'Unauthorized. Please sign in again.' });
    return;
  }
  next();
}

function toIsoString(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

function normalizeMemberDetails(
  raw: unknown
): Array<{ name: string; phone: string; college: string; department: string; yearOfStudy?: string; gender: string }> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned = raw
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && !Array.isArray(item)
    )
    .map((m) => ({
      name: typeof m.name === 'string' ? m.name.trim() : '',
      phone: typeof m.phone === 'string' ? m.phone.trim() : '',
      college: typeof m.college === 'string' ? m.college.trim() : '',
      department: typeof m.department === 'string' ? m.department.trim() : '',
      yearOfStudy: typeof m.yearOfStudy === 'string' ? m.yearOfStudy.trim() : undefined,
      gender: typeof m.gender === 'string' ? m.gender.trim() : '',
    }))
    .filter((m) => m.name.length > 0);
  return cleaned.length > 0 ? cleaned : undefined;
}

function extractProofBytes(raw: unknown): Buffer | null {
  if (!raw) return null;
  if (Buffer.isBuffer(raw)) return raw;
  if (raw instanceof Uint8Array) return Buffer.from(raw);
  if (
    typeof raw === 'object' &&
    'toUint8Array' in raw &&
    typeof (raw as { toUint8Array?: unknown }).toUint8Array === 'function'
  ) {
    const arr = (raw as { toUint8Array: () => Uint8Array }).toUint8Array();
    if (arr instanceof Uint8Array) return Buffer.from(arr);
  }
  return null;
}

async function handleGetPaymentProof(req: Request, res: Response): Promise<void> {
  const id = req.params.id?.trim();
  if (!id) {
    res.status(400).json({ ok: false, error: 'Missing payment proof ID.' });
    return;
  }

  try {
    const db = getAdminDb();
    const snap = await db.collection('payment_proofs').doc(id).get();
    if (!snap.exists) {
      res.status(404).json({ ok: false, error: 'Payment proof not found.' });
      return;
    }

    const d = snap.data() ?? {};
    if (d.data === undefined || d.data === null) {
      res.status(404).json({ ok: false, error: 'Payment proof image data is missing.' });
      return;
    }

    let buffer: Buffer | null = null;
    try {
      buffer = extractProofBytes(d.data);
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to decode payment proof image data.' });
      return;
    }

    if (!buffer || buffer.byteLength === 0) {
      res.status(500).json({ ok: false, error: 'Payment proof image data is unreadable or empty.' });
      return;
    }

    const mimeType = typeof d.mimeType === 'string' && d.mimeType.trim() ? d.mimeType.trim() : 'image/webp';
    const base64 = buffer.toString('base64');

    res.json({
      ok: true,
      proof: {
        id: snap.id,
        registrationId: String(d.registrationId ?? snap.id),
        eventId: String(d.eventId ?? ''),
        eventName: String(d.eventName ?? ''),
        participantUid: typeof d.participantUid === 'string' ? d.participantUid : '',
        fileName: typeof d.fileName === 'string' ? d.fileName : 'payment-proof',
        mimeType,
        originalSize: typeof d.originalSize === 'number' ? d.originalSize : buffer.byteLength,
        compressedSize: typeof d.compressedSize === 'number' ? d.compressedSize : buffer.byteLength,
        width: typeof d.width === 'number' ? d.width : 0,
        height: typeof d.height === 'number' ? d.height : 0,
        dataUrl: `data:${mimeType};base64,${base64}`,
        createdAt: toIsoString(d.createdAt),
      },
    });
  } catch (err) {
    handleAdminError(res, err, 'Failed to fetch payment proof.');
  }
}

function handleAdminError(res: Response, err: unknown, fallbackMessage: string): void {
  const message = err instanceof Error ? err.message : fallbackMessage;
  const isConfigErr =
    message.includes('not configured') ||
    message.includes('FIREBASE_ADMIN_') ||
    message.includes('FIREBASE_SERVICE_ACCOUNT_JSON');
  res.status(isConfigErr ? 503 : 500).json({ ok: false, error: message });
}

interface ContactRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

const dataDir = path.join(__dirname, 'data');
const contactsFile = path.join(dataDir, 'contacts.json');
const timelineFile = path.join(__dirname, 'src', 'pinnacle-timeline.json');

function appendJsonRecord<T>(filePath: string, record: T): void {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  let existing: T[] = [];
  if (fs.existsSync(filePath)) {
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        existing = parsed;
      }
    } catch {
      existing = [];
    }
  }
  existing.push(record);
  fs.writeFileSync(filePath, JSON.stringify(existing, null, 2), 'utf-8');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  if (!isProd) {
    app.get('/api/timeline', (_req, res) => {
      try {
        if (!fs.existsSync(timelineFile)) {
          res.status(404).json({ ok: false, error: 'Timeline JSON not found.' });
          return;
        }
        const raw = fs.readFileSync(timelineFile, 'utf-8');
        res.type('application/json').send(raw);
      } catch {
        res.status(500).json({ ok: false, error: 'Unable to read timeline JSON.' });
      }
    });

    app.post('/api/timeline', (req, res) => {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ ok: false, error: 'Invalid timeline JSON payload.' });
        return;
      }
      try {
        fs.writeFileSync(timelineFile, JSON.stringify(body, null, 1), 'utf-8');
        res.json({ ok: true, message: 'Saved to src/pinnacle-timeline.json' });
      } catch {
        res.status(500).json({ ok: false, error: 'Unable to write src/pinnacle-timeline.json.' });
      }
    });
  }

  app.post('/api/contact', (req, res) => {
    const { name, email, phone, subject, message } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (cleanName.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ ok: false, error: 'Please enter a valid phone number.' });
      return;
    }
    if (cleanSubject.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter a subject.' });
      return;
    }
    if (cleanMessage.length < 10) {
      res.status(400).json({ ok: false, error: 'Message must be at least 10 characters.' });
      return;
    }

    const record: ContactRecord = {
      id: `MSG-${Date.now().toString(36).toUpperCase()}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      subject: cleanSubject,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
    };

    try {
      appendJsonRecord(contactsFile, record);
      res.status(201).json({
        ok: true,
        id: record.id,
        receivedAt: record.createdAt,
        message: 'Your inquiry has been received by the Pinnacleâ€™27 organizing team.',
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Unable to save your message right now. Please try again shortly.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Super Admin Panel API (Password-gated, server-side firebase-admin)
  // ---------------------------------------------------------------------------

  app.post('/api/admin/login', (req, res) => {
    const expectedPassword = process.env.SUPER_ADMIN_PASSWORD?.trim();
    if (!expectedPassword) {
      res.status(503).json({
        ok: false,
        error:
          'SUPER_ADMIN_PASSWORD is not configured in server environment variables (.env or Vercel secrets).',
      });
      return;
    }

    const supplied = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!supplied || !crypto.timingSafeEqual(sha256(supplied), sha256(expectedPassword))) {
      res.status(401).json({ ok: false, error: 'Incorrect password.' });
      return;
    }

    const session = createAdminToken();
    // Best-effort audit log (does not block login if Admin SDK is still being configured)
    if (getFirebaseAdminStatus().configured) {
      void logAdminAudit({
        action: 'ADMIN_LOGIN',
        details: 'Super Admin signed into the control panel.',
      });
    }

    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });

  app.get('/api/admin/session', requireSuperAdmin, (_req, res) => {
    res.json({ ok: true, adminStatus: getFirebaseAdminStatus() });
  });

  app.get('/api/admin/overview', requireSuperAdmin, async (_req, res) => {
    const adminStatus = getFirebaseAdminStatus();
    if (!adminStatus.configured) {
      res.json({
        ok: true,
        adminStatus,
        settings: { open: true, pauseMessage: '', updatedAt: null, updatedBy: null },
        counts: { registrations: 0, users: 0, auditLogs: 0 },
        serverTime: new Date().toISOString(),
      });
      return;
    }

    try {
      const db = getAdminDb();
      const auth = getAdminAuth();

      const [settingsSnap, regCountSnap, logsCountSnap, usersPage] = await Promise.all([
        db.collection('settings').doc('registrations').get(),
        db.collection('registrations').count().get(),
        db.collection('admin_audit_logs').count().get(),
        auth.listUsers(1000).catch(() => ({ users: [] })),
      ]);

      const settingsData = settingsSnap.exists ? settingsSnap.data() : null;
      const settings = {
        open: settingsData?.open !== false,
        pauseMessage:
          typeof settingsData?.pauseMessage === 'string' ? settingsData.pauseMessage : '',
        updatedAt: toIsoString(settingsData?.updatedAt),
        updatedBy:
          typeof settingsData?.updatedBy === 'string' ? settingsData.updatedBy : null,
      };

      res.json({
        ok: true,
        adminStatus: getFirebaseAdminStatus(),
        settings,
        counts: {
          registrations: regCountSnap.data().count,
          users: usersPage.users.length,
          auditLogs: logsCountSnap.data().count,
        },
        serverTime: new Date().toISOString(),
      });
    } catch (err) {
      handleAdminError(res, err, 'Failed to load Firebase overview.');
    }
  });

  app.get('/api/admin/settings', requireSuperAdmin, async (_req, res) => {
    try {
      const db = getAdminDb();
      const snap = await db.collection('settings').doc('registrations').get();
      const data = snap.exists ? snap.data() : null;
      res.json({
        ok: true,
        settings: {
          open: data?.open !== false,
          pauseMessage: typeof data?.pauseMessage === 'string' ? data.pauseMessage : '',
          updatedAt: toIsoString(data?.updatedAt),
          updatedBy: typeof data?.updatedBy === 'string' ? data.updatedBy : null,
        },
      });
    } catch (err) {
      handleAdminError(res, err, 'Failed to load registration settings.');
    }
  });

  app.patch('/api/admin/settings', requireSuperAdmin, async (req, res) => {
    const open = req.body?.open;
    const pauseMessage =
      typeof req.body?.pauseMessage === 'string' ? req.body.pauseMessage.trim().slice(0, 300) : '';

    if (typeof open !== 'boolean') {
      res.status(400).json({ ok: false, error: '`open` must be a boolean.' });
      return;
    }

    try {
      const db = getAdminDb();
      const ref = db.collection('settings').doc('registrations');
      await ref.set(
        {
          open,
          pauseMessage,
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: 'super_admin',
        },
        { merge: true }
      );

      await logAdminAudit({
        action: open ? 'REGISTRATIONS_RESUMED' : 'REGISTRATIONS_PAUSED',
        targetId: 'settings/registrations',
        targetLabel: open ? 'Registrations OPEN' : 'Registrations PAUSED',
        details: pauseMessage || (open ? 'New registrations are now accepted.' : 'New registrations are paused.'),
      });

      const updated = await ref.get();
      const data = updated.data();
      res.json({
        ok: true,
        settings: {
          open: data?.open !== false,
          pauseMessage: typeof data?.pauseMessage === 'string' ? data.pauseMessage : '',
          updatedAt: toIsoString(data?.updatedAt),
          updatedBy: typeof data?.updatedBy === 'string' ? data.updatedBy : 'super_admin',
        },
      });
    } catch (err) {
      handleAdminError(res, err, 'Failed to update registration settings.');
    }
  });

  app.get('/api/admin/registrations', requireSuperAdmin, async (_req, res) => {
    try {
      const db = getAdminDb();
      const snap = await db.collection('registrations').orderBy('createdAt', 'desc').limit(1000).get();
      const registrations = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          eventId: String(d.eventId ?? ''),
          eventName: String(d.eventName ?? ''),
          category: String(d.category ?? ''),
          leadName: String(d.leadName ?? ''),
          gender: typeof d.gender === 'string' && d.gender.trim() ? d.gender.trim() : undefined,
          teamName: typeof d.teamName === 'string' ? d.teamName : undefined,
          members: Array.isArray(d.members) ? d.members.map(String) : undefined,
          memberDetails: normalizeMemberDetails(d.memberDetails),
          college: String(d.college ?? ''),
          department: String(d.department ?? ''),
          yearOfStudy: String(d.yearOfStudy ?? ''),
          email: String(d.email ?? ''),
          phone: String(d.phone ?? ''),
          inGameId: typeof d.inGameId === 'string' ? d.inGameId : undefined,
          badmintonFormat:
            typeof d.badmintonFormat === 'string' ? d.badmintonFormat : undefined,
          participantUid:
            typeof d.participantUid === 'string' ? d.participantUid : undefined,
          paymentProofId:
            typeof d.paymentProofId === 'string' ? d.paymentProofId : undefined,
          createdAt: toIsoString(d.createdAt),
        };
      });
      res.json({ ok: true, registrations });
    } catch (err) {
      handleAdminError(res, err, 'Failed to fetch registrations.');
    }
  });

  app.get('/api/admin/payment-proofs/:id', requireSuperAdmin, (req, res) => {
    void handleGetPaymentProof(req, res);
  });

  app.delete('/api/admin/registrations/:id', requireSuperAdmin, async (req, res) => {
    const id = req.params.id?.trim();
    if (!id) {
      res.status(400).json({ ok: false, error: 'Missing registration ID.' });
      return;
    }

    try {
      const db = getAdminDb();
      const ref = db.collection('registrations').doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        res.status(404).json({ ok: false, error: 'Registration not found.' });
        return;
      }

      const d = snap.data();
      await ref.delete();

      await logAdminAudit({
        action: 'REGISTRATION_DELETED',
        targetId: id,
        targetLabel: `${String(d?.leadName ?? 'Unknown')} Â· ${String(d?.eventName ?? 'Event')}`,
        details: `Deleted registration (${String(d?.email ?? 'no email')}) from Firestore.`,
      });

      res.json({ ok: true, id });
    } catch (err) {
      handleAdminError(res, err, 'Failed to delete registration.');
    }
  });

  app.get('/api/admin/users', requireSuperAdmin, async (_req, res) => {
    try {
      const auth = getAdminAuth();
      const result = await auth.listUsers(1000);
      const users = result.users
        .map((u) => ({
          uid: u.uid,
          email: u.email ?? null,
          displayName: u.displayName ?? null,
          photoURL: u.photoURL ?? null,
          emailVerified: u.emailVerified,
          disabled: u.disabled,
          providerIds: u.providerData.map((p) => p.providerId),
          createdAt: u.metadata.creationTime ?? null,
          lastSignInAt: u.metadata.lastSignInTime ?? null,
        }))
        .sort((a, b) => {
          const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return tb - ta;
        });

      res.json({ ok: true, users, authEnabled: true });
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const message = err instanceof Error ? err.message : '';
      if (
        code === 'auth/configuration-not-found' ||
        message.includes('no configuration corresponding to the provided identifier')
      ) {
        res.json({
          ok: true,
          users: [],
          authEnabled: false,
          notice:
            'Firebase Authentication is not enabled yet for this project. Enable it in Firebase Console -> Build -> Authentication -> Get started.',
        });
        return;
      }
      handleAdminError(res, err, 'Failed to fetch Firebase Auth users.');
    }
  });

  app.delete('/api/admin/users/:uid', requireSuperAdmin, async (req, res) => {
    const uid = req.params.uid?.trim();
    if (!uid) {
      res.status(400).json({ ok: false, error: 'Missing user UID.' });
      return;
    }

    try {
      const auth = getAdminAuth();
      const db = getAdminDb();

      const userRecord = await auth.getUser(uid).catch(() => null);
      const profileRef = db.collection('participants').doc(uid);
      const profileSnap = await profileRef.get();

      if (!userRecord && !profileSnap.exists) {
        res.status(404).json({ ok: false, error: 'User account not found.' });
        return;
      }

      const profileData = profileSnap.exists ? profileSnap.data() : null;
      const email = (
        userRecord?.email ||
        (typeof profileData?.email === 'string' ? profileData.email : '')
      ).trim();

      // Gather all Firestore registrations linked to this user (by UID and/or email)
      const regDocs = new Map<string, FirebaseFirestore.DocumentReference>();
      const byUidSnap = await db
        .collection('registrations')
        .where('participantUid', '==', uid)
        .get();
      for (const docSnap of byUidSnap.docs) {
        regDocs.set(docSnap.id, docSnap.ref);
      }

      if (email) {
        const byEmailSnap = await db
          .collection('registrations')
          .where('email', '==', email)
          .get();
        for (const docSnap of byEmailSnap.docs) {
          regDocs.set(docSnap.id, docSnap.ref);
        }
        // Also check lowercase email variant just in case
        const lowerEmail = email.toLowerCase();
        if (lowerEmail !== email) {
          const byLowerSnap = await db
            .collection('registrations')
            .where('email', '==', lowerEmail)
            .get();
          for (const docSnap of byLowerSnap.docs) {
            regDocs.set(docSnap.id, docSnap.ref);
          }
        }
      }

      // Delete Firestore profile and all matched registrations in batches
      const refsToDelete: FirebaseFirestore.DocumentReference[] = [];
      if (profileSnap.exists) {
        refsToDelete.push(profileRef);
      }
      for (const ref of regDocs.values()) {
        refsToDelete.push(ref);
      }

      const CHUNK_SIZE = 400;
      for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
        const batch = db.batch();
        const chunk = refsToDelete.slice(i, i + CHUNK_SIZE);
        for (const ref of chunk) {
          batch.delete(ref);
        }
        await batch.commit();
      }

      // Delete Firebase Auth account
      let deletedAuthUser = false;
      if (userRecord) {
        await auth.deleteUser(uid);
        deletedAuthUser = true;
      }

      const deletedRegistrationIds = Array.from(regDocs.keys());
      const deletedRegistrations = deletedRegistrationIds.length;
      const deletedProfile = profileSnap.exists;

      await logAdminAudit({
        action: 'USER_DELETED',
        targetId: uid,
        targetLabel: email || userRecord?.displayName || String(profileData?.displayName ?? uid),
        details: `Full sweep delete: Auth=${deletedAuthUser ? 'deleted' : 'absent'}, Profile=${deletedProfile ? 'deleted' : 'absent'}, Registrations=${deletedRegistrations} deleted.`,
      });

      res.json({
        ok: true,
        uid,
        deletedAuthUser,
        deletedProfile,
        deletedRegistrations,
        deletedRegistrationIds,
      });
    } catch (err) {
      handleAdminError(res, err, 'Failed to delete user account and associated data.');
    }
  });

  app.get('/api/admin/audit-logs', requireSuperAdmin, async (_req, res) => {
    try {
      const db = getAdminDb();
      const snap = await db
        .collection('admin_audit_logs')
        .orderBy('createdAt', 'desc')
        .limit(150)
        .get();

      const logs = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          action: String(d.action ?? 'UNKNOWN'),
          targetId: typeof d.targetId === 'string' ? d.targetId : null,
          targetLabel: typeof d.targetLabel === 'string' ? d.targetLabel : null,
          details: typeof d.details === 'string' ? d.details : null,
          actor: typeof d.actor === 'string' ? d.actor : 'super_admin',
          createdAt: toIsoString(d.createdAt),
        };
      });

      res.json({ ok: true, logs });
    } catch (err) {
      handleAdminError(res, err, 'Failed to fetch database audit logs.');
    }
  });

  // ---------------------------------------------------------------------------
  // Organizer Portal API (Separate password-gated portal per event)
  // ---------------------------------------------------------------------------

  app.post('/api/organizer/login', (req, res) => {
    const expectedPassword = process.env.ORGANIZER_PASSWORD?.trim();
    if (!expectedPassword) {
      res.status(503).json({
        ok: false,
        error:
          'ORGANIZER_PASSWORD is not configured in server environment variables (.env or Vercel secrets).',
      });
      return;
    }

    const supplied = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!supplied || !crypto.timingSafeEqual(sha256(supplied), sha256(expectedPassword))) {
      res.status(401).json({ ok: false, error: 'Incorrect organizer password.' });
      return;
    }

    const session = createOrganizerToken();
    if (getFirebaseAdminStatus().configured) {
      void logAdminAudit({
        action: 'ORGANIZER_LOGIN',
        actor: 'organizer',
        details: 'Organizer signed into the event portal.',
      });
    }

    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });

  app.get('/api/organizer/session', requireOrganizer, (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/organizer/events', requireOrganizer, async (_req, res) => {
    try {
      const db = getAdminDb();
      const snap = await db.collection('registrations').get();
      const map = new Map<string, { eventId: string; total: number; verified: number }>();

      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const eventId = String(d.eventId ?? '');
        if (!eventId) continue;
        const current = map.get(eventId) ?? { eventId, total: 0, verified: 0 };
        current.total += 1;
        if (d.verified === true) current.verified += 1;
        map.set(eventId, current);
      }

      res.json({ ok: true, stats: Array.from(map.values()) });
    } catch (err) {
      handleAdminError(res, err, 'Failed to load event registration counts.');
    }
  });

  app.get('/api/organizer/events/:eventId/registrations', requireOrganizer, async (req, res) => {
    const eventId = req.params.eventId?.trim();
    if (!eventId) {
      res.status(400).json({ ok: false, error: 'Missing event ID.' });
      return;
    }

    try {
      const db = getAdminDb();
      const snap = await db
        .collection('registrations')
        .where('eventId', '==', eventId)
        .get();

      const registrations = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            eventId: String(d.eventId ?? ''),
            eventName: String(d.eventName ?? ''),
            category: String(d.category ?? ''),
            leadName: String(d.leadName ?? ''),
            gender: typeof d.gender === 'string' && d.gender.trim() ? d.gender.trim() : undefined,
            teamName: typeof d.teamName === 'string' ? d.teamName : undefined,
            members: Array.isArray(d.members) ? d.members.map(String) : undefined,
            memberDetails: normalizeMemberDetails(d.memberDetails),
            college: String(d.college ?? ''),
            department: String(d.department ?? ''),
            yearOfStudy: String(d.yearOfStudy ?? ''),
            email: String(d.email ?? ''),
            phone: String(d.phone ?? ''),
            inGameId: typeof d.inGameId === 'string' ? d.inGameId : undefined,
            badmintonFormat:
              typeof d.badmintonFormat === 'string' ? d.badmintonFormat : undefined,
            participantUid:
              typeof d.participantUid === 'string' ? d.participantUid : undefined,
            paymentProofId:
              typeof d.paymentProofId === 'string' ? d.paymentProofId : undefined,
            createdAt: toIsoString(d.createdAt),
            verified: d.verified === true,
            verifiedAt: toIsoString(d.verifiedAt),
            attendance:
              d.attendance && typeof d.attendance === 'object' && !Array.isArray(d.attendance)
                ? (d.attendance as Record<string, boolean>)
                : {},
          };
        })
        .sort((a, b) => {
          const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return tb - ta;
        });

      res.json({ ok: true, registrations });
    } catch (err) {
      handleAdminError(res, err, 'Failed to fetch registrations for this event.');
    }
  });

  app.get('/api/organizer/payment-proofs/:id', requireOrganizer, (req, res) => {
    void handleGetPaymentProof(req, res);
  });

  app.get('/api/organizer/registrations/:id', requireOrganizer, async (req, res) => {
    const id = req.params.id?.trim();
    if (!id) {
      res.status(400).json({ ok: false, error: 'Missing registration ID.' });
      return;
    }

    try {
      const db = getAdminDb();
      const snap = await db.collection('registrations').doc(id).get();
      if (!snap.exists) {
        res.status(404).json({ ok: false, error: 'Registration not found.' });
        return;
      }

      const d = snap.data() ?? {};
      res.json({
        ok: true,
        registration: {
          id: snap.id,
          eventId: String(d.eventId ?? ''),
          eventName: String(d.eventName ?? ''),
          category: String(d.category ?? ''),
          leadName: String(d.leadName ?? ''),
          gender: typeof d.gender === 'string' && d.gender.trim() ? d.gender.trim() : undefined,
          teamName: typeof d.teamName === 'string' ? d.teamName : undefined,
          members: Array.isArray(d.members) ? d.members.map(String) : undefined,
          memberDetails: normalizeMemberDetails(d.memberDetails),
          college: String(d.college ?? ''),
          department: String(d.department ?? ''),
          yearOfStudy: String(d.yearOfStudy ?? ''),
          email: String(d.email ?? ''),
          phone: String(d.phone ?? ''),
          inGameId: typeof d.inGameId === 'string' ? d.inGameId : undefined,
          badmintonFormat:
            typeof d.badmintonFormat === 'string' ? d.badmintonFormat : undefined,
          participantUid:
            typeof d.participantUid === 'string' ? d.participantUid : undefined,
          paymentProofId:
            typeof d.paymentProofId === 'string' ? d.paymentProofId : undefined,
          createdAt: toIsoString(d.createdAt),
          verified: d.verified === true,
          verifiedAt: toIsoString(d.verifiedAt),
          attendance:
            d.attendance && typeof d.attendance === 'object' && !Array.isArray(d.attendance)
              ? (d.attendance as Record<string, boolean>)
              : {},
        },
      });
    } catch (err) {
      handleAdminError(res, err, 'Failed to fetch registration.');
    }
  });

  app.patch('/api/organizer/registrations/:id/verify', requireOrganizer, async (req, res) => {
    const id = req.params.id?.trim();
    const verified = req.body?.verified;
    if (!id) {
      res.status(400).json({ ok: false, error: 'Missing registration ID.' });
      return;
    }
    if (typeof verified !== 'boolean') {
      res.status(400).json({ ok: false, error: '`verified` must be a boolean.' });
      return;
    }

    try {
      const db = getAdminDb();
      const ref = db.collection('registrations').doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        res.status(404).json({ ok: false, error: 'Registration not found.' });
        return;
      }

      const d = snap.data();
      await ref.update({
        verified,
        verifiedAt: verified ? FieldValue.serverTimestamp() : null,
        verifiedBy: verified ? 'organizer' : null,
      });

      await logAdminAudit({
        action: verified ? 'REGISTRATION_VERIFIED' : 'REGISTRATION_UNVERIFIED',
        actor: 'organizer',
        targetId: id,
        targetLabel: `${String(d?.leadName ?? 'Unknown')} · ${String(d?.eventName ?? 'Event')}`,
        details: verified
          ? 'Organizer verified participant details.'
          : 'Organizer marked registration back to pending verification.',
      });

      const updated = await ref.get();
      const updatedData = updated.data();
      res.json({
        ok: true,
        id,
        verified: updatedData?.verified === true,
        verifiedAt: toIsoString(updatedData?.verifiedAt),
      });
    } catch (err) {
      handleAdminError(res, err, 'Failed to update verification status.');
    }
  });

  app.patch('/api/organizer/registrations/:id/attendance', requireOrganizer, async (req, res) => {
    const id = req.params.id?.trim();
    const memberIndex = req.body?.memberIndex;
    const present = req.body?.present;
    const memberName =
      typeof req.body?.memberName === 'string' ? req.body.memberName.trim().slice(0, 120) : '';

    if (!id) {
      res.status(400).json({ ok: false, error: 'Missing registration ID.' });
      return;
    }
    if (typeof memberIndex !== 'number' || !Number.isInteger(memberIndex) || memberIndex < 0 || memberIndex > 20) {
      res.status(400).json({ ok: false, error: 'Invalid participant index.' });
      return;
    }
    if (typeof present !== 'boolean') {
      res.status(400).json({ ok: false, error: '`present` must be a boolean.' });
      return;
    }

    try {
      const db = getAdminDb();
      const ref = db.collection('registrations').doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        res.status(404).json({ ok: false, error: 'Registration not found.' });
        return;
      }

      const d = snap.data();
      const key = String(memberIndex);
      await ref.update({
        [`attendance.${key}`]: present,
        attendanceUpdatedAt: FieldValue.serverTimestamp(),
        attendanceUpdatedBy: 'organizer',
      });

      await logAdminAudit({
        action: 'ATTENDANCE_UPDATED',
        actor: 'organizer',
        targetId: id,
        targetLabel: `${memberName || `Member ${memberIndex + 1}`} · ${String(d?.eventName ?? 'Event')}`,
        details: `Marked ${present ? 'PRESENT' : 'ABSENT'} (${id}).`,
      });

      const updated = await ref.get();
      const updatedAttendance = updated.data()?.attendance;
      res.json({
        ok: true,
        id,
        attendance:
          updatedAttendance && typeof updatedAttendance === 'object' && !Array.isArray(updatedAttendance)
            ? (updatedAttendance as Record<string, boolean>)
            : {},
      });
    } catch (err) {
      handleAdminError(res, err, 'Failed to update attendance.');
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PINNACLE'27 server listening on http://localhost:${PORT}`);
  });
}

startServer();
