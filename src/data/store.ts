import { useEffect, useState } from 'react'
import {
  buildSeed,
  buildDemoUsers,
  DEMO_ACCOUNT_IDS,
  defaultAcademicBatches,
  defaultRoomMasters,
  isDemoUserBroken,
  type SeedData,
} from './seed'
import type { User } from '@/types'
import { repairStudentsPhaseDepartments } from './academic'
import { isFirebaseConfigured } from '@/firebase/config'
import {
  loadFromFirestore,
  replaceFirestoreCollections,
  seedFirestore,
  syncFirestoreCollections,
} from '@/firebase/firestore'

// v7 — MBBS-only admissions seed, no leave module, no CGPA; promotion by phase results.
const STORAGE_KEY = 'jjmmc-erp-data-v7'
const DIRTY_KEY = 'jjmmc-erp-data-v7-dirty'

function markDirty() {
  try {
    localStorage.setItem(DIRTY_KEY, '1')
  } catch {
    // ignore
  }
}

function clearDirty() {
  try {
    localStorage.removeItem(DIRTY_KEY)
  } catch {
    // ignore
  }
}

function isDirty(): boolean {
  try {
    return localStorage.getItem(DIRTY_KEY) === '1'
  } catch {
    return false
  }
}

function ensureMastersShape(data: SeedData) {
  if (!data.batches?.length) {
    ;(data as SeedData).batches = defaultAcademicBatches()
  }
  if (!data.rooms?.length) {
    ;(data as SeedData).rooms = defaultRoomMasters()
  }
}

function loadData(): SeedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as SeedData
      ensureMastersShape(parsed)
      return parsed
    }
  } catch {
    // ignore
  }
  const seed = buildSeed()
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
  } catch {
    // ignore quota errors
  }
  return seed
}

let cached: SeedData | null = null
type Listener = () => void
const listeners = new Set<Listener>()

// Tracks whether we've already kicked off the initial Firestore sync.
let firebaseSyncStarted = false
let initialHydration: Promise<void> | null = null

// Coalesce rapid writes into a single mirror cycle. Kept short so a
// refresh / logout right after a write still has time to flush.
const MIRROR_DEBOUNCE_MS = 250
let mirrorTimer: ReturnType<typeof setTimeout> | null = null
let mirrorInFlight: Promise<void> | null = null
let mirrorAgain = false

export function getData(): SeedData {
  if (!cached) {
    cached = loadData()
    // Repair canonical demo accounts in localStorage immediately so the
    // login screen shows good values even before Firestore loads.
    if (demoAccountsNeedRepair(cached.users || [])) {
      const fresh = buildDemoUsers(cached.faculty, cached.students)
      const freshById = new Map(fresh.map((u) => [u.id, u]))
      const others = cached.users.filter((u) => !freshById.has(u.id))
      cached.users = [...fresh, ...others]
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cached))
      } catch {
        // ignore
      }
      markDirty()
    }
    // Align student.department / subjectAlloted with MBBS phase subjects for
    // each year (fixes legacy rows like 1st Year + Microbiology in local cache).
    if (cached.students?.length && repairStudentsPhaseDepartments(cached.students)) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cached))
      } catch {
        // ignore
      }
      markDirty()
    }
    // Lazily kick off Firestore hydration on first read.
    void hydrateFromFirebase()
  }
  return cached
}

export function setData(updater: (d: SeedData) => SeedData | void) {
  const data = getData()
  const next = updater(data) || data
  cached = { ...next }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cached))
  } catch {
    // ignore
  }
  // Mark dirty BEFORE notifying so any read on a refresh/logout that
  // races with the mirror knows local has unsynced changes.
  markDirty()
  listeners.forEach((l) => l())
  scheduleMirror()
}

export function resetData() {
  localStorage.removeItem(STORAGE_KEY)
  cached = null
  listeners.forEach((l) => l())
  // Re-seed Firestore with a freshly built dataset in the background.
  if (isFirebaseConfigured) {
    const fresh = buildSeed()
    void replaceFirestoreCollections(fresh).catch((err) => {
      // eslint-disable-next-line no-console
      console.warn('[firestore] reset failed:', err)
    })
  }
}

export function subscribe(l: Listener) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useData<T>(selector: (d: SeedData) => T): T {
  // A counter forces a re-render on every store notification, even
  // when the selector returns the same reference. Many call sites
  // mutate entries in-place (e.g. `d.admissions[i].status = '…'`),
  // and we want those changes to surface in the UI.
  const [, force] = useState(0)
  useEffect(() => {
    const unsub = subscribe(() => force((n) => n + 1))
    return () => {
      unsub()
    }
  }, [])
  return selector(getData())
}

// --- Firebase integration -------------------------------------------------

async function hydrateFromFirebase() {
  if (firebaseSyncStarted) return
  firebaseSyncStarted = true
  if (!isFirebaseConfigured) return
  installUnloadHandler()
  initialHydration = doHydrate()
  await initialHydration
}

