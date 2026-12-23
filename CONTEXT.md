# Project Context — PINNACLE'27

## 1. Identity & Purpose

**PINNACLE'27** is the International Level Technical Symposium hosted by the **Department of Information Technology, Easwari Engineering College (Autonomous), Chennai**.

- **Tagline:** *Innovate. Compete. Conquer.*
- **Flagship Hackathon:** *DEV ARENA '27 – 1.0* (8-Hour Hackathon)
- **Scope:** 15 events across 4 categories (`technical`, `fiesta`, `title`, `online`) plus the 8-hour hackathon, participant Google Sign-In dashboard, Super Admin portal, and Organizer portal.

For database schemas, Firestore security rules, and binary blob storage details, see [ARCHITECTURE.md](./ARCHITECTURE.md). For visual design tokens and motion rules, see [DESIGN.md](./DESIGN.md).

---

## 2. Tech Stack

| Layer | Technology | Version / Details |
| --- | --- | --- |
| UI Framework | React | `^19.0.1` |
| Language | TypeScript | `^7.0.2` (`ES2022`, `bundler` moduleResolution, `noEmit: true`) |
| Bundler | Vite | `^8.3.0` with `@vitejs/plugin-react` `^6.1.1` |
| Styling | Tailwind CSS | `^4.3.3` via `@tailwindcss/vite` |
| Animations | Motion | `motion` `^12.23.24` (`motion/react`) + CSS keyframes |
| 3D / Visuals | Three.js | `^0.187.0` |
| Icons | Lucide React | `^0.546.0` |
| Client Database & Auth | Firebase JS SDK | `^13.5.1` (Cloud Firestore + Firebase Auth Google Sign-In) |
| Server Admin SDK | Firebase Admin SDK | `^14.7.0` (used in `server/firebaseAdmin.ts`) |
| Backend Server | Express | `^4.21.2` executed via `tsx` (`^4.21.0`) |
| Environment | dotenv | `^17.2.3` |
| AI SDK (installed) | `@google/genai` | `^2.4.0` (listed in `package.json` / `.env.example`; not currently imported in `server.ts` or `src/`) |

---

## 3. Architecture & Runtime Flow

### Server & Asset Serving (`server.ts`)
- Listens on `0.0.0.0:${PORT}` where `PORT = Number(process.env.PORT) || 3000`.
- Parses JSON request bodies up to `1mb`.
- Initializes Firebase Admin SDK lazily via `server/firebaseAdmin.ts` for `/api/admin/*` and `/api/organizer/*`.
- **Development (`NODE_ENV !== 'production'`):** Dynamically imports `vite` and attaches `vite.middlewares` in `middlewareMode: true` (`appType: 'spa'`). Also exposes dev-only `GET/POST /api/timeline`.
- **Production (`NODE_ENV === 'production'`):** Serves static files from `dist/` and falls back all unmatched GET routes to `dist/index.html`.

### Client Application (`src/App.tsx`)
- Root mounted in `src/main.tsx` into `#root`.
- Wrapped in `<MotionConfig reducedMotion="user">` and `<AuthProvider>`.
- **Hash Routing:** `parseHashRoute()` reads `window.location.hash` and resolves:
  - `#/` → `home`
  - `#/about` → `about`
  - `#/hackathon` → `hackathon`
  - `#/schedule` → `schedule`
  - `#/events/<category>` → `events` (valid categories: `technical`, `fiesta`, `title`, `online`; defaults to `technical`)
  - `#/contact` → `contact`
  - `#/dashboard` → `dashboard` (participant profile & registered events)
  - `#/super-admin` → `super-admin` (password-gated Super Admin control panel)
  - `#/admin` / `#/admin/<eventId>` → `admin` (password-gated Organizer event portal)
