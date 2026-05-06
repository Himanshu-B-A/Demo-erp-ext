import {
  collection,
  doc,
  getDocs,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from './config'
import type { SeedData } from '@/data/seed'

// Top-level keys in SeedData that are arrays of {id} entities and
// should round-trip through Firestore. `store` is intentionally
// excluded (it's a duplicate alias of `storeItems`), and
// `departments` / `years` are static constants.
export const FIRESTORE_COLLECTIONS = [
  'users',
  'students',
  'faculty',
  'batches',
  'rooms',
  'admissions',
  'fees',
  'timetable',
  'attendance',
  'results',
  'assessments',
  'certificates',
  'internships',
  'postings',
  'payroll',
  'storeDepartments',
  'storeGroups',
  'storeVendors',
  'storeItems',
  'storePurchases',
  'storeIndents',
  'storeIssues',
  'storeLedger',
  'feedback',
  'lms',
  'notifications',
] as const

export type FirestoreCollectionKey = (typeof FIRESTORE_COLLECTIONS)[number]

type Entity = { id: string } & Record<string, unknown>

// Firestore rejects `undefined`. Strip it recursively while preserving
// arrays, plain objects, and primitives.
function sanitize<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => sanitize(v)) as unknown as T
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue
      out[k] = sanitize(v)
    }
    return out as T
  }
  return value
}

function requireDb(): Firestore {
  if (!db) throw new Error('Firestore is not initialized; check VITE_FIREBASE_* env vars.')
  return db
}

// Firestore caps batched writes at 500 ops.
const BATCH_SIZE = 400

async function commitOps(
  database: Firestore,
  ops: Array<{ kind: 'set'; name: string; item: Entity } | { kind: 'delete'; name: string; id: string }>
) {
  for (let i = 0; i < ops.length; i += BATCH_SIZE) {
    const slice = ops.slice(i, i + BATCH_SIZE)
    const batch = writeBatch(database)
    for (const op of slice) {
      if (op.kind === 'set') {
        if (!op.item.id) continue
        batch.set(doc(database, op.name, op.item.id), sanitize(op.item))
      } else {
        batch.delete(doc(database, op.name, op.id))
      }
    }
    await batch.commit()
  }
}

// Tracks the last snapshot we successfully mirrored, per-collection,
// keyed by document id -> JSON string. Lets us push only diffs.
const lastMirrored: Partial<Record<FirestoreCollectionKey, Map<string, string>>> = {}

function buildIndex(items: Entity[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !item.id) continue
    map.set(item.id, JSON.stringify(sanitize(item)))
  }
  return map
}

export async function loadFromFirestore(): Promise<Partial<SeedData> | null> {
  if (!isFirebaseConfigured || !db) return null
  const database = db
  const result: Partial<Record<FirestoreCollectionKey, Entity[]>> = {}
  let totalDocs = 0

  await Promise.all(
    FIRESTORE_COLLECTIONS.map(async (name) => {
      const snap = await getDocs(collection(database, name))
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) })) as Entity[]
      result[name] = items
      // Prime the diff index so subsequent syncs are incremental.
      lastMirrored[name] = buildIndex(items)
      totalDocs += items.length
    })
  )

  if (totalDocs === 0) {
    // Reset indices so the first seed pushes everything.
    for (const name of FIRESTORE_COLLECTIONS) lastMirrored[name] = new Map()
    return null
  }

  const partial = result as Partial<SeedData>
  // Mirror `store` from `storeItems` for legacy consumers.
  if (result.storeItems) {
    ;(partial as { store?: unknown }).store = result.storeItems
  }
  return partial
}

export async function seedFirestore(seed: SeedData): Promise<void> {
  if (!isFirebaseConfigured || !db) return
  await syncFirestoreCollections(seed)
}

// Diff `seed` against the last known mirrored state and push only
// changed/added/deleted docs. Initial call writes everything.
export async function syncFirestoreCollections(seed: SeedData): Promise<void> {
  if (!isFirebaseConfigured || !db) return
  const database = db
  const ops: Array<
    { kind: 'set'; name: string; item: Entity } | { kind: 'delete'; name: string; id: string }
  > = []

  for (const name of FIRESTORE_COLLECTIONS) {
    const items = (seed as unknown as Record<string, unknown>)[name]
    if (!Array.isArray(items)) continue
    const next = buildIndex(items as Entity[])
    const prev = lastMirrored[name] ?? new Map<string, string>()

    for (const [id, json] of next) {
      if (prev.get(id) !== json) {
        ops.push({ kind: 'set', name, item: JSON.parse(json) as Entity })
      }
    }
    for (const id of prev.keys()) {
      if (!next.has(id)) ops.push({ kind: 'delete', name, id })
    }
    lastMirrored[name] = next
  }

  if (ops.length === 0) return
  await commitOps(database, ops)
}

// Hard-replace every collection. Used for `resetData()`.
export async function replaceFirestoreCollections(seed: SeedData): Promise<void> {
  if (!isFirebaseConfigured || !db) return
  const database = db

  for (const name of FIRESTORE_COLLECTIONS) {
    const snap = await getDocs(collection(database, name))
    const existingIds = snap.docs.map((d) => d.id)
    const items = ((seed as unknown as Record<string, unknown>)[name] ?? []) as Entity[]
    const ops: Array<
      { kind: 'set'; name: string; item: Entity } | { kind: 'delete'; name: string; id: string }
    > = []
    const nextIds = new Set(items.map((i) => i.id).filter(Boolean))
    for (const id of existingIds) {
      if (!nextIds.has(id)) ops.push({ kind: 'delete', name, id })
    }
    for (const item of items) {
      if (!item.id) continue
      ops.push({ kind: 'set', name, item })
    }
    await commitOps(database, ops)
    lastMirrored[name] = buildIndex(items)
  }
}
