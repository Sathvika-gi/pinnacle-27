# Design System & Specification — PINNACLE'27

This document is the single source of truth for the visual design language, design tokens, typography, layout architecture, motion choreography, component patterns, and accessibility standards used throughout the **PINNACLE'27** web application.

All values in this guide are sourced directly from the live codebase (`index.html`, `src/index.css`, `src/App.tsx`, and `src/components/*`).

---

## 1. Design Philosophy & Aesthetic Direction

PINNACLE'27 adopts a **dark-first, technical editorial** aesthetic built for an international-level college technical symposium:

- **Obsidian & Gold Contrast:** Deep matte charcoal backgrounds (`#0A0A0A`, `#161616`) paired with high-energy Championship Gold (`#F5B800`, `#FFD54A`) for hierarchy, interactivity, and focal accents.
- **Architectural Precision:** Thin `1px` structural borders (`#2C2C2C`), hairline top accents, coordinate grids (`.bg-tech-grid`), diagonal carbon weave (`.bg-carbon-lines`), and tabular monospace metadata (`JetBrains Mono`) evoke engineering schematics and HUD instrumentation.
- **Mobile-First Ergonomics:** Thumb-friendly bottom navigation (`MobileBottomNav`), bottom-sheet modals on `< sm` viewports, `>= 44px` interactive touch targets, safe-area inset padding (`.pb-safe`), and balanced 2-column mobile action grids.
- **Purposeful Motion:** Smooth deceleration curves (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle interactive 3D tilt/parallax and magnetic CTAs on pointer devices, and full `prefers-reduced-motion` compliance via `<MotionConfig reducedMotion="user">`.

---

## 2. Color System & Design Tokens

Core tokens are defined as CSS custom properties in `:root` inside [src/index.css](./src/index.css).

### 2.1 Core Palette

| Token | CSS Variable | Hex / Value | Usage |
| --- | --- | --- | --- |
| Background | `--bg` | `#0A0A0A` | Primary canvas, page base, inset spec boxes, inputs, scrollbar track |
| Surface | `--surface` | `#161616` | Cards, modals, dropdowns, sticky bars (`backdrop-blur`), icon wells |
| Primary Accent | `--primary` | `#F5B800` | Primary CTAs, active nav states, section eyebrows, focus rings, accents |
| Secondary Accent | `--secondary` | `#FFD54A` | Hover state for primary CTAs, fees, highlights, gradient mid-stops |
| Primary Text | `--text` | `#F5F5F5` | Headings, primary body copy, active button labels on dark surfaces |
| Muted Text | `--muted` | `#A8A8A8` | Secondary descriptions, captions, metadata labels, inactive icons |
| Border | `--border` | `#2C2C2C` | Structural dividers, card outlines, form borders, scrollbar thumb |
| Gold Glow | `--glow` | `rgba(245, 184, 0, 0.35)` | Ambient halos, box shadows, drop shadows, particle lines |

### 2.2 Semantic & Gradient Accents

| Name | Value | Usage |
| --- | --- | --- |
| Signature Gold Text Gradient (`.text-gold-gradient`) | `linear-gradient(135deg, #F5B800 0%, #FFD54A 52%, #FFF3BA 100%)` | Hero `'27` display numeral and signature brand text |
| Gold Divider / Hairline | `linear-gradient(to right, #F5B800, #FFD54A, #F5B800)` | Top scroll progress bar, card top-edge hover reveal, footer divider |
| Title Event Card Tint | `linear-gradient(to bottom right, #161616, #161616, #1f1907)` | Elevated styling for the flagship Title Event card |
| Selection Highlight | `bg-[#F5B800] text-[#0A0A0A]` | Text selection across `<body>` |
| Tap Highlight | `rgba(245, 184, 0, 0.18)` | Mobile `-webkit-tap-highlight-color` |
| Active Tint Fill | `bg-[#F5B800]/12` or `bg-[#F5B800]/15` | Selected dropdown items, active format toggle buttons, confirmation ring |
| Modal Backdrop | `bg-black/80 backdrop-blur-sm` | Behind `EventDetailsModal` and `RegistrationModal` |
| Mobile Drawer Backdrop | `bg-black/75 backdrop-blur-sm` | Behind slide-over mobile navigation drawer |
| Error Border / Surface | `border-red-500/50` or `border-red-500/60`, `bg-red-950/30`, `text-red-300` / `text-red-400` | Inline form validation alerts and error toast notifications |

### 2.3 Background Textures & Overlays

| Utility Class | Definition | Usage |
| --- | --- | --- |
| `.bg-tech-grid` | `1px` gold lines at `rgba(245, 184, 0, 0.055)` on a `48px` grid (`64px` at `>= 768px`) | Hero background, Hackathon hero banner |
| `.bg-carbon-lines` | Repeating `-45deg` diagonal lines `rgba(245, 184, 0, 0.03)` every `14px` | Contrast section bands (e.g., `WelcomeSection`) |
| Ambient Stage Beams | Radial gradients from `rgba(245,184,0,0.22)` / `0.14` to `transparent` | Atmospheric depth behind Hero centerpiece and Hackathon card |
| Bottom Vignette | `bg-gradient-to-t from-[#0A0A0A] to-transparent` | Smooth transition at bottom edge of Hero section |

---

## 3. Typography

Fonts are loaded from Google Fonts in [index.html](./index.html) and mapped to utility classes in [src/index.css](./src/index.css).

### 3.1 Font Families

| Role | Font Family | Loaded Weights | Utility Class | Typical Usage |
| --- | --- | --- | --- | --- |
| Body / Default | `Plus Jakarta Sans`, `system-ui`, sans-serif | `400, 500, 600, 700` | *(default on `html`)* | Paragraphs, UI labels, buttons, form controls |
| Display / Headings | `Montserrat`, `Plus Jakarta Sans`, sans-serif | `600, 700, 800, 900` | `.font-display` | Section headings, card titles, modal titles |
| Display Heavy | `Montserrat`, `Plus Jakarta Sans`, sans-serif | `900` | `.font-montserrat-black` | High-impact page titles (e.g., `GET IN TOUCH`) |
| Technical / Brand | `Orbitron`, `Montserrat`, sans-serif | `600, 700, 800` | `.font-tech` | Wordmark (`PINNACLE'27`), Hero `<h1>`, Hackathon `<h1>`, countdown digits |
| Technical Mono | `JetBrains Mono`, `ui-monospace`, monospace | `400, 500, 600` | `.font-mono-tech` | Eyebrows, badges, dates, fees, team sizes, event numbers, form labels |

> **Note:** `AGENTS.md` mentions `Syne` for `.font-display`, but the live stylesheet (`src/index.css`) and font link (`index.html`) use `Montserrat`. `Montserrat` is the authoritative display font.

### 3.2 Typographic Conventions & Scale

- **Body tracking:** `letter-spacing: 0.005em` globally on `body`, antialiased rendering.
- **Numeric alignment:** `.tabular-nums` (built into `.font-mono-tech` and available standalone) is required on countdown digits, event numbers (`#01`), team sizes, fees, and stat counters.
- **Section Eyebrows:** `font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800]` (often numbered, e.g., `01. The Symposium`, `03. Why Join Us`).
- **Hero Wordmark `<h1>`:** Fluid scale `clamp(2.2rem, 7.5vw, 4.75rem)`, `font-tech font-extrabold tracking-[0.06em] leading-[1.02]`.
- **Section Headings `<h2>`:** `font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08] text-balance`.
- **Card Titles `<h3>`:** `font-display font-extrabold text-lg sm:text-2xl` (`text-2xl sm:text-4xl` for Title Event).
- **Form Labels:** `font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]`.
- **Uppercase Micro-CTAs:** `text-xs font-bold tracking-wider uppercase`.

---

## 4. Layout, Spacing & Elevation

### 4.1 Container & Breakpoints

Uses Tailwind CSS v4 default breakpoints:

- **Mobile base:** `< 640px` (`sm`) — single-column stacks, 2-column action bars, bottom-sheet modals, fixed `56px` top bar and `56px` bottom tab bar.
- **Tablet (`md`):** `768px` — desktop top navbar (`72px`), `MobileBottomNav` hidden, horizontal grid expansion.
- **Desktop (`lg`):** `1024px` — 12-column editorial grids (`lg:grid-cols-12`).
- **Max Content Width:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` across header, sections, pages, and footer.

### 4.2 Vertical Rhythm & Safe Areas

- **Standard Section Padding:** `py-16 sm:py-24 lg:py-28 border-t border-[#2C2C2C]` (compact variant: `py-14 sm:py-20`).
- **Sub-page Top Clearance:** `pt-20 md:pt-28` to clear the fixed navbar (`56px` mobile / `72px` desktop).
- **Bottom Navigation Clearance:** Pages and footer apply `pb-24 md:pb-24` (or `md:pb-10` in footer) so content never hides behind the fixed `MobileBottomNav`.
- **Safe Area Inset:** `.pb-safe` applies `padding-bottom: env(safe-area-inset-bottom, 0px)` on `MobileBottomNav` and sticky modal footers.

### 4.3 Z-Index Layer Stack

| Layer | `z-index` | Component |
| --- | --- | --- |
| Main Content | `z-0` / `z-10` | Page sections, hero content, pedestal |
| Mobile Bottom Nav | `z-[88]` | `MobileBottomNav` |
| Desktop / Mobile Top Bar | `z-[90]` | `Navbar` |
| Mobile Slide-Over Drawer | `z-[95]` | `Navbar` drawer & backdrop |
| Event Details Modal | `z-[110]` | `EventDetailsModal` |
| Registration Modal | `z-[115]` | `RegistrationModal` |
| Scroll Progress Bar | `z-[120]` | `ScrollProgress` |
| Toast Notifications | `z-[140]` | `ToastContainer` |

### 4.4 Border Radii

| Radius Class | Usage |
| --- | --- |
| `rounded-lg` (`8px`) | Top navbar CTA, magnetic buttons, dropdown menu items, small icon buttons, logo badge |
| `rounded-xl` (`12px`) | Form inputs, inner spec boxes, card action buttons, dropdown container, toast cards, icon wells |
| `rounded-2xl` (`16px`) | Event cards, Hackathon hero card, Contact info cards, Schedule preview cards, desktop modals |
| `rounded-t-3xl` (`24px` top) | Mobile bottom-sheet modals (`EventDetailsModal`, `RegistrationModal`) |
| `rounded-full` | Hero emblem pedestal, orbital ambient blurs, scroll handle pill, success icon ring |

### 4.5 Shadows & Glows

| Level / Context | Shadow Value |
| --- | --- |
| Scrolled Navbar | `0 8px 32px rgba(0, 0, 0, 0.45)` |
| Mobile Bottom Nav | `0 -8px 30px rgba(0, 0, 0, 0.65)` |
| Dropdown Menu | `0 20px 50px rgba(0, 0, 0, 0.8)` |
| Toast Card | `0 16px 40px rgba(0, 0, 0, 0.75)` |
| Modal Dialog | `0 28px 80px rgba(0, 0, 0, 0.9)` |
| Primary Button Hover | `0 10px 28px -6px rgba(245, 184, 0, 0.45)` |
| Secondary Button Hover | `0 10px 28px -10px rgba(245, 184, 0, 0.3)` |
| Card Hover Glow | `0 14px 34px -12px rgba(245, 184, 0, 0.35)` |
| Title Event Card Glow | `0 18px 46px -14px rgba(245, 184, 0, 0.35)` |
| Hero Pedestal | `0 20px 60px rgba(0, 0, 0, 0.9), 0 0 40px rgba(245, 184, 0, 0.16)` |
| Scroll Progress Bar | `0 0 10px rgba(245, 184, 0, 0.6)` |

---

## 5. Motion & Animation Language

Motion uses **Motion** (`motion/react`) for declarative scroll/enter/exit animations and CSS `@keyframes` in [src/index.css](./src/index.css) for continuous ambient and utility effects.

### 5.1 Timing & Easing Tokens

Defined in `:root`:

- `--ease`: `cubic-bezier(0.22, 1, 0.36, 1)` — primary snappy ease-out used across reveals, modals, buttons, and hovers.
- `--ease-curtain`: `cubic-bezier(0.77, 0, 0.18, 1)` — dramatic curtain / intro transitions.
- `--fast`: `180ms` — button press/hover micro-interactions.
- `--med`: `350ms` — card elevation, drawer slides, tab/nav transitions.
- `--slow`: `700ms` — hero reveals, divider draws, major opacity fades.

### 5.2 Keyframe Animations (`src/index.css`)

| Animation / Class | Behavior | Duration / Loop |
| --- | --- | --- |
| `.animate-ambient-drift` | Subtle drift (`translate3d(2%, -2%) scale(1.06)`) and opacity pulse (`0.24` → `0.34`) | `14s ease-in-out infinite` |
| `.animate-sheen` | Horizontal highlight sweep (`-120%` → `220%`) | `6s var(--ease) infinite` |
| `.digit-flip` | Countdown digit exit up / enter from below | `300ms var(--ease)` |
| `.animate-cta-pulse` | Gentle gold box-shadow pulse on Hackathon CTA | `3s ease-in-out infinite` |
| `.animate-shake` | Horizontal error shake (`±6px`, then `-4px`) on invalid form submit | `400ms var(--ease)` |
| `.nav-link-underline` | Left-origin `scaleX(0 → 1)` `2px` `#F5B800` underline on hover or `data-active="true"` | `250ms var(--ease)` |
| Intro Sequence | `introOpenLeft`, `introOpenRight`, `introFadeOut`, `introLogoIn`, `introRingDraw`, `introRise` | Orchestrated by `IntroLoader` |

### 5.3 Interactive & Scroll Effects

- **Hero Canvas Network:** Responsive golden particle field (`20` particles `< 768px`, `48` on desktop) with pointer attraction within `180px` and connecting lines within `130px`. Disabled from looping when reduced motion is preferred.
- **3D Tilt & Parallax (`Hero`):** Desktop-only (`pointer: fine`) subtle perspective tilt (`rotateX` ±5.5°, `rotateY` ±6.5°) and pedestal/grid parallax on pointer move.
- **Orbital SVG Circuitry (`Hero`):** Counter-rotating segmented gold rings (`38s` clockwise outer, `26s` counter-clockwise inner) + static hexagonal frame and corner traces.
- **`AnimatedText`:** Scroll-reveal entrance (`opacity: 0, y: 24, filter: blur(6px)` → crisp visible), `viewport={{ once: true, amount: 0.2 }}`, duration `0.65s`.
- **`MagneticButton`:** Desktop-only subtle cursor pull clamped to `x: [-8, 8]`, `y: [-6, 6]`; `active:scale-[0.97]` tap feedback on all devices.
- **`ScrollProgress`:** Fixed `2px` gold gradient bar at top of viewport driven via `requestAnimationFrame` on scroll.
- **Intro Blank State:** `[data-intro-blank="true"] .intro-fade-layer` forces `opacity: 0` during `IntroLoader` intro/impact stages, then transitions smoothly in over `0.8s`.

---

## 6. Core Component Patterns

### 6.1 Navigation

- **`Navbar`** (`src/components/Navbar.tsx`): 3-zone layout (Brand logo + `PINNACLE'27` wordmark / Primary nav links with `Events` category dropdown / Single `Register Now` primary CTA + mobile hamburger). Transparent gradient at top; switches to `bg-[#161616]/94 backdrop-blur-md border-b border-[#2C2C2C]` after `24px` scroll.
- **Mobile Drawer:** Right-anchored slide-over (`w-[86%] max-w-sm bg-[#0A0A0A] border-l border-[#2C2C2C]`), collapsible Events category accordion, full-width primary CTA at bottom.
- **`MobileBottomNav`** (`src/components/MobileBottomNav.tsx`): Fixed 5-column grid (`Home`, `About`, `Hackathon`, `Events`, `Contact`), `h-14` + `.pb-safe`, active tab shows a `2px` top gold indicator bar and bold `strokeWidth={2.4}` icon.

### 6.2 Buttons (`MagneticButton` & Inline CTAs)

| Variant | Default | Hover | Active / Disabled |
| --- | --- | --- | --- |
| Primary | `bg-[#F5B800] text-[#0A0A0A]` | `bg-[#FFD54A] -translate-y-0.5` + gold shadow | `active:scale-[0.97]`; `disabled:opacity-60` |
| Secondary | `bg-[#161616] text-[#F5F5F5] border border-[#2C2C2C]` | `border-[#F5B800] text-[#F5B800] -translate-y-0.5` | `active:scale-[0.97]` |
| Ghost | `bg-transparent text-[#F5F5F5]` | `text-[#F5B800]` | — |
| Closed / Unavailable | `bg-[#2C2C2C] text-[#A8A8A8] cursor-not-allowed` | No lift | Used for `REGISTRATION CLOSED` |

### 6.3 Cards & Data Display

- **`EventCard`** (`src/components/EventCard.tsx`): `rounded-2xl border-[#2C2C2C] bg-[#161616] p-5 sm:p-7`, top-edge `2px` gold gradient reveal on hover (`scale-x-100` permanently on Title Event). Inner `#0A0A0A` 2-column spec box shows **Team Size** and **Entry Fee** (`#FFD54A`). Footer splits into `Event Brief` (secondary outlined) and `Enroll Solo` / `Enroll Team` (primary gold).
- **Editorial Stat Strip (`WelcomeSection`):** Full-width `border-y border-[#2C2C2C]` container with `grid-cols-3 divide-x divide-[#2C2C2C]` and count-up tabular numbers.
- **Category Vector Illustrations (`EventCategory`, `EventsPage`):** Minimalist single-weight gold wireframe SVGs (`stroke="#F5B800" strokeWidth="1.2"`, accent dots in `#FFD54A`) anchored bottom-right at `opacity-35`, brightening to `opacity-70` on hover.

### 6.4 Modals & Sheets (`EventDetailsModal`, `RegistrationModal`)

- Mobile: bottom sheet (`items-end rounded-t-3xl max-h-[90dvh/92dvh]`) with centered drag-handle pill (`w-10 h-1 rounded-full bg-[#2C2C2C]`) and sticky bottom action footer with safe-area padding.
- Desktop (`sm+`): centered dialog (`max-w-2xl rounded-2xl border border-[#2C2C2C]`).
- Required behavior: lock `document.body.style.overflow = 'hidden'` while open (restore on cleanup), auto-focus close button (`w-11 h-11`), close on `Escape` or backdrop click.

### 6.5 Form Controls

Standard input styling (from `RegistrationModal.tsx`):

```css
w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C]
text-base sm:text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50
focus:border-[#F5B800] focus:outline-none transition-colors
```

- Uses `text-base` (`16px`) on mobile to prevent iOS Safari auto-zoom on focus, stepping down to `sm:text-sm` on desktop.
- Validation failures display an inline `role="alert"` red banner and trigger `.animate-shake` on the modal container.

### 6.6 Feedback & Timers

- **`ToastContainer`** (`src/components/Toast.tsx`): `aria-live="polite"`, fixed `bottom-20` on mobile (clears `MobileBottomNav`) and `bottom-5 right-5` on desktop. Surface `#161616` with type-specific border/icon (`success`: `#F5B800`, `error`: `red-500/60`, `info`: `#2C2C2C` + `#FFD54A`).
- **`CountdownTimer`** (`src/components/CountdownTimer.tsx`): 7-track responsive grid (`grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]`) so `DD : HH : MM : SS` fits on a single row down to `375px` width. Displays `00` gracefully with `Schedule: To be announced` when `targetIsoDate` is `null`.

### 6.7 Iconography & Brand Assets

- **Icons:** `lucide-react` exclusively for UI icons (except simple custom brand SVGs for Instagram/LinkedIn in `Footer.tsx` and custom wireframe hero/category artwork). Standard sizes: `w-3.5 h-3.5` (inline/micro), `w-4 h-4` (buttons/cards), `w-5 h-5` (modal close/specs), `w-[19px] h-[19px]` (bottom nav).
- **Logos (`BRAND_ASSETS` in `src/config/symposium.ts`):**
  - Pinnacle emblem (`pinnacleLogo`, `introLogo`)
  - Easwari Engineering College white wordmark (`collegeLogo`)
  - IT Student Association badge (`associationLogo` — placed inside a light `#F5F5F5` rounded-lg container in the footer for legibility against the dark theme)

### 6.8 Custom Scrollbar

Defined globally in `src/index.css`: `8px` width/height, `#0A0A0A` track, `#2C2C2C` rounded thumb (`4px`), `#F5B800` on hover. Horizontal mobile scrollers hide scrollbars with `.no-scrollbar`.

---

## 7. Accessibility Standards

- **Reduced Motion:** `<MotionConfig reducedMotion="user">` wraps the app in `src/App.tsx`, components check `useReducedMotion()`, and `src/index.css` includes a `@media (prefers-reduced-motion: reduce)` rule collapsing animation/transition durations to `0.01ms` and disabling smooth scrolling.
- **Focus Visibility:** Global `:focus-visible` ring uses `2px solid #F5B800` with `outline-offset: 3px`.
- **Touch Targets:** Minimum interactive height/width of `44px` (`min-h-[44px]` / `w-11 h-11`) for mobile controls, buttons, and modal close buttons (`40px` minimum for compact header CTA).
- **ARIA & Landmarks:** Semantic `<header>`, `<nav aria-label="...">`, `<main>`, `<footer>`, `aria-current="page"` on active bottom tab, `role="dialog" aria-modal="true" aria-labelledby="..."` on modals, `role="timer" aria-live="off"` on countdown, `role="status"` inside `aria-live="polite"` toast container, `role="alert"` on form error banners, and `aria-hidden="true"` on purely decorative SVGs, grids, glows, and dividers.
- **Hash Routing:** All internal links use `href="#/..."` hash routes managed in `src/App.tsx`.
