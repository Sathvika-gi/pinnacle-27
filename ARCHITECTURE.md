# Database & System Architecture — PINNACLE'27

This document is the single source of truth for the **PINNACLE'27** database schema, Cloud Firestore collections, security rules, binary payment proof storage, authentication flows, and server-side persistence.

For visual design specifications, see [DESIGN.md](./DESIGN.md). For operational agent guidelines, see [AGENTS.md](./AGENTS.md). For full product and UI context, see [CONTEXT.md](./CONTEXT.md).

---

## 1. High-Level Architecture

PINNACLE'27 uses a hybrid client/server Firebase architecture backed by **Cloud Firestore** and **Firebase Authentication** (Google Sign-In), plus an Express server (`server.ts`) running **Firebase Admin SDK** for privileged Super Admin and Organizer operations.

```mermaid
flowchart LR
  subgraph Client["Browser Client (React 19 + Firebase JS SDK)"]
    AuthUI["AuthModal / AuthContext"]
    RegUI["RegistrationModal"]
    DashUI["DashboardPage"]
    AdminUI["AdminPage (#/super-admin)"]
    OrgUI["OrganizerPage (#/admin)"]
    Comp["imageCompression.ts"]
  end

  subgraph Server["Express Server (server.ts + firebase-admin)"]
    AdminAPI["/api/admin/*"]
    OrgAPI["/api/organizer/*"]
    ContactAPI["/api/contact"]
  end

  subgraph Firebase["Firebase Project"]
    FAuth["Firebase Auth (Google)"]
    FS["Cloud Firestore"]
  end

  subgraph LocalFS["Local Disk (Legacy / Dev)"]
    ContactsJSON["data/contacts.json"]
    TimelineJSON["src/pinnacle-timeline.json"]
  end

  AuthUI --> FAuth
  AuthUI --> FS
  RegUI --> Comp --> FS
  DashUI --> FS
  AdminUI -->|Bearer HMAC Token| AdminAPI --> FS
  AdminAPI --> FAuth
  OrgUI -->|Bearer HMAC Token| OrgAPI --> FS
  ContactAPI --> ContactsJSON
```

---

## 2. Cloud Firestore Collections Overview

| Collection | Document ID | Client Access | Server (`firebase-admin`) Access | Purpose |
| --- | --- | --- | --- | --- |
| `participants` | `{uid}` (Firebase Auth UID) | Read/Create/Update own doc | Read/Delete during user sweep | Participant profile & onboarding state |
| `registrations` | `PIN27-{ts36}-{rand4}` | Create (when open), Read own | Read/Update (`verified`, `attendance`)/Delete | Event registration metadata (lightweight, no blobs) |
| `payment_proofs` | `{registrationId}` (1:1 with `registrations`) | Create (when open), Read own | Full access | Separate single-doc binary image blob (`bytes`) for UPI payment screenshot |
| `settings` | `registrations` (singleton) | Public Read | Read/Write | Global registration gate (`open` / `pauseMessage`) |
| `event_schedules` | `{eventId}` | Public Read | Read/Write | Dynamic venue, date, and timing overrides |
| `admin_audit_logs` | Auto-generated ID | Denied | Write/Read | Append-only audit trail for Admin & Organizer actions |

---

## 3. Entity-Relationship Diagram

```mermaid
erDiagram
  FIREBASE_AUTH_USER ||--|| PARTICIPANTS : "uid"
  PARTICIPANTS ||--o{ REGISTRATIONS : "participantUid"
  REGISTRATIONS ||--|| PAYMENT_PROOFS : "paymentProofId = id"
  SETTINGS_REGISTRATIONS ||--o{ REGISTRATIONS : "gates creation"
  EVENT_SCHEDULES ||--o{ REGISTRATIONS : "eventId"
```

---

## 4. Detailed Collection Schemas

### 4.1 `participants/{uid}`
Created/updated by the signed-in participant via `src/services/participants.ts` (`saveParticipantProfile`).

