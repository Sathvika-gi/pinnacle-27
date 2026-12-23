# Project Context — PINNACLE'27

## 1. Identity & Purpose

**PINNACLE'27** is the International Level Technical Symposium hosted by the **Department of Information Technology, Easwari Engineering College (Autonomous), Chennai**.

- **Tagline:** *Innovate. Compete. Conquer.*
- **Flagship Hackathon:** *DEV ARENA '27 – 1.0* (8-Hour Hackathon)
- **Scope:** 22 events across 5 categories (`technical`, `playground`, `fiesta`, `title`, `online`) plus the 8-hour hackathon.

---

## 2. Tech Stack

| Layer | Technology | Version / Details |
| --- | --- | --- |
| UI Framework | React | `^19.0.1` |
| Language | TypeScript | `^7.0.2` (`ES2022`, `bundler` moduleResolution, `noEmit: true`) |
| Bundler | Vite | `^8.3.0` with `@vitejs/plugin-react` `^6.1.1` |
| Styling | Tailwind CSS | `^4.3.3` via `@tailwindcss/vite` |
| Animations | Motion | `motion` `^12.23.24` (`motion/react`) + CSS keyframes |
| Icons | Lucide React | `^0.546.0` |
| Backend Server | Express | `^4.21.2` executed via `tsx` (`^4.21.0`) |
| Environment | dotenv | `^17.2.3` |
| AI SDK (installed) | `@google/genai` | `^2.4.0` (listed in `package.json` / `.env.example`; not currently imported in `server.ts` or `src/`) |

---

## 3. Architecture & Runtime Flow

### Server & Asset Serving (`server.ts`)
- Listens on `0.0.0.0:${PORT}` where `PORT = Number(process.env.PORT) || 3000`.
- Parses JSON request bodies up to `1mb`.
- **Development (`NODE_ENV !== 'production'`):** Dynamically imports `vite` and attaches `vite.middlewares` in `middlewareMode: true` (`appType: 'spa'`).
- **Production (`NODE_ENV === 'production'`):** Serves static files from `dist/` and falls back all unmatched GET routes to `dist/index.html`.

### Client Application (`src/App.tsx`)
- Root mounted in `src/main.tsx` into `#root`.
- Wrapped in `<MotionConfig reducedMotion="user">`.
- **Hash Routing:** `parseHashRoute()` reads `window.location.hash` and resolves:
  - `#/` → `home`
  - `#/about` → `about`
  - `#/hackathon` → `hackathon`
  - `#/events/<category>` → `events` (valid categories: `technical`, `playground`, `fiesta`, `title`, `online`; defaults to `technical`)
  - `#/contact` → `contact`
- Listens to both `hashchange` and `popstate` events; `navigate()` updates state, calls `window.history.pushState`, and smooth-scrolls to top.
- **Global Overlays:**
  - `ScrollProgress`: Top 2px gold progress bar synced via `requestAnimationFrame`.
  - `IntroLoader`: Full-screen curtain + SVG ring + letter-by-letter reveal (`2450ms`, skipped if `prefers-reduced-motion` or `sessionStorage.getItem('pin27') === '1'`, skippable via click/Escape/Space/Enter).
  - `RegistrationModal`: Opens when registering for an event without an external `registrationUrl`.
  - `ToastContainer`: Displays success/error/info notifications for 5 seconds.

---

## 4. Pages & Components (`src/components/`)

