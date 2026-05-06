# JJMMC ERP System — Demo Mode

A comprehensive Educational ERP platform for medical colleges, built with React + TypeScript + Vite + Tailwind CSS + PWA.

**Currently running in Demo Mode** — all data is generated locally in the browser. Firebase integration is prepared and can be plugged in via a single data-layer swap.

---

## Highlights

- **6 role-based portals**: Admin, Principal, HOD, Faculty, Student, Parent — each with a tailored dashboard and navigation.
- **17+ functional modules** covering the full MBBS lifecycle (Admissions → Internship).
- **Modern UI** built with Tailwind, Lucide icons, and Recharts.
- **Responsive + PWA** — installable on desktop, tablet, and mobile with offline-ready service worker.
- **No backend required to demo** — 300+ students, 60+ faculty, realistic timetables, fees, exams, and clinical postings are generated on first load.

---

## Quick start

```bash
npm install
npm run dev
```

Then open http://localhost:5173 and pick any role card to log in instantly (no password required).

### Demo Accounts

| Role       | Email                          |
| ---------- | ------------------------------ |
| Admin      | `admin@jjmmc.edu.in`           |
| Principal  | (auto from seed)               |
| HOD        | (auto from seed)               |
| Faculty    | (auto from seed)               |
| Student    | (first seeded student)         |
| Parent     | linked to first student        |

Or click any role card on the login screen — it skips the password.

---

## Modules

| # | Module | Key Features |
|---|---|---|
| 1 | Admissions | Online applications, document verification, fee package assignment, enrolment, funnel analytics |
| 2 | Students | Full directory, filters by year/dept/status, profile pages with academic/fees/attendance/documents tabs |
| 3 | Faculty | Directory, NMC-compliant establishment records (qualification, publications, FDPs, seminars), Principal/HOD flags |
| 4 | Fees | Online collection (demo gateway), reports, category & status breakdown, overdue tracking, receipt generation |
| 5 | Timetable | Weekly grid per year, color-coded by lecture/practical/clinical/tutorial/seminar |
| 6 | Attendance | Bulk marking, mobile/biometric/face-recognition methods, per-student history |
| 7 | Assessments | Create & publish assignments, track submissions vs. enrolled students |
| 8 | Examinations | IA + Final split, grade distribution, subject-wise toppers, RGUHS-ready result sheets |
| 9 | Certificates | TC, Bonafide, NOC, Character, DCI, RGUHS, Internship Completion — with a printable certificate template |
| 10 | Internship | CRMI rotation tracking, batches, mentors, hospitals |
| 11 | Clinical Posting | Department/unit/batch rotations, hour tracking, staff allocation |
| 12 | Hostel | Room allocation, building-wise occupancy, fees per room |
| 13 | Leave | Apply/approve/reject workflow for faculty & students |
| 14 | Payroll | Automated salary processing, statutory components (Basic/HRA/DA/PF/Tax), slip-ready payroll |
| 15 | Store & Inventory | Main + sub store items, vendor, stock value, low-stock alerts |
| 16 | Feedback | Collect ratings from students/faculty/parents/alumni, category analytics |
| 17 | Alumni | Registry with batch, organization, city, donation tracking |
| 18 | Notifications | System alerts, reminders, academic updates |

Each role sees only the modules relevant to it. Student and Parent portals have separate "My …" pages scoped to the signed-in user's data.

---

## Architecture

```
src/
  auth/             Auth context (swappable for Firebase Auth)
  components/       Shared UI: StatCard, DataTable, Modal, StatusBadge, …
  data/
    seed.ts         Deterministic mock data generator (320 students, 60 faculty, timetable, fees …)
    store.ts        Single-source-of-truth data store (localStorage + optional Firestore mirror)
  firebase/
    config.ts       Firebase app/Firestore initialization from VITE_FIREBASE_* env
    firestore.ts   Load / seed / diff-sync helpers for every collection
  layout/           Sidebar, topbar, role-based navigation
  pages/
    dashboards/     One dashboard per role
    student/        Student-scoped pages (my profile, fees, timetable …)
    faculty/        Faculty-scoped pages (mentorship, assigned students)
    …               One page per module
  types/            Shared TypeScript types
```

### Firebase / Firestore integration

Firebase Firestore is wired in as an **optional cloud backing store**. The app still boots instantly from localStorage + the dummy seed; Firestore loads in the background, hydrates the cache when ready, and every UI write is mirrored back.

#### 1. Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com), create a project.
2. In **Build → Firestore Database**, click *Create database* (start in *test mode* for development).
3. In **Project Settings → Your apps**, register a Web app and copy the config values.

#### 2. Add credentials to `.env`

Copy `.env.example` to `.env` and paste your config:

```bash
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

If `.env` is missing, the app falls back to localStorage-only mode (a console warning is printed).

#### 3. First run

`npm run dev` — on the first load with valid credentials, the dummy seed (320 students, 60 faculty, fees, attendance, exams, store, LMS, …) is uploaded to Firestore in batches. Subsequent loads pull from Firestore.

#### How it works

- `src/firebase/config.ts` — initializes the Firebase app from `VITE_FIREBASE_*` env vars.
- `src/firebase/firestore.ts` — load / seed / diff-sync helpers for every top-level collection.
- `src/data/store.ts` — keeps its synchronous `getData() / setData() / subscribe()` API so no page code changes. On boot it asynchronously hydrates from Firestore (or seeds it if empty) and notifies subscribers. Writes are debounced (~800ms) and pushed as incremental diffs.
- `resetData()` clears localStorage and re-seeds Firestore with a fresh dataset.

#### Collections created in Firestore

`users`, `students`, `faculty`, `admissions`, `fees`, `timetable`, `attendance`, `results`, `assessments`, `certificates`, `internships`, `postings`, `leaves`, `payroll`, `storeDepartments`, `storeGroups`, `storeVendors`, `storeItems`, `storePurchases`, `storeIndents`, `storeIssues`, `storeLedger`, `feedback`, `lms`, `notifications`.

Each document is keyed by the entity's `id` field.

> Note: Auth still uses the local `AuthContext`. Swap it for Firebase Auth (`onAuthStateChanged`) when you're ready.

### PWA

The app registers a service worker via `vite-plugin-pwa`. After `npm run build`, the `dist/` folder includes `sw.js`, `manifest.webmanifest`, and cached shell assets — making the app installable and offline-capable.

---

## Stack

- **React 18** + **TypeScript** + **Vite 5**
- **Tailwind CSS** (custom brand palette)
- **React Router 6** for routing
- **Recharts** for analytics
- **Lucide React** icons
- **vite-plugin-pwa** for offline support

---

## License

Demo/internal build for JJMMC. Not for redistribution.
