# Agents Guide — PINNACLE'27

This document provides operational instructions for AI coding agents working in the **PINNACLE'27** repository. For full domain and feature details, see [CONTEXT.md](./CONTEXT.md). For database schemas, Firestore security rules, and binary blob storage details, see [ARCHITECTURE.md](./ARCHITECTURE.md). For visual design tokens, typography, motion, and component styling specifications, see [DESIGN.md](./DESIGN.md).

---

## 1. Project Overview

PINNACLE'27 is the official web application for the International Level Technical Symposium organized by the Department of Information Technology, Easwari Engineering College (Autonomous), Chennai.

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Motion (`motion/react`), Lucide Icons (`lucide-react`), Three.js (`three`), Firebase JS SDK (`firebase`).
- **Backend:** Express (`server.ts`) running via `tsx` on port `3000` (default), serving `/api/*` endpoints (contact, Super Admin portal, Organizer portal) using `firebase-admin`, and acting as the Vite dev middleware host in development or static file server (`dist/`) in production.
- **Database & Auth:** **Cloud Firestore** + **Firebase Authentication** (Google Sign-In). See [ARCHITECTURE.md](./ARCHITECTURE.md) for all collections, schemas, security rules, and compression limits.
- **Local File Persistence:** `data/contacts.json` (contact inquiries via `POST /api/contact`).

---

## 2. Essential Commands

> **Windows PowerShell Note:** If `npm` is blocked by execution policy (`npm.ps1`), invoke `npm.cmd` (e.g., `npm.cmd run lint`).

| Command | Purpose | Notes |
| --- | --- | --- |
| `npm run dev` | Start Express + Vite dev server | Runs `tsx server.ts` on `http://localhost:3000` |
| `npm run lint` | TypeScript typecheck | Runs `tsc --noEmit` |
| `npm run build` | Production frontend bundle | Outputs to `dist/` and copies `src/assets` if present |
| `npm run preview` | Preview built frontend | Runs `vite preview` (frontend only, no Express `/api`) |
| `npm run start` | Run server directly | Runs `tsx server.ts` (use `NODE_ENV=production` for `dist/`) |
| `npm run clean` | Remove build artifacts | Runs `rm -rf dist server.js` (POSIX shell; use `Remove-Item` in PowerShell) |

---

## 3. Repository Layout

```text
├── ARCHITECTURE.md            # Database schema, Firestore collections, rules & blob storage spec
├── DESIGN.md                  # Visual design system, tokens, typography, motion & component specs
├── CONTEXT.md                 # Product, route, component, event & API context
├── firestore.rules            # Cloud Firestore Security Rules
├── server.ts                  # Express server, API routes, Vite dev middleware / prod static serving
├── server/
│   └── firebaseAdmin.ts       # Firebase Admin SDK init, status check & audit logging helper
├── index.html                 # Root HTML shell, Google Fonts, dark theme body defaults
├── vite.config.ts             # Vite + React + Tailwind v4 + asset copy plugin + HMR toggle
├── tsconfig.json              # TS config (@/* alias maps to ./*)
├── package.json               # Dependencies and scripts
├── .env.example               # Environment variables template
├── metadata.json              # AI Studio app metadata
├── public/assets/aistudio/    # Brand logos and reference PDFs
└── src/
    ├── main.tsx               # React root mount
    ├── App.tsx                # Hash router (#/...), global state, modal/toast orchestration
    ├── index.css              # Tailwind v4 import, CSS custom properties, keyframe animations
    ├── types.ts               # Shared TypeScript types (PageRoute, SymposiumEvent, etc.)
    ├── lib/
    │   └── firebase.ts        # Firebase JS SDK initialization (Auth + Firestore)
    ├── context/
    │   └── AuthContext.tsx    # Google Sign-In state, participant profile lifecycle
    ├── config/
    │   └── symposium.ts       # Central config: brand assets, hackathon details, contact, socials, URLs
    ├── data/
    │   └── events.ts          # 4 categories and 15 symposium events
    ├── services/
    │   ├── participants.ts    # Firestore profile CRUD, participant registrations & schedule overrides
    │   ├── registrations.ts   # Registration gate check & atomic batch write (registration + proof blob)
    │   ├── admin.ts           # Super Admin portal API client (/api/admin/*)
    │   └── organizer.ts       # Organizer portal API client (/api/organizer/*)
    ├── utils/
    │   ├── validation.ts      # Shared field validators & numeric-only phone sanitizer
    │   └── imageCompression.ts# Text-preserving WebP/JPEG compression for UPI payment proofs
    └── components/            # UI pages, sections, modals, and shared primitives
```

---

## 4. Where to Make Common Changes

