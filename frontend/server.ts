import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface ContactRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface RegistrationRecord {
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
  createdAt: string;
}

const dataDir = path.join(__dirname, 'data');
const contactsFile = path.join(dataDir, 'contacts.json');
const registrationsFile = path.join(dataDir, 'registrations.json');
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
        message: 'Your inquiry has been received by the Pinnacle’27 organizing team.',
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Unable to save your message right now. Please try again shortly.',
      });
    }
  });

  app.post('/api/registrations', (req, res) => {
    const body = req.body ?? {};
    const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : '';
    const eventName = typeof body.eventName === 'string' ? body.eventName.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const leadName = typeof body.leadName === 'string' ? body.leadName.trim() : '';
    const teamName = typeof body.teamName === 'string' ? body.teamName.trim() : '';
    const college = typeof body.college === 'string' ? body.college.trim() : '';
    const department = typeof body.department === 'string' ? body.department.trim() : '';
    const yearOfStudy = typeof body.yearOfStudy === 'string' ? body.yearOfStudy.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const inGameId = typeof body.inGameId === 'string' ? body.inGameId.trim() : '';
    const badmintonFormat =
      typeof body.badmintonFormat === 'string' ? body.badmintonFormat.trim() : '';
    const members = Array.isArray(body.members)
      ? body.members.filter((m: unknown): m is string => typeof m === 'string' && m.trim().length > 0).map((m: string) => m.trim())
      : [];

    if (!eventId || !eventName || !category) {
      res.status(400).json({ ok: false, error: 'Invalid event selection.' });
      return;
    }
    if (leadName.length < 2) {
      res.status(400).json({ ok: false, error: 'Participant or team lead name is required.' });
      return;
    }
    if (college.length < 2 || department.length < 2 || !yearOfStudy) {
      res.status(400).json({ ok: false, error: 'College, department, and year of study are required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ ok: false, error: 'Please provide a valid phone number.' });
      return;
    }

    const record: RegistrationRecord = {
      id: `PIN27-${Date.now().toString(36).toUpperCase()}`,
      eventId,
      eventName,
      category,
      leadName,
      teamName: teamName || undefined,
      members: members.length > 0 ? members : undefined,
      college,
      department,
      yearOfStudy,
      email,
      phone,
      inGameId: inGameId || undefined,
      badmintonFormat: badmintonFormat || undefined,
      createdAt: new Date().toISOString(),
    };

    try {
      appendJsonRecord(registrationsFile, record);
      res.status(201).json({
        ok: true,
        registrationId: record.id,
        createdAt: record.createdAt,
        message: 'Registration details submitted. Fee payment instructions will be confirmed by the organizers; spot registration is also available at the venue.',
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Unable to record registration right now. Please try again.',
      });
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
