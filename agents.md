# Agents Guide — PINNACLE'27

This document provides operational instructions for AI coding agents working in the **PINNACLE'27** repository. For full domain, architecture, and feature details, see [CONTEXT.md](./CONTEXT.md). For visual design tokens, typography, motion, and component styling specifications, see [DESIGN.md](./DESIGN.md).

---

## 1. Project Overview

PINNACLE'27 is the official web application for the International Level Technical Symposium organized by the Department of Information Technology, Easwari Engineering College (Autonomous), Chennai.

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Motion (`motion/react`), Lucide Icons (`lucide-react`).
- **Backend:** Express (`server.ts`) running via `tsx` on port `3000` (default), serving `/api/*` endpoints and acting as the Vite dev middleware host in development or static file server (`dist/`) in production.
- **Persistence:** Local JSON files under `data/` (`data/contacts.json`, `data/registrations.json`) created on demand by `server.ts`.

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
├── DESIGN.md                  # Visual design system, tokens, typography, motion & component specs
├── server.ts                  # Express server, API routes, Vite dev middleware / prod static serving
├── index.html                 # Root HTML shell, Google Fonts, dark theme body defaults
├── vite.config.ts             # Vite + React + Tailwind v4 + asset copy plugin + HMR toggle
├── tsconfig.json              # TS config (@/* alias maps to ./*)
├── package.json               # Dependencies and scripts
├── .env.example               # Environment variables template (GEMINI_API_KEY, APP_URL)
├── metadata.json              # AI Studio app metadata
├── public/assets/aistudio/    # Brand logos and reference PDFs
└── src/
    ├── main.tsx               # React root mount
    ├── App.tsx                # Hash router (#/...), global state, modal/toast orchestration
    ├── index.css              # Tailwind v4 import, CSS custom properties, keyframe animations
    ├── types.ts               # Shared TypeScript types (PageRoute, SymposiumEvent, etc.)
    ├── config/
    │   └── symposium.ts       # Central config: brand assets, hackathon details, contact, socials, URLs
    ├── data/
    │   └── events.ts          # 5 categories and 22 symposium events
    └── components/            # UI pages, sections, modals, and shared primitives
```

---

## 4. Where to Make Common Changes

- **Update event details, fees, team sizes, or rules:** Edit `ALL_EVENTS` and `EVENT_CATEGORIES` in [src/data/events.ts](./src/data/events.ts).
- **Set external Google Form registration links:** Update `SYMPOSIUM_CONFIG.eventRegistrationUrls` or `SYMPOSIUM_CONFIG.hackathon.registrationUrl` in [src/config/symposium.ts](./src/config/symposium.ts). When `null`, the app uses the built-in `RegistrationModal` backed by `POST /api/registrations`.
- **Update hackathon date/countdown or close registration:** Edit `SYMPOSIUM_CONFIG.hackathon` (`targetIsoDate`, `registrationClosed`, `registrationDeadlineIso`) in [src/config/symposium.ts](./src/config/symposium.ts).
- **Update coordinator, HOD, venue, or social links:** Edit `SYMPOSIUM_CONFIG.contact` and `SYMPOSIUM_CONFIG.socials` in [src/config/symposium.ts](./src/config/symposium.ts); update HOD and Club Coordinator bio cards in [src/components/AboutPage.tsx](./src/components/AboutPage.tsx).
- **Update API validation or storage:** Edit [server.ts](./server.ts) and keep client-side validation in [src/components/RegistrationModal.tsx](./src/components/RegistrationModal.tsx) and [src/components/ContactForm.tsx](./src/components/ContactForm.tsx) synchronized.
- **Add a new page route:** Add the route union value to `PageRoute` in [src/types.ts](./src/types.ts), update `parseHashRoute` and `navigate` in [src/App.tsx](./src/App.tsx), and add navigation entries in [src/components/Navbar.tsx](./src/components/Navbar.tsx), [src/components/MobileBottomNav.tsx](./src/components/MobileBottomNav.tsx), and [src/components/Footer.tsx](./src/components/Footer.tsx).

---

## 5. Conventions & Guardrails

1. **Routing:** Uses hash-based SPA routing (`#/`, `#/about`, `#/hackathon`, `#/events/<category>`, `#/contact`) managed in `src/App.tsx`. Do not introduce `BrowserRouter` without updating `server.ts` and all `href="#/..."` links.
2. **Styling & Theme:** See [DESIGN.md](./DESIGN.md) for the full design specification.
   - Dark-first palette defined in `src/index.css`: background `#0A0A0A`, surface `#161616`, primary gold `#F5B800`, secondary gold `#FFD54A`, text `#F5F5F5`, muted `#A8A8A8`, border `#2C2C2C`.
   - Font utility classes: `.font-display` (`Montserrat`), `.font-montserrat-black` (`Montserrat` 900), `.font-tech` (`Orbitron`), `.font-mono-tech` (`JetBrains Mono`), default body (`Plus Jakarta Sans`).
   - Mobile bottom navigation (`MobileBottomNav`) is fixed at the bottom on `< md` viewports; keep `pb-24` / `pb-safe` clearance on pages, modals, and footer.
3. **Motion & Accessibility:**
   - `App.tsx` wraps the tree in `<MotionConfig reducedMotion="user">`.
   - New animations using `motion/react` should respect `useReducedMotion()`.
   - Modals (`EventDetailsModal`, `RegistrationModal`) must lock `document.body.style.overflow = 'hidden'`, restore it on cleanup, focus the close button, and close on `Escape`.
4. **Vite Config Constraints:**
   - Do **not** remove the `copy-unbundled-src-assets` plugin or the `DISABLE_HMR` check in `vite.config.ts`.
5. **Untracked / Reference Files:**
   - `src/PINNACLE_27_Intro.html`, `src/PINNACLE’27 _ International Level Technical Symposium.html`, and `src/pinnacle-timeline.json` are standalone reference/prototype files not imported by the React app. Do not modify or wire them in unless explicitly requested.

---

## 6. Verification Checklist

Before finishing any code change:
1. Run `npm run lint` (`tsc --noEmit`) and confirm zero errors.
2. Run `npm run build` if you changed imports, assets, CSS, or Vite config.
3. If you modified `server.ts` or API payloads, start the server and verify `/api/health`, `/api/contact`, or `/api/registrations` behavior.