- **Update event details, fees, team sizes, or rules:** Edit `ALL_EVENTS` and `EVENT_CATEGORIES` in [src/data/events.ts](./src/data/events.ts).
- **Set external Google Form registration links:** Update `SYMPOSIUM_CONFIG.eventRegistrationUrls` or `SYMPOSIUM_CONFIG.hackathon.registrationUrl` in [src/config/symposium.ts](./src/config/symposium.ts). When `null`, the app uses the built-in `RegistrationModal` backed by Cloud Firestore (`writeBatch` to `registrations` + `payment_proofs`).
- **Update form validation rules:** Edit [src/utils/validation.ts](./src/utils/validation.ts); both `RegistrationModal.tsx` and `AuthModal.tsx` plus `src/services/registrations.ts` and `src/services/participants.ts` share it. Keep [firestore.rules](./firestore.rules) synchronized.
- **Update payment proof compression or limits:** Edit [src/utils/imageCompression.ts](./src/utils/imageCompression.ts) and keep byte size limits synchronized with `payment_proofs/{proofId}` in [firestore.rules](./firestore.rules).
- **Update Firestore schema or security rules:** Edit [firestore.rules](./firestore.rules), update the relevant service in `src/services/` (or `server.ts`), and document changes in [ARCHITECTURE.md](./ARCHITECTURE.md).
- **Update hackathon date/countdown or close registration:** Edit `SYMPOSIUM_CONFIG.hackathon` in [src/config/symposium.ts](./src/config/symposium.ts).
- **Update coordinator, HOD, venue, or social links:** Edit `SYMPOSIUM_CONFIG.contact` and `SYMPOSIUM_CONFIG.socials` in [src/config/symposium.ts](./src/config/symposium.ts); update HOD and Club Coordinator bio cards in [src/components/AboutPage.tsx](./src/components/AboutPage.tsx).
- **Add a new page route:** Add the route union value to `PageRoute` in [src/types.ts](./src/types.ts), update `parseHashRoute` and `navigate` in [src/App.tsx](./src/App.tsx), and add navigation entries in [src/components/Navbar.tsx](./src/components/Navbar.tsx), [src/components/MobileBottomNav.tsx](./src/components/MobileBottomNav.tsx), and [src/components/Footer.tsx](./src/components/Footer.tsx).

---

## 5. Conventions & Guardrails

1. **Routing:** Uses hash-based SPA routing (`#/`, `#/about`, `#/hackathon`, `#/events/<category>`, `#/schedule`, `#/contact`, `#/dashboard`, `#/super-admin`, `#/admin[/<eventId>]`) managed in `src/App.tsx`. Do not introduce `BrowserRouter` without updating `server.ts` and all `href="#/..."` links.
2. **Database & Payment Proofs:**
   - Never embed image blobs inside `registrations/{id}` documents; always store compressed payment screenshots in `payment_proofs/{id}` as Firestore `Bytes` (see [ARCHITECTURE.md](./ARCHITECTURE.md)).
   - Always update [firestore.rules](./firestore.rules) whenever adding/renaming fields in `participants`, `registrations`, or `payment_proofs` (strict `hasAll` / `hasOnly` allowlists are enforced).
   - Phone numbers must be sanitized to digits only (`sanitizePhoneInput`) and validated as exactly 10 digits.
3. **Styling & Theme:** See [DESIGN.md](./DESIGN.md) for the full design specification.
   - Dark-first palette defined in `src/index.css`: background `#0A0A0A`, surface `#161616`, primary gold `#F5B800`, secondary gold `#FFD54A`, text `#F5F5F5`, muted `#A8A8A8`, border `#2C2C2C`.
   - Font utility classes: `.font-display` (`Montserrat`), `.font-montserrat-black` (`Montserrat` 900), `.font-tech` (`Orbitron`), `.font-mono-tech` (`JetBrains Mono`), default body (`Plus Jakarta Sans`).
   - Mobile bottom navigation (`MobileBottomNav`) is fixed at the bottom on `< md` viewports; keep `pb-24` / `pb-safe` clearance on pages, modals, and footer.
4. **Motion & Accessibility:**
   - `App.tsx` wraps the tree in `<MotionConfig reducedMotion="user">`.
   - New animations using `motion/react` should respect `useReducedMotion()`.
   - Modals (`EventDetailsModal`, `RegistrationModal`, `AuthModal`) must lock `document.body.style.overflow = 'hidden'`, restore it on cleanup, focus the close button, and close on `Escape`.
5. **Vite Config Constraints:**
   - Do **not** remove the `copy-unbundled-src-assets` plugin or the `DISABLE_HMR` check in `vite.config.ts`.
6. **Untracked / Reference Files:**
   - `src/PINNACLE_27_Intro.html`, `src/PINNACLE’27 _ International Level Technical Symposium.html`, and `src/pinnacle-timeline.json` are standalone reference/prototype files not imported by the React app. Do not modify or wire them in unless explicitly requested.

---

## 6. Verification Checklist

Before finishing any code change:
1. Run `npm run lint` (`tsc --noEmit`) and confirm zero errors.
2. Run `npm run build` if you changed imports, assets, CSS, or Vite config.
3. If you modified `firestore.rules`, remind the user to deploy rules to Firebase.
4. If you modified `server.ts` or API payloads, start the server and verify affected `/api/*` routes.