- Listens to both `hashchange` and `popstate` events; `navigate()` updates state, calls `window.history.pushState`, and smooth-scrolls to top.
- **Global Overlays:**
  - `ScrollProgress`: Top 2px gold progress bar synced via `requestAnimationFrame`.
  - `IntroLoader`: Full-screen curtain + SVG ring + letter-by-letter reveal (`prefers-reduced-motion` aware, skippable).
  - `AuthModal`: Google Sign-In + participant profile completion/edit form (with shared field validation).
  - `RegistrationModal`: Event registration modal requiring authentication, field validation, and compressed UPI payment proof upload.
  - `ToastContainer`: Displays success/error/info notifications for 5 seconds.

---

## 4. Pages, Components, Services & Utilities

### Key Components (`src/components/`)
| Component | Role |
| --- | --- |
| `Navbar.tsx` | Fixed top header, desktop Events category dropdown, auth/dashboard actions, mobile drawer |
| `MobileBottomNav.tsx` | Fixed mobile bottom navigation dock |
| `Hero.tsx` | Full-viewport hero with particle canvas, 3D pointer tilt emblem, and primary CTAs |
| `WelcomeSection.tsx` | Symposium intro and animated count-up strip |
| `EventCategory.tsx` | 4-category showcase (mobile swipe deck + desktop bento grid) |
| `WhyTakePart.tsx` | Alternating editorial bands + Hackathon spotlight card |
| `AboutPage.tsx` | Symposium overview, 3 pillars, Host Dept (IT) & EEC cards, HOD & Club Coordinators |
| `HackathonPage.tsx` | `DEV ARENA '27 – 1.0` landing page with `CountdownTimer` and registration state |
| `SchedulePreview.tsx` / `SchedulePage.tsx` | Symposium timeline preview and full schedule view |
| `EventsPage.tsx` | Category tabs, search input, desktop table for `technical`, card grids for others |
| `EventCard.tsx` | Event card with metadata, team size, fee, "View Details", and "Register" buttons |
| `EventDetailsModal.tsx` | Accessible dialog / mobile bottom sheet showing overview, rules, criteria, and status notes |
| `AuthModal.tsx` | Google Sign-In (step 1) and profile completion/editing form (step 2) with inline validation |
| `RegistrationModal.tsx` | Dynamic registration form with inline validation for all fields, numeric-only phone input, Badminton format choice, gaming IDs, and required compressed UPI payment proof upload |
| `DashboardPage.tsx` | Authenticated participant dashboard showing profile, registered events, and dynamic schedule overrides |
| `AdminPage.tsx` | Password-gated Super Admin panel (overview, pause/resume registrations, registrations table, Auth users & delete sweep, audit logs) |
| `OrganizerPage.tsx` | Password-gated Organizer portal per event (counts, verification toggle, per-member attendance) |
| `ContactForm.tsx` | Contact details cards (Coordinator, HOD, Department/College, Venue) |
| `Footer.tsx` | Logos, navigation/category links, social icons, copyright, back-to-top button |

### Services (`src/services/`)
- `participants.ts`: `getParticipantProfile`, `saveParticipantProfile`, `getParticipantRegistrations`, `getEventScheduleOverrides`.
- `registrations.ts`: `getRegistrationSettings`, `submitRegistration` (atomic `writeBatch` writing `registrations/{id}` + `payment_proofs/{id}` blob).
- `admin.ts`: Client wrapper for `/api/admin/*` endpoints.
- `organizer.ts`: Client wrapper for `/api/organizer/*` endpoints.

### Utilities (`src/utils/`)
- `validation.ts`: Shared validators (`validatePersonName`, `validateTeamName`, `validateCollegeName`, `validateDepartment`, `validateYearOfStudy`, `validateEmail`, `validatePhone`, `validateInGameId`) and `sanitizePhoneInput` (numbers only, 10 digits).
- `imageCompression.ts`: Text-preserving WebP/JPEG image compressor targeting `<= 600 KB` (hard cap `850 KB`) for storing payment screenshots as Cloud Firestore `Bytes` blobs.

---

## 5. Configuration & Event Data