let unloadHandlerInstalled = false
function installUnloadHandler() {
  if (unloadHandlerInstalled) return
  if (typeof window === 'undefined') return
  unloadHandlerInstalled = true
  // On a refresh/logout, fire any pending debounced mirror
  // synchronously so the SDK's network request leaves the tab.
  const flush = () => {
    if (mirrorTimer) {
      clearTimeout(mirrorTimer)
      mirrorTimer = null
      void runMirror()
    }
  }
  window.addEventListener('beforeunload', flush)
  window.addEventListener('pagehide', flush)
}

async function doHydrate() {
  try {
    const local = cached ?? loadData()
    const dirtyOnBoot = isDirty()

    if (dirtyOnBoot) {
      // Local has writes the previous session never managed to push.
      // Send them first so the upcoming read doesn't clobber them.
      // (`syncFirestoreCollections` has an empty diff index here, so
      // nothing is deleted — only `set` ops fire.)
      try {
        await syncFirestoreCollections(local)
        clearDirty()
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn(
          '[firestore] flushing local changes failed; keeping local cache as source of truth:',
          err
        )
        return
      }
    }

    const remote = await loadFromFirestore()
    if (remote === null) {
      // Firestore is empty. Seed it with our local dataset.
      try {
        await seedFirestore(local)
        clearDirty()
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn('[firestore] seeding failed:', err)
      }
      return
    }
    // Firestore has data. Merge it onto the local cache so static
    // constants (departments / years) aren't lost.
    const merged: SeedData = { ...local, ...remote } as SeedData
    ensureMastersShape(merged)
    if (merged.students?.length) {
      repairStudentsPhaseDepartments(merged.students)
    }
    cached = merged
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
    } catch {
      // ignore
    }
    listeners.forEach((l) => l())

    // Heal the demo accounts if remote data has corrupted any of them.
    // Triggers a setData() which mirrors back to Firestore.
    if (demoAccountsNeedRepair(merged.users || [])) {
      // eslint-disable-next-line no-console
      console.info('[demo] repairing canonical demo accounts')
      repairDemoAccounts()
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[firestore] hydration failed:', err)
  }
}

// Resolves once the initial Firestore hydration has settled. Useful
// for pages that want to wait for cloud data before exporting, etc.
export function whenReady(): Promise<void> {
  return initialHydration ?? Promise.resolve()
}

// Overwrites the seven canonical demo user accounts (admin, principal,
// HOD, faculty, student, parent, storekeeper) with the curated demo
// data from `buildDemoUsers`. All other users are left untouched.
// Linked Faculty / Student records are detected from the live cache so
// role-based dashboards keep working.
export function repairDemoAccounts(): User[] {
  const data = getData()
  const fresh = buildDemoUsers(data.faculty, data.students)
  const freshById = new Map(fresh.map((u) => [u.id, u]))

  setData((d) => {
    const others = d.users.filter((u) => !freshById.has(u.id))
    d.users = [...fresh, ...others]
    return d
  })
  return fresh
}

// Returns true if any of the canonical demo accounts is missing a
// valid email/name or is absent altogether. Used to trigger a one-shot
// auto-repair on boot.
function demoAccountsNeedRepair(users: User[]): boolean {
  const byId = new Map(users.map((u) => [u.id, u]))
  for (const id of Object.values(DEMO_ACCOUNT_IDS)) {
    if (isDemoUserBroken(byId.get(id))) return true
  }
  return false
}

// Forces any pending debounced mirror to run immediately and resolves
// when the write finishes. Call this before destructive client-side
// actions (e.g. logout flows that may navigate away).
export async function flushPendingWrites(): Promise<void> {
  if (!isFirebaseConfigured) return
  if (mirrorTimer) {
    clearTimeout(mirrorTimer)
    mirrorTimer = null
    void runMirror()
  }
  if (mirrorInFlight) {
    try {
      await mirrorInFlight
    } catch {
      // ignore
    }
  }
}

function scheduleMirror() {
  if (!isFirebaseConfigured) return
  if (mirrorTimer) clearTimeout(mirrorTimer)
  mirrorTimer = setTimeout(() => {
    mirrorTimer = null
    void runMirror()
  }, MIRROR_DEBOUNCE_MS)
}

async function runMirror() {
  if (mirrorInFlight) {
    // Another mirror is already running; mark that we should re-run
    // once it finishes so the latest snapshot lands.
    mirrorAgain = true
    return
  }
  // Wait for the initial hydration to finish before pushing edits,
  // otherwise we'd race with the boot-time read and could overwrite
  // remote data we haven't seen yet.
  if (initialHydration) {
    try {
      await initialHydration
    } catch {
      // ignore — hydration handles its own errors
    }
  }
  if (!cached) return
  const snapshot = cached
  let mirrorOk = false
  mirrorInFlight = syncFirestoreCollections(snapshot)
    .then(() => {
      mirrorOk = true
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.warn(
        '[firestore] mirror failed — local changes are still safe in localStorage and will retry on next change:',
        err
      )
    })
    .then(() => {
      mirrorInFlight = null
      if (mirrorOk) clearDirty()
      if (mirrorAgain) {
        mirrorAgain = false
        void runMirror()
      }
    })
}