| Field | Type | Required | Constraints / Rules | Description |
| --- | --- | --- | --- | --- |
| `uid` | `string` | Yes | Must equal document ID and `request.auth.uid` | Firebase Auth UID |
| `email` | `string` | Yes | `<= 150` chars | Google-verified email address |
| `displayName` | `string` | Yes | `2–120` chars (UI: `2–80`, letters/spaces/`.`/`'`/`-`) | Participant full name |
| `photoURL` | `string \| null` | No | `<= 1000` chars or `null` | Google profile avatar URL |
| `phone` | `string` | Yes | Rules: `7–30` chars; UI/service: exactly 10 digits | Mobile number (numbers only) |
| `college` | `string` | Yes | `2–200` chars (UI: `2–120`) | Institution name |
| `yearOfStudy` | `string` | Yes | Allowed: `I Year`, `II Year`, `III Year`, `IV Year`, `PG` | Academic year |
| `department` | `string` | No | `<= 150` chars | Optional department |
| `gender` | `string` | Yes (writes) / Optional (legacy reads) | Allowed: `'Male'`, `'Female'`, `'Do not disclose'` | Participant gender |
| `profileComplete` | `boolean` | Yes | — | Whether onboarding step 2 is completed |
| `createdAt` | `timestamp` | No | `request.time` on create; immutable on update | Profile creation timestamp |
| `updatedAt` | `timestamp` | Yes | Must equal `request.time` | Last profile update timestamp |

**Indexes:** Single-document reads by `uid` only; no composite index required.

---

### 4.2 `registrations/{registrationId}`
Created atomically alongside `payment_proofs/{registrationId}` in a Firestore `writeBatch` via `src/services/registrations.ts` (`submitRegistration`).

- **Document ID format:** `PIN27-{Date.now().toString(36).toUpperCase()}-{random4}`
- **Design note:** Payment proof images are **never** embedded in this document so list queries (Dashboard, Super Admin, Organizer tables) stay fast and lightweight.

#### Fields written by Client on `create`
| Field | Type | Required | Constraints / Rules | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | Yes | Must equal `registrationId` | Reference ID |
| `eventId` | `string` | Yes | `1–100` chars | Event slug (e.g., `promptverse`, `drop-zone`) |
| `eventName` | `string` | Yes | `1–150` chars | Human-readable event name |
| `category` | `string` | Yes | `1–100` chars | Category label (e.g., `Technical`, `Fiesta`) |
| `leadName` | `string` | Yes | `2–120` chars (UI: `2–80`) | Participant or team lead full name |
| `teamName` | `string` | No | `<= 120` chars (UI: `2–60` when team event) | Team name |
| `members` | `string[]` | No | `<= 10` items (each validated as person name) | Additional team member names (derived from `memberDetails` for backwards compatibility with legacy records/dashboards/exports) |
| `memberDetails` | `TeamMemberDetail[]` | No | `list`, `<= 10` items; each item `{ name, phone, college, department, gender }` | Full per-participant details for additional team members (validated client-side; rules enforce `list && size() <= 10`) |
| `college` | `string` | Yes | `2–200` chars (UI: `2–120`) | Institution name |
| `department` | `string` | Yes | `2–150` chars (UI: `2–80`) | Academic department |
| `yearOfStudy` | `string` | Yes | Allowed: `I Year`, `II Year`, `III Year`, `IV Year`, `PG` | Academic year |
| `gender` | `string` | Yes (writes) / Optional (legacy reads) | Allowed: `'Male'`, `'Female'`, `'Do not disclose'` | Participant / team leader gender |
| `email` | `string` | Yes | Valid email regex, `<= 150` chars | Contact email |
| `phone` | `string` | Yes | Rules: `7–30` chars; UI/service: exactly 10 digits | Mobile number (numbers only) |
| `inGameId` | `string` | No | `<= 200` chars (UI: `3–200` for gaming events) | BGMI / Free Fire ID(s) |
| `badmintonFormat` | `string` | No | `'Singles' \| 'Doubles'` | Format choice when applicable |
| `participantUid` | `string` | Yes | Must equal `request.auth.uid` | Owner Firebase Auth UID |
| `paymentProofId` | `string` | No (Rules) / Yes (Client) | `1–120` chars; set to `registrationId` | Links to `payment_proofs/{paymentProofId}` |
| `createdAt` | `timestamp` | Yes | Must equal `request.time` | Server submission timestamp |

#### Fields managed exclusively by Server (`firebase-admin` / Organizer API)
| Field | Type | Description |
| --- | --- | --- |
| `verified` | `boolean` | Payment/registration verification status |
| `verifiedAt` | `timestamp \| null` | Timestamp of last verification toggle |
| `verifiedBy` | `string \| null` | Actor (`'organizer'`) |
| `attendance` | `Record<string, boolean>` | Per-member check-in map keyed by member index (`"0"`, `"1"`, …) |
| `attendanceUpdatedAt` | `timestamp` | Timestamp of last attendance update |
| `attendanceUpdatedBy` | `string` | Actor (`'organizer'`) |