| Component | Role |
| --- | --- |
| `Navbar.tsx` | Fixed top header (56px mobile, 72px desktop), desktop Events category dropdown, mobile slide-over drawer, and Quick Register CTA |
| `MobileBottomNav.tsx` | Fixed 5-tab mobile bottom dock (`Home`, `About`, `Hackathon`, `Events`, `Contact`) |
| `Hero.tsx` | Full-viewport hero with interactive HTML5 `<canvas>` particle network, 3D pointer tilt emblem, orbital SVG circuitry, and primary CTAs |
| `WelcomeSection.tsx` | Symposium intro and 3-column animated count-up strip (`22 Events`, `5 Categories`, `8-Hr Hackathon`) |
| `EventCategory.tsx` | 5-category showcase (mobile swipeable snap deck + quick-jump pills; desktop 12-column bento grid with custom SVGs) |
| `WhyTakePart.tsx` | 4 alternating editorial bands (`COMPETE`, `LEARN`, `SHOWCASE`, `CELEBRATE`) + Hackathon spotlight card |
| `AboutPage.tsx` | Symposium overview, 3 pillars (`INNOVATE`, `COMPETE`, `CONQUER`), Host Dept (IT) & Host Institution (EEC) cards, HOD & Club Coordinators section, and 4 "What to expect" stats |
| `HackathonPage.tsx` | `DEV ARENA '27 – 1.0` landing page with `CountdownTimer`, registration state (`isClosed` / deadline check), details table, and why-join list |
| `CountdownTimer.tsx` | Live `Days : Hours : Mins : Secs` countdown (`targetIsoDate: string \| null`; displays `"Schedule: To be announced"` when `null`) |
| `EventsPage.tsx` | Category tabs with shared `layoutId` underline, category search input, desktop table for `technical` events, card grids (`EventCard`) for all others, and 4-step registration guide |
| `EventCard.tsx` | Event card with category/subtitle metadata, team size, fee, "View Details", and "Register" buttons |
| `EventDetailsModal.tsx` | Accessible dialog / mobile bottom sheet showing team size, fee, overview, rules, evaluation criteria, and status notes |
| `RegistrationModal.tsx` | Dynamic registration form adapting to team size (`minMembers`/`maxMembers`), Badminton Singles/Doubles (`hasFormatChoice`), and gaming IDs (`requiresInGameId`), or external Google Form redirect |
| `ContactForm.tsx` | Contact details cards (Coordinator, HOD, Department/College, Venue) + inquiry form submitting to `POST /api/contact` |
| `Footer.tsx` | Brand/college/association logos, tagline animation, navigation & category links, `SocialIcon` SVG social links, copyright, and back-to-top button |
| `AnimatedText.tsx` | Scroll-triggered reveal wrapper (`whileInView`) respecting `useReducedMotion()` |
| `MagneticButton.tsx` | Pointer-tracking button with `primary`, `secondary`, and `ghost` variants |

---

## 5. Configuration & Event Data

### Configuration (`src/config/symposium.ts`)
- `BRAND_ASSETS`: Points to `/assets/aistudio/` logos (`pinnacleLogo`, `collegeLogo`, `associationLogo`).
- `SYMPOSIUM_CONFIG`:
  - Symposium metadata (`name`, `subtitle`, `tagline`, `department`, `college`, `location`, `symposiumDateLabel`, `registrationFeePaymentNote`).
  - `hackathon`: `DEV ARENA '27 – 1.0` details. Currently `targetIsoDate: null`, `registrationClosed: false`, `registrationDeadlineIso: null`, `registrationUrl: null`.
  - `eventRegistrationUrls`: Map of all 22 event IDs to `string | null` (all currently `null`, routing to the built-in modal).
  - `contact` & `socials`: Coordinator, HOD, address, mapLink, Instagram & LinkedIn URLs configured, and YouTube placeholder (`"To be confirmed"` / `null`).

### Event Catalog (`src/data/events.ts`)
22 events across 5 categories:
1. **Technical (10):**
   - Team of 3 (`₹150/team` unless noted): `promptverse`, `pixelcraft`, `algobidz`, `innovate-x` (`₹200/team`), `code-rewind`, `syntax-storm`, `cipher-trail`, `tech-thesis` (`₹200/team`), `crack-the-code`.
   - Solo (`₹50/person`): `brand-mayhem`.
   - *Note:* Technical events currently carry a `statusNote` indicating detailed rules and round structures will be published later.