### Configuration (`src/config/symposium.ts`)
- `BRAND_ASSETS`: Points to `/assets/aistudio/` logos (`pinnacleLogo`, `collegeLogo`, `associationLogo`).
- `SYMPOSIUM_CONFIG`: Metadata, `hackathon` details, `eventRegistrationUrls` map (routes to built-in `RegistrationModal` when `null`), `contact`, and `socials`.

### Event Catalog (`src/data/events.ts`)
15 events across 4 categories:
1. **Technical (10):** `promptverse`, `pixelcraft`, `algobidz`, `innovate-x`, `code-rewind`, `syntax-storm`, `cipher-trail`, `tech-thesis`, `crack-the-code`, `brand-mayhem`.
2. **Fiesta (2):** `chroma-quest`, `ctrl-alt-chaos`.
3. **Title Event (1):** `mr-ms-pinnacle`.
4. **Online (2):** `drop-zone` (`requiresInGameId: true`), `blaze-battle-ground` (`requiresInGameId: true`).

---

## 6. Backend API (`server.ts`)

All endpoints return JSON. Protected endpoints require `Authorization: Bearer <HMAC-SHA256 token>` (`8h` TTL).

- **Health & Local:**
  - `GET /api/health` — Returns `{ status: 'ok', timestamp }`.
  - `POST /api/contact` — Validates and appends inquiry record to `data/contacts.json` (`MSG-{ts36}`).
  - `GET/POST /api/timeline` — Dev-only read/write for `src/pinnacle-timeline.json`.
- **Super Admin (`/api/admin/*`):**
  - `POST /api/admin/login` — Verifies `SUPER_ADMIN_PASSWORD`, returns Bearer token.
  - `GET /api/admin/session` — Session & Admin SDK status check.
  - `GET /api/admin/overview` — Settings + Firestore/Auth counts.
  - `GET/PATCH /api/admin/settings` — Read/update `settings/registrations` (`open`, `pauseMessage`).
  - `GET /api/admin/registrations` — List up to 1000 registrations ordered by `createdAt desc`.
  - `DELETE /api/admin/registrations/:id` — Delete a registration doc and log audit entry.
  - `GET /api/admin/users` — List up to 1000 Firebase Auth users.
  - `DELETE /api/admin/users/:uid` — Sweep delete Auth user, `participants/{uid}`, and linked `registrations`.
  - `GET /api/admin/audit-logs` — List latest 150 `admin_audit_logs`.
- **Organizer (`/api/organizer/*`):**
  - `POST /api/organizer/login` — Verifies `ORGANIZER_PASSWORD`, returns Bearer token.
  - `GET /api/organizer/session` — Session check.
  - `GET /api/organizer/events` — Per-event total & verified registration counts.
  - `GET /api/organizer/events/:eventId/registrations` — Registrations for a specific event.
  - `PATCH /api/organizer/registrations/:id/verify` — Toggle `verified` status.
  - `PATCH /api/organizer/registrations/:id/attendance` — Update per-member `attendance.<index>`.

---

## 7. Design System (`DESIGN.md`, `src/index.css` & `index.html`)

For the complete design language, spacing, elevation, motion specs, component patterns, and accessibility standards, see [DESIGN.md](./DESIGN.md).

- **Palette:** `--bg: #0A0A0A`, `--surface: #161616`, `--primary: #F5B800`, `--secondary: #FFD54A`, `--text: #F5F5F5`, `--muted: #A8A8A8`, `--border: #2C2C2C`.
- **Typography:** `Plus Jakarta Sans` (body), `Montserrat` (`.font-display`, `.font-montserrat-black`), `Orbitron` (`.font-tech`), `JetBrains Mono` (`.font-mono-tech`).

---

## 8. Additional / Reference Assets in Workspace

- `public/assets/aistudio/`: Reference PDFs and logo PNGs/JPEGs.
- Untracked standalone files in `src/` (not imported by the app):
  - `src/PINNACLE_27_Intro.html`
  - `src/PINNACLE’27 _ International Level Technical Symposium.html`
  - `src/pinnacle-timeline.json`