**Queries used:**
- Participant Dashboard (`src/services/participants.ts`): `where('participantUid', '==', uid)` and fallback `where('email', '==', email)`.
- Super Admin (`server.ts`): `orderBy('createdAt', 'desc').limit(1000)`.
- Organizer Portal (`server.ts`): `where('eventId', '==', eventId)`.
- User deletion sweep (`server.ts`): `where('participantUid', '==', uid)` + `where('email', '==', email)`.

---

### 4.3 `payment_proofs/{proofId}`
Stores each participant's compressed proof-of-payment screenshot (e.g., UPI receipt) as a **separate single Cloud Firestore document** using the native binary `Bytes` type (`Bytes.fromUint8Array(...)`).

- **Document ID format:** Matches `registrationId` (`1:1` relationship).
- **Atomicity:** Written inside the same `writeBatch` as `registrations/{registrationId}` in `src/services/registrations.ts`.
- **Size safety:** Cloud Firestore limits a single document to **1 MiB (1,048,576 bytes)**. The client compressor caps `data` at **850 KB (870,400 bytes)** and security rules enforce `<= 900,000` bytes.

| Field | Type | Required | Constraints / Rules | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | Yes | Must equal `proofId` | Proof document ID |
| `registrationId` | `string` | Yes | `1–120` chars | Linked registration document ID |
| `eventId` | `string` | Yes | `1–100` chars | Event slug |
| `eventName` | `string` | Yes | `1–150` chars | Human-readable event name |
| `participantUid` | `string` | Yes | Must equal `request.auth.uid` | Owner Firebase Auth UID |
| `fileName` | `string` | Yes | `1–255` chars | Original uploaded file name |
| `mimeType` | `string` | Yes | `'image/webp' \| 'image/jpeg' \| 'image/png'` | Stored image MIME type |
| `originalSize` | `int` | Yes | `> 0` | Byte size before compression |
| `compressedSize` | `int` | Yes | `1–900000` | Byte size of stored blob |
| `width` | `int` | Yes | `1–4096` | Final pixel width |
| `height` | `int` | Yes | `1–4096` | Final pixel height |
| `data` | `bytes` | Yes | `1–900000` bytes | Native Firestore binary blob |
| `createdAt` | `timestamp` | Yes | Must equal `request.time` | Server upload timestamp |

#### Client-Side Text-Preserving Compression (`src/utils/imageCompression.ts`)
1. Accepts `image/jpeg`, `image/png`, `image/webp` up to **15 MB** raw input.
2. Leaves files untouched if already `<= 300 KB` and longest edge `<= 1600px` (avoids unnecessary lossy artifacts).
3. Encodes to **WebP** when supported by canvas (sharper text/digits per byte than JPEG), falling back to **JPEG** on white background.
4. Draws with `imageSmoothingEnabled = true` and `imageSmoothingQuality = 'high'`.
5. Adaptive pass schedule:
   - Starts at max edge `1600px` and high quality (`0.84` WebP / `0.86` JPEG) targeting `<= 600 KB`.
   - Steps quality down gently first, and only steps resolution down (`1400 → 1200 → 1024 → 900`) if still over target.
   - Prefers original file if it is smaller than the best re-encoded result and within `850 KB`.
   - Rejects with a clear prompt to crop if still `> 850 KB`.

---

### 4.4 `settings/registrations`
Singleton document controlling whether new registrations (and payment proof uploads) are accepted globally.

| Field | Type | Description |
| --- | --- | --- |
| `open` | `boolean` | When `false`, client UI and Firestore rules block new `registrations` & `payment_proofs` creates |
| `pauseMessage` | `string` | Message shown to users when paused (max `300` chars) |
| `updatedAt` | `timestamp` | Last update time (`FieldValue.serverTimestamp()`) |
| `updatedBy` | `string` | `'super_admin'` |

---

### 4.5 `event_schedules/{eventId}`
Public read-only schedule overrides displayed on the participant dashboard. Written exclusively by `firebase-admin`.

| Field | Type | Description |
| --- | --- | --- |
| `venue` | `string` | Updated venue / room name |
| `time` | `string` | Updated time slot |
| `date` | `string` | Optional updated date label |
| `updatedAt` | `timestamp` | Last update timestamp |

---

### 4.6 `admin_audit_logs/{logId}`
Strictly server-only append-only log written by `logAdminAudit()` in `server/firebaseAdmin.ts`.