2. **Playground (3):**
   - `goalstorm` (Football, 7 members, `₹350/team`)
   - `boundary-x` (Cricket, 8 members, `₹400/team`)
   - `smash-sphere` (Badminton, `hasFormatChoice: true`, Singles `₹100/person` / Doubles `₹50/person`)
3. **Fiesta (4):**
   - `chroma-quest` (1 member, `₹50/person`)
   - `tech-talkdown` (1 member, `₹50/person`)
   - `mindcache` (3 members, `₹150/team`)
   - `ctrl-alt-chaos` (3 members, `₹150/team`)
4. **Title Event (1):**
   - `mr-ms-pinnacle` (1 member, `₹100/person`)
5. **Online (4):**
   - `drop-zone` (BGMI, 4 members, `₹200/team`, `requiresInGameId: true`)
   - `snapstory` (Photography, 1 member, `₹50/person`)
   - `reel-rush` (Short video, 1 member, `₹50/person`)
   - `blaze-battle-ground` (Free Fire, 4 members, `₹200/team`, `requiresInGameId: true`)

---

## 6. Backend API (`server.ts`)

All endpoints return JSON. Persistence uses `appendJsonRecord()` writing to `data/contacts.json` and `data/registrations.json`.

### `GET /api/health`
- Returns `200`: `{ status: 'ok', timestamp: string }`.

### `POST /api/contact`
- **Body:** `{ name, email, phone, subject, message }`
- **Validation:** `name.length >= 2`, valid email regex, `phone` has `>= 7` digits, `subject.length >= 2`, `message.length >= 10`.
- **Response (`201`):** `{ ok: true, id: "MSG-...", receivedAt, message }`.

### `POST /api/registrations`
- **Body:** `{ eventId, eventName, category, leadName, teamName?, members?, college, department, yearOfStudy, email, phone, inGameId?, badmintonFormat? }`
- **Validation:** `eventId`, `eventName`, `category` required; `leadName.length >= 2`; `college.length >= 2`, `department.length >= 2`, `yearOfStudy` required; valid email regex; `phone` has `>= 7` digits.
- **Response (`201`):** `{ ok: true, registrationId: "PIN27-...", createdAt, message }`.

---

## 7. Design System (`DESIGN.md`, `src/index.css` & `index.html`)

For the complete design language, spacing, elevation, motion specs, component patterns, and accessibility standards, see [DESIGN.md](./DESIGN.md).

- **Palette:**
  - `--bg: #0A0A0A`, `--surface: #161616`, `--primary: #F5B800`, `--secondary: #FFD54A`
  - `--text: #F5F5F5`, `--muted: #A8A8A8`, `--border: #2C2C2C`, `--glow: rgba(245, 184, 0, 0.35)`
- **Typography (Google Fonts in `index.html`):**
  - `Plus Jakarta Sans` (body), `Montserrat` (`.font-display`, `.font-montserrat-black`), `Orbitron` (`.font-tech`), `JetBrains Mono` (`.font-mono-tech`).
- **Custom Utilities & Animations:**
  - `.text-gold-gradient`, `.bg-tech-grid`, `.bg-carbon-lines`, `.nav-link-underline`, `.digit-flip`, `.animate-ambient-drift`, `.animate-sheen`, `.animate-cta-pulse`, `.animate-shake`, `.pb-safe`, `.no-scrollbar`.
  - Global `@media (prefers-reduced-motion: reduce)` rule disables animations/transitions.

---

## 8. Additional / Reference Assets in Workspace

- `public/assets/aistudio/`: Contains `Pinnacle27_Transitions_Guide_4474395c.pdf`, `Pinnacle_27_Website_Content_edc275eb.pdf`, logo PNGs/JPEGs (including untracked `Logo_solid_notitle.png`).
- Untracked standalone files in `src/` (not imported by the app):
  - `src/PINNACLE_27_Intro.html`
  - `src/PINNACLE’27 _ International Level Technical Symposium.html`
  - `src/pinnacle-timeline.json`