| Field | Type | Description |
| --- | --- | --- |
| `action` | `string` | One of: `ADMIN_LOGIN`, `ORGANIZER_LOGIN`, `REGISTRATIONS_PAUSED`, `REGISTRATIONS_RESUMED`, `REGISTRATION_DELETED`, `REGISTRATION_VERIFIED`, `REGISTRATION_UNVERIFIED`, `ATTENDANCE_UPDATED`, `USER_DELETED` |
| `actor` | `'super_admin' \| 'organizer'` | Role performing the action |
| `targetId` | `string \| null` | Target doc ID / UID |
| `targetLabel` | `string \| null` | Human-readable target summary |
| `details` | `string \| null` | Freeform audit details |
| `createdAt` | `timestamp` | Server write timestamp |

---

## 5. Security Rules Summary (`firestore.rules`)

- Default deny on all unmatched paths (`match /{document=**} { allow read, write: if false; }`).
- `settings/registrations` and `event_schedules/{eventId}`: Public `read`, no client `write`.
- `participants/{uid}`: Authenticated owner only (`request.auth.uid == uid`), strict `hasAll` / `hasOnly` field allowlist (including `gender` in `['Male', 'Female', 'Do not disclose']`), immutable `createdAt`, no `delete`.
- `registrations/{registrationId}`:
  - `create`: Authenticated, global gate open, `participantUid == request.auth.uid`, `createdAt == request.time`, strict `hasAll` / `hasOnly` allowlist (including required `gender`, optional `memberDetails` list `<= 10`, legacy `members` list `<= 10`, and `paymentProofId`).
  - `read`: Owner only (by `participantUid` or matching verified token `email`).
  - `update`, `delete`: Denied from client SDK.
- `payment_proofs/{proofId}`:
  - `create`: Authenticated, global gate open, `participantUid == request.auth.uid`, `data is bytes` (`1–900000` bytes), allowed `mimeType`, `createdAt == request.time`, strict `hasAll` / `hasOnly`.
  - `read`: Owner only (`resource.data.participantUid == request.auth.uid`).
  - `update`, `delete`: Denied from client SDK.
- `admin_audit_logs/{logId}`: Completely denied to client SDKs.

---

## 6. Authentication & Authorization

| Actor | Mechanism | Session / Token | Scope |
| --- | --- | --- | --- |
| Participant | Firebase Auth (`GoogleAuthProvider`) | Managed by Firebase JS SDK | Own `participants`, `registrations`, `payment_proofs` |
| Super Admin | `POST /api/admin/login` with `SUPER_ADMIN_PASSWORD` | HMAC-SHA256 signed Bearer token (`8h` TTL) | `/api/admin/*` via `firebase-admin` |
| Organizer | `POST /api/organizer/login` with `ORGANIZER_PASSWORD` | HMAC-SHA256 signed Bearer token (`8h` TTL) | `/api/organizer/*` via `firebase-admin` |

> **Note:** Deleting a user via `DELETE /api/admin/users/:uid` currently deletes the Firebase Auth account, `participants/{uid}`, and linked `registrations` documents in batches. To keep storage clean when deleting registrations or users, consider also deleting corresponding `payment_proofs/{id}` documents in the server sweep.

---

## 7. Local File Persistence (Non-Firestore)

| File | Written By | Purpose |
| --- | --- | --- |
| `data/contacts.json` | `POST /api/contact` (`server.ts`) | Stores contact inquiry submissions (`MSG-{ts36}`) |
| `src/pinnacle-timeline.json` | `GET/POST /api/timeline` (dev only) | Standalone timeline JSON editor file |

---

## 8. Environment Variables

### Client (`VITE_*` — Vite-exposed)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### Server (`server.ts` & `server/firebaseAdmin.ts`)
- `FIREBASE_SERVICE_ACCOUNT_JSON` **or** the triad:
  - `FIREBASE_ADMIN_PROJECT_ID` (falls back to `VITE_FIREBASE_PROJECT_ID`)
  - `FIREBASE_ADMIN_CLIENT_EMAIL`
  - `FIREBASE_ADMIN_PRIVATE_KEY`
- `SUPER_ADMIN_PASSWORD` (and optional `SUPER_ADMIN_SESSION_SECRET`)
- `ORGANIZER_PASSWORD` (and optional `ORGANIZER_SESSION_SECRET`)
- `PORT` (defaults to `3000`)
