import { useMemo, useState } from 'react'
import {
  Store,
  Plus,
  Search,
  Package,
  Users2,
  Layers,
  Boxes,
  ShoppingCart,
  ClipboardList,
  FileOutput,
  BookOpen,
  CalendarRange,
  UserPlus,
  Trash2,
  AlertTriangle,
  Download,
  Printer,
  ArrowRight,
  Hash,
  Stethoscope,
  TrendingDown,
  Shield,
} from 'lucide-react'
import * as XLSX from 'xlsx'
import PageHeader from '@/components/PageHeader'
import StatCard from '@/components/StatCard'
import Modal from '@/components/Modal'
import { useAuth } from '@/auth/AuthContext'
import { useData, setData } from '@/data/store'
import type {
  StoreDepartment,
  StoreGroup,
  StoreIndent,
  StoreIssue,
  StoreItem,
  StoreLedgerEntry,
  StoreLocation,
  StorePurchase,
  StoreVendor,
} from '@/types'

/* ========================================================================
 * Main Store Page — implements the full workflow from the spec:
 *   Main Store: Masters · Purchase & Bill · Issue (indent/direct) · Issue Notes · Stock & Ledger
 *   Sub Store:  Monthly Indent · Half-yearly/Yearly Indent · Issue to Patients · Stock & Ledger
 * ======================================================================*/

type MainTab = 'mainDashboard' | 'masters' | 'purchase' | 'indentIssue' | 'issueNotes' | 'stockLedger'
type SubTab = 'subIndent' | 'subBulkIndent' | 'patientIssue' | 'subStockLedger'

type Scope = 'main' | 'sub'

const MAIN_TABS: { id: MainTab; label: string; icon: typeof Store; desc: string }[] = [
  { id: 'mainDashboard', label: 'Overview', icon: Store, desc: 'Snapshot of main store' },
  { id: 'masters', label: 'Masters', icon: Layers, desc: 'Departments · Groups · Items · Vendors' },
  { id: 'purchase', label: 'Purchase & Bill', icon: ShoppingCart, desc: 'Inward from vendors' },
  { id: 'indentIssue', label: 'Issue / Indent', icon: ClipboardList, desc: 'Issue to department or sub-store' },
  { id: 'issueNotes', label: 'Issue Notes', icon: FileOutput, desc: 'All issue notes generated' },
  { id: 'stockLedger', label: 'Stock & Ledger', icon: BookOpen, desc: 'Main store ledger' },
]

const SUB_TABS: { id: SubTab; label: string; icon: typeof Store; desc: string }[] = [
  { id: 'subIndent', label: 'Monthly Indent', icon: ClipboardList, desc: 'Raise monthly indents to main store' },
  { id: 'subBulkIndent', label: 'Half-yearly / Yearly Indent', icon: CalendarRange, desc: 'Bulk indent generation' },
  { id: 'patientIssue', label: 'Issue to Patients', icon: Stethoscope, desc: 'Dispense from sub-store' },
  { id: 'subStockLedger', label: 'Stock & Ledger', icon: BookOpen, desc: 'Sub store ledger' },
]

const MASTER_TABS = ['Departments', 'Groups', 'Items', 'Vendors'] as const
type MasterTab = (typeof MASTER_TABS)[number]

export default function StorePage() {
  const { user } = useAuth()
  const items = useData((d) => d.storeItems || d.store || [])
  const indents = useData((d) => d.storeIndents || [])
  const purchases = useData((d) => d.storePurchases || [])
  const issues = useData((d) => d.storeIssues || [])
  const vendors = useData((d) => d.storeVendors || [])

  const isHOD = user?.role === 'hod'

  // HODs are pinned to the Sub Store scope — they don't manage the central
  // (main) store. Other roles default to the Main Store as before.
  const [scope, setScope] = useState<Scope>(isHOD ? 'sub' : 'main')
  const [mainTab, setMainTab] = useState<MainTab>('mainDashboard')
  const [subTab, setSubTab] = useState<SubTab>('subIndent')

  const isStoreKeeper = user?.role === 'storekeeper'

  // canEdit covers the central (main) store. HOD does not edit main-store data.
  const canEdit =
    user?.role === 'admin' || user?.role === 'principal' || user?.role === 'storekeeper'

  // Sub-store edit permission additionally includes HODs (raise indents,
  // dispense to patients within their department).
  const canEditSub = canEdit || isHOD

  const lowStock = items.filter((i) => i.mainStock <= i.minStock).length
  const subLowStock = items.filter((i) => i.subStock <= i.minStock / 2).length
  const mainValue = items.reduce((a, i) => a + i.mainStock * i.unitPrice, 0)
  const subValue = items.reduce((a, i) => a + i.subStock * i.unitPrice, 0)
  const pendingIndents = indents.filter((i) => i.status === 'Pending' || i.status === 'Approved').length

  return (
    <div>
      <PageHeader
        title="Store & Inventory"
        subtitle={
          isStoreKeeper
            ? `Welcome ${user?.name}. Manage purchases, indents, issues and stock across Main & Sub stores.`
            : 'Main & Sub stores with purchase, indent, issue & ledger workflows'
        }
        icon={Store}
        actions={
          <div className="flex items-center gap-2">
            {isStoreKeeper && (
              <span className="badge bg-teal-50 text-teal-700 border border-teal-200">
                <Shield className="w-3 h-3" /> Store Keeper access
              </span>
            )}
          </div>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard
          label="Main Store Value"
          value={'₹' + (mainValue / 100000).toFixed(1) + ' L'}
          icon={Store}
          tone="brand"
          sub={`${items.length} items`}
        />
        <StatCard
          label="Sub Store Value"
          value={'₹' + (subValue / 100000).toFixed(1) + ' L'}
          icon={Boxes}
          tone="indigo"
          sub={`${subLowStock} low stock`}
        />
        <StatCard
          label="Low Stock (Main)"
          value={lowStock}
          icon={TrendingDown}
          tone={lowStock > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          label="Pending Indents"
          value={pendingIndents}
          icon={ClipboardList}
          tone="amber"
        />
      </div>

      {!isHOD && (
        <div className="card p-1 mb-4 inline-flex gap-1 flex-wrap">
          <button
            onClick={() => setScope('main')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              scope === 'main' ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Store className="w-4 h-4 inline mr-1.5 -mt-0.5" />
            Main Store
          </button>
          <button
            onClick={() => setScope('sub')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              scope === 'sub' ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Boxes className="w-4 h-4 inline mr-1.5 -mt-0.5" />
            Sub Store
          </button>
        </div>
      )}

      {scope === 'main' ? (
        <>
          <TabRow
            tabs={MAIN_TABS}
            active={mainTab}
            onChange={(t) => setMainTab(t as MainTab)}
          />
          {mainTab === 'mainDashboard' && (
            <MainOverview
              items={items}
              purchases={purchases}
              indents={indents}
              issues={issues}
              vendors={vendors}
            />
          )}
          {mainTab === 'masters' && <MastersSection canEdit={canEdit} />}
          {mainTab === 'purchase' && <PurchaseSection canEdit={canEdit} />}
          {mainTab === 'indentIssue' && <IndentIssueSection canEdit={canEdit} scope="main" />}
          {mainTab === 'issueNotes' && <IssueNotesSection scope="main" />}
          {mainTab === 'stockLedger' && <StockLedgerSection location="Main Store" />}
        </>
      ) : (
        <>
          <TabRow
            tabs={SUB_TABS}
            active={subTab}
            onChange={(t) => setSubTab(t as SubTab)}
          />
          {subTab === 'subIndent' && <SubStoreIndentSection canEdit={canEditSub} period="Monthly" />}
          {subTab === 'subBulkIndent' && <SubStoreIndentSection canEdit={canEditSub} period="Bulk" />}
          {subTab === 'patientIssue' && <PatientIssueSection canEdit={canEditSub} />}
          {subTab === 'subStockLedger' && <StockLedgerSection location="Sub Store" />}
        </>
      )}
    </div>
  )
}

/* -------------------------------------------------- Shared --------------------- */

function TabRow<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string; icon: typeof Store; desc: string }[]
  active: T
  onChange: (id: T) => void
}) {
  return (
    <div className="card p-1 mb-4 flex flex-wrap gap-1 overflow-x-auto">
      {tabs.map((t) => {
        const Icon = t.icon
        const on = active === t.id
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap ${
              on ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

function Table<T>({
  columns,
  rows,
  empty = 'No data yet.',
}: {
  columns: { key: string; label: string; render: (r: T) => React.ReactNode; className?: string }[]
  rows: T[]
  empty?: string
}) {
  if (!rows.length) {
    return (
      <div className="card p-10 text-center text-sm text-slate-500">
        <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        {empty}
      </div>
    )
  }
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.className}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx}>
                {columns.map((c) => (
                  <td key={c.key} className={c.className}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function exportSheet(name: string, rows: Record<string, unknown>[]) {
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, name.substring(0, 30))
  XLSX.writeFile(wb, `${name}.xlsx`)
}

/* -------------------------------------------------- Main Overview ----------------- */

function MainOverview({
  items,
  purchases,
  indents,
  issues,
  vendors,
}: {
  items: StoreItem[]
  purchases: StorePurchase[]
  indents: StoreIndent[]
  issues: StoreIssue[]
  vendors: StoreVendor[]
}) {
  const lowStockItems = [...items].filter((i) => i.mainStock <= i.minStock).slice(0, 8)
  const latestPurchases = [...purchases]
    .sort((a, b) => (a.purchaseDate < b.purchaseDate ? 1 : -1))
    .slice(0, 5)
  const latestIssues = [...issues]
    .sort((a, b) => (a.issuedOn < b.issuedOn ? 1 : -1))
    .slice(0, 5)

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="card p-5 lg:col-span-2">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800">Low stock — Main Store</h3>
          <span className="badge-amber text-xs">
            <AlertTriangle className="w-3 h-3" /> Re-order soon
          </span>
        </div>
        {lowStockItems.length === 0 ? (
          <p className="text-sm text-slate-500">Everything looks healthy.</p>
        ) : (
          <ul className="space-y-2">
            {lowStockItems.map((it) => (
              <li
                key={it.id}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-50"
              >
                <div>
                  <div className="font-medium text-sm">{it.name}</div>
                  <div className="text-xs text-slate-500">
                    {it.group} · Min {it.minStock} {it.unit}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-rose-600">
                    {it.mainStock} {it.unit}
                  </div>
                  <div className="text-xs text-slate-500">on hand</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-3">Snapshot</h3>
        <div className="space-y-3">
          <SnapshotRow icon={Users2} label="Vendors" value={vendors.length} />
          <SnapshotRow icon={ShoppingCart} label="Purchases (YTD)" value={purchases.length} />
          <SnapshotRow icon={ClipboardList} label="Indents" value={indents.length} />
          <SnapshotRow icon={FileOutput} label="Issue Notes" value={issues.length} />
        </div>
      </div>

      <div className="card p-5 lg:col-span-2">
        <h3 className="font-semibold text-slate-800 mb-3">Recent Purchases</h3>
        <Table
          columns={[
            { key: 'bill', label: 'Bill', render: (r: StorePurchase) => r.billNo },
            { key: 'vendor', label: 'Vendor', render: (r: StorePurchase) => r.vendorName },
            { key: 'date', label: 'Date', render: (r: StorePurchase) => r.purchaseDate },
            {
              key: 'amount',
              label: 'Amount',
              render: (r: StorePurchase) => '₹' + r.total.toLocaleString('en-IN'),
            },
            {
              key: 'status',
              label: 'Status',
              render: (r: StorePurchase) => <StatusPill status={r.status} />,
            },
          ]}
          rows={latestPurchases}
          empty="No purchases yet."
        />
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-3">Recent Issues</h3>
        <ul className="space-y-2 text-sm">
          {latestIssues.map((is) => (
            <li key={is.id} className="p-2 rounded-lg bg-slate-50">
              <div className="font-medium">{is.issueNo}</div>
              <div className="text-xs text-slate-500">
                {is.from} → {is.toName} · {is.issuedOn}
              </div>
            </li>
          ))}
          {!latestIssues.length && <li className="text-sm text-slate-500">No issues yet.</li>}
        </ul>
      </div>
    </div>
  )
}

function SnapshotRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Store
  label: string
  value: number
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
      <span className="flex items-center gap-2 text-sm text-slate-700">
        <Icon className="w-4 h-4 text-brand-600" /> {label}
      </span>
      <span className="font-semibold">{value}</span>
    </div>
  )
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    Paid: 'badge-green',
    Received: 'badge-blue',
    Draft: 'badge-slate',
    Cancelled: 'badge-red',
    Pending: 'badge-amber',
    Approved: 'badge-blue',
    'Partially Issued': 'badge-amber',
    Issued: 'badge-green',
    Rejected: 'badge-red',
  }
  return <span className={`${map[status] || 'badge-slate'} text-xs`}>{status}</span>
}

/* -------------------------------------------------- Masters --------------------- */

function MastersSection({ canEdit }: { canEdit: boolean }) {
  const [tab, setTab] = useState<MasterTab>('Departments')
  return (
    <div>
      <div className="card p-1 mb-4 inline-flex gap-1 flex-wrap">
        {MASTER_TABS.map((t) => {
          const on = tab === t
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                on ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t}
            </button>
          )
        })}
      </div>
      {tab === 'Departments' && <DepartmentsMaster canEdit={canEdit} />}
      {tab === 'Groups' && <GroupsMaster canEdit={canEdit} />}
      {tab === 'Items' && <ItemsMaster canEdit={canEdit} />}
      {tab === 'Vendors' && <VendorsMaster canEdit={canEdit} />}
    </div>
  )
}

function nextId(prefix: string, existing: { id: string }[]) {
  let max = 0
  for (const r of existing) {
    const m = r.id.match(/(\d+)$/)
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`
}

function DepartmentsMaster({ canEdit }: { canEdit: boolean }) {
  const rows = useData((d) => d.storeDepartments || [])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Partial<StoreDepartment>>({ location: 'Main Store' })

  function save() {
    if (!form.name) return
    const d: StoreDepartment = {
      id: nextId('SDEP', rows),
      name: form.name,
      head: form.head,
      contact: form.contact,
      location: (form.location as StoreLocation) || 'Main Store',
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setData((s) => {
      s.storeDepartments = [...(s.storeDepartments || []), d]
    })
    setForm({ location: 'Main Store' })
    setOpen(false)
  }

  function remove(id: string) {
    if (!confirm('Remove this department?')) return
    setData((s) => {
      s.storeDepartments = (s.storeDepartments || []).filter((x) => x.id !== id)
    })
  }

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-700">Departments</h3>
        {canEdit && (
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> Add Department
          </button>
        )}
      </div>
      <Table
        columns={[
          { key: 'id', label: 'ID', render: (r: StoreDepartment) => <span className="font-mono text-xs">{r.id}</span> },
          { key: 'name', label: 'Name', render: (r: StoreDepartment) => <span className="font-medium">{r.name}</span> },
          { key: 'head', label: 'Head', render: (r: StoreDepartment) => r.head || '—' },
          { key: 'contact', label: 'Contact', render: (r: StoreDepartment) => r.contact || '—' },
          { key: 'location', label: 'Linked Store', render: (r: StoreDepartment) => <StatusPill status={r.location} /> },
          {
            key: 'act',
            label: '',
            render: (r: StoreDepartment) =>
              canEdit ? (
                <button onClick={() => remove(r.id)} className="text-red-500 hover:bg-red-50 p-1 rounded">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ) : null,
          },
        ]}
        rows={rows}
      />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Department"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={save}>
              Save
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <LabelInput label="Department name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <LabelInput label="Head" value={form.head} onChange={(v) => setForm({ ...form, head: v })} />
          <LabelInput label="Contact" value={form.contact} onChange={(v) => setForm({ ...form, contact: v })} />
          <div>
            <label className="label">Linked store</label>
            <select
              className="input"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value as StoreLocation })}
            >
              <option>Main Store</option>
              <option>Sub Store</option>
            </select>
          </div>
        </div>
      </Modal>
    </>
  )
}

function GroupsMaster({ canEdit }: { canEdit: boolean }) {
  const rows = useData((d) => d.storeGroups || [])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Partial<StoreGroup>>({})

  function save() {
    if (!form.name) return
    const g: StoreGroup = {
      id: nextId('SGRP', rows),
      name: form.name,
      description: form.description,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setData((s) => {
      s.storeGroups = [...(s.storeGroups || []), g]
    })
    setForm({})
    setOpen(false)
  }

  function remove(id: string) {
    if (!confirm('Remove this group?')) return
    setData((s) => {
      s.storeGroups = (s.storeGroups || []).filter((x) => x.id !== id)
    })
  }

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-700">Item Groups</h3>
        {canEdit && (
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> Add Group
          </button>
        )}
      </div>
      <Table
        columns={[
          { key: 'id', label: 'ID', render: (r: StoreGroup) => <span className="font-mono text-xs">{r.id}</span> },
          { key: 'name', label: 'Name', render: (r: StoreGroup) => <span className="font-medium">{r.name}</span> },
          { key: 'desc', label: 'Description', render: (r: StoreGroup) => r.description || '—' },
          { key: 'created', label: 'Created', render: (r: StoreGroup) => r.createdAt },
          {
            key: 'act',
            label: '',
            render: (r: StoreGroup) =>
              canEdit ? (
                <button onClick={() => remove(r.id)} className="text-red-500 hover:bg-red-50 p-1 rounded">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ) : null,
          },
        ]}
        rows={rows}
      />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Group"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={save}>
              Save
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <LabelInput label="Group name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <LabelInput
            label="Description"
            value={form.description}
            onChange={(v) => setForm({ ...form, description: v })}
          />
        </div>
      </Modal>
    </>
  )
}

function ItemsMaster({ canEdit }: { canEdit: boolean }) {
  const rows = useData((d) => d.storeItems || [])
  const groups = useData((d) => d.storeGroups || [])
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('All')
  const [form, setForm] = useState<Partial<StoreItem>>({ unit: 'Pcs', minStock: 50, unitPrice: 0, mainStock: 0, subStock: 0 })

  const filtered = rows.filter(
    (r) =>
      (group === 'All' || r.group === group) &&
      (q === '' ||
        r.name.toLowerCase().includes(q.toLowerCase()) ||
        r.code?.toLowerCase().includes(q.toLowerCase()))
  )

  function save() {
    if (!form.name || !form.group) return
    const it: StoreItem = {
      id: nextId('ITM', rows),
      name: form.name!,
      code: form.code,
      group: form.group!,
      unit: form.unit || 'Pcs',
      minStock: Number(form.minStock) || 0,
      reorderLevel: Number(form.reorderLevel) || undefined,
      unitPrice: Number(form.unitPrice) || 0,
      hsnCode: form.hsnCode,
      mainStock: Number(form.mainStock) || 0,
      subStock: Number(form.subStock) || 0,
      lastPurchase: new Date().toISOString().slice(0, 10),
    }
    setData((s) => {
      s.storeItems = [...(s.storeItems || []), it]
      s.store = s.storeItems
    })
    setForm({ unit: 'Pcs', minStock: 50, unitPrice: 0, mainStock: 0, subStock: 0 })
    setOpen(false)
  }

  return (
    <>
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <h3 className="font-semibold text-slate-700">Items Master</h3>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9 !w-56"
              placeholder="Search item / code"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select className="input !w-auto" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option>All</option>
            {groups.map((g) => (
              <option key={g.id}>{g.name}</option>
            ))}
          </select>
          <button
            className="btn-secondary"
            onClick={() =>
              exportSheet(
                'items_master',
                rows.map((r) => ({
                  'Item ID': r.id,
                  Code: r.code || '',
                  Name: r.name,
                  Group: r.group,
                  Unit: r.unit,
                  'Unit Price': r.unitPrice,
                  'Main Stock': r.mainStock,
                  'Sub Stock': r.subStock,
                  'Min Stock': r.minStock,
                  HSN: r.hsnCode || '',
                }))
              )
            }
          >
            <Download className="w-4 h-4" /> Export
          </button>
          {canEdit && (
            <button className="btn-primary" onClick={() => setOpen(true)}>
              <Plus className="w-4 h-4" /> Add Item
            </button>
          )}
        </div>
      </div>
      <Table
        columns={[
          { key: 'code', label: 'Code', render: (r: StoreItem) => <span className="font-mono text-xs">{r.code || r.id}</span> },
          { key: 'name', label: 'Name', render: (r: StoreItem) => <span className="font-medium">{r.name}</span> },
          { key: 'grp', label: 'Group', render: (r: StoreItem) => r.group },
          { key: 'unit', label: 'Unit', render: (r: StoreItem) => r.unit },
          {
            key: 'main',
            label: 'Main',
            render: (r: StoreItem) => (
              <span className={r.mainStock <= r.minStock ? 'text-rose-600 font-semibold' : 'font-medium'}>
                {r.mainStock}
              </span>
            ),
          },
          { key: 'sub', label: 'Sub', render: (r: StoreItem) => <span className="font-medium">{r.subStock}</span> },
          { key: 'min', label: 'Min', render: (r: StoreItem) => r.minStock },
          { key: 'price', label: 'Rate', render: (r: StoreItem) => '₹' + r.unitPrice.toFixed(2) },
          {
            key: 'val',
            label: 'Value',
            render: (r: StoreItem) => '₹' + ((r.mainStock + r.subStock) * r.unitPrice).toLocaleString('en-IN'),
          },
        ]}
        rows={filtered}
      />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Item"
        size="lg"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={save}>
              Save
            </button>
          </>
        }
      >
        <div className="grid md:grid-cols-2 gap-3">
          <LabelInput label="Item name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <LabelInput label="Code" value={form.code} onChange={(v) => setForm({ ...form, code: v })} />
          <div>
            <label className="label">Group *</label>
            <select
              className="input"
              value={form.group || ''}
              onChange={(e) => setForm({ ...form, group: e.target.value })}
            >
              <option value="">Select a group</option>
              {groups.map((g) => (
                <option key={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
          <LabelInput label="Unit" value={form.unit} onChange={(v) => setForm({ ...form, unit: v })} />
          <LabelInput label="HSN Code" value={form.hsnCode} onChange={(v) => setForm({ ...form, hsnCode: v })} />
          <LabelInput
            label="Unit Price (₹)"
            type="number"
            value={String(form.unitPrice ?? '')}
            onChange={(v) => setForm({ ...form, unitPrice: Number(v) })}
          />
          <LabelInput
            label="Min Stock"
            type="number"
            value={String(form.minStock ?? '')}
            onChange={(v) => setForm({ ...form, minStock: Number(v) })}
          />
          <LabelInput
            label="Re-order Level"
            type="number"
            value={String(form.reorderLevel ?? '')}
            onChange={(v) => setForm({ ...form, reorderLevel: Number(v) })}
          />
          <LabelInput
            label="Main Store opening"
            type="number"
            value={String(form.mainStock ?? '')}
            onChange={(v) => setForm({ ...form, mainStock: Number(v) })}
          />
          <LabelInput
            label="Sub Store opening"
            type="number"
            value={String(form.subStock ?? '')}
            onChange={(v) => setForm({ ...form, subStock: Number(v) })}
          />
        </div>
      </Modal>
    </>
  )
}

function VendorsMaster({ canEdit }: { canEdit: boolean }) {
  const rows = useData((d) => d.storeVendors || [])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Partial<StoreVendor>>({})

  function save() {
    if (!form.name) return
    const v: StoreVendor = {
      id: nextId('VEN', rows),
      name: form.name,
      contactPerson: form.contactPerson,
      phone: form.phone,
      email: form.email,
      address: form.address,
      gstin: form.gstin,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setData((s) => {
      s.storeVendors = [...(s.storeVendors || []), v]
    })
    setForm({})
    setOpen(false)
  }

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-700">Vendors</h3>
        {canEdit && (
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <UserPlus className="w-4 h-4" /> Add Vendor
          </button>
        )}
      </div>
      <Table
        columns={[
          { key: 'id', label: 'ID', render: (r: StoreVendor) => <span className="font-mono text-xs">{r.id}</span> },
          { key: 'name', label: 'Vendor', render: (r: StoreVendor) => <span className="font-medium">{r.name}</span> },
          { key: 'cp', label: 'Contact Person', render: (r: StoreVendor) => r.contactPerson || '—' },
          { key: 'phone', label: 'Phone', render: (r: StoreVendor) => r.phone || '—' },
          { key: 'email', label: 'Email', render: (r: StoreVendor) => r.email || '—' },
          { key: 'gstin', label: 'GSTIN', render: (r: StoreVendor) => <span className="font-mono text-xs">{r.gstin || '—'}</span> },
        ]}
        rows={rows}
      />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Vendor"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={save}>
              Save
            </button>
          </>
        }
      >
        <div className="grid md:grid-cols-2 gap-3">
          <LabelInput label="Vendor name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <LabelInput label="Contact person" value={form.contactPerson} onChange={(v) => setForm({ ...form, contactPerson: v })} />
          <LabelInput label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <LabelInput label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <LabelInput label="GSTIN" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v })} />
          <LabelInput label="Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
        </div>
      </Modal>
    </>
  )
}

/* -------------------------------------------------- Purchase ------------------- */

function PurchaseSection({ canEdit }: { canEdit: boolean }) {
  const rows = useData((d) => d.storePurchases || [])
  const vendors = useData((d) => d.storeVendors || [])
  const items = useData((d) => d.storeItems || [])
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<StorePurchase | null>(null)

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-700">Main Store Purchase &amp; Bill</h3>
        <div className="flex items-center gap-2">
          <button
            className="btn-secondary"
            onClick={() =>
              exportSheet(
                'purchases',
                rows.map((r) => ({
                  ID: r.id,
                  'Bill No': r.billNo,
                  Vendor: r.vendorName,
                  Date: r.purchaseDate,
                  Subtotal: r.subtotal,
                  GST: r.gst,
                  Total: r.total,
                  Status: r.status,
                }))
              )
            }
          >
            <Download className="w-4 h-4" /> Export
          </button>
          {canEdit && (
            <button className="btn-primary" onClick={() => setOpen(true)}>
              <Plus className="w-4 h-4" /> New Purchase
            </button>
          )}
        </div>
      </div>
      <Table
        columns={[
          { key: 'bill', label: 'Bill No', render: (r: StorePurchase) => <span className="font-mono text-xs">{r.billNo}</span> },
          { key: 'vendor', label: 'Vendor', render: (r: StorePurchase) => <span className="font-medium">{r.vendorName}</span> },
          { key: 'date', label: 'Date', render: (r: StorePurchase) => r.purchaseDate },
          { key: 'items', label: 'Items', render: (r: StorePurchase) => r.items.length },
          { key: 'total', label: 'Total', render: (r: StorePurchase) => '₹' + r.total.toLocaleString('en-IN') },
          { key: 'status', label: 'Status', render: (r: StorePurchase) => <StatusPill status={r.status} /> },
          {
            key: 'act',
            label: '',
            render: (r: StorePurchase) => (
              <button className="btn-ghost !p-1 text-xs" onClick={() => setView(r)}>
                View
              </button>
            ),
          },
        ]}
        rows={rows}
      />
      {open && (
        <NewPurchaseModal
          open={open}
          onClose={() => setOpen(false)}
          vendors={vendors}
          items={items}
          existing={rows}
        />
      )}
      {view && <PurchaseViewModal purchase={view} onClose={() => setView(null)} />}
    </>
  )
}

function NewPurchaseModal({
  open,
  onClose,
  vendors,
  items,
  existing,
}: {
  open: boolean
  onClose: () => void
  vendors: StoreVendor[]
  items: StoreItem[]
  existing: StorePurchase[]
}) {
  const [vendorId, setVendorId] = useState('')
  const [billNo, setBillNo] = useState(`BILL/${new Date().getFullYear()}/${1000 + existing.length}`)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [rows, setRows] = useState<{ itemId: string; qty: number; price: number }[]>([
    { itemId: '', qty: 1, price: 0 },
  ])
  const [err, setErr] = useState('')
  const vendor = vendors.find((v) => v.id === vendorId)

  const subtotal = rows.reduce((a, r) => a + r.qty * r.price, 0)
  const gst = Number((subtotal * 0.12).toFixed(2))
  const total = Number((subtotal + gst).toFixed(2))

  function save() {
    if (!vendorId) return setErr('Select a vendor')
    const validRows = rows.filter((r) => r.itemId && r.qty > 0)
    if (validRows.length === 0) return setErr('Add at least one item')
    const purchaseItems = validRows.map((r) => {
      const it = items.find((x) => x.id === r.itemId)!
      return {
        itemId: it.id,
        itemName: it.name,
        quantity: r.qty,
        unitPrice: r.price || it.unitPrice,
        amount: Number((r.qty * (r.price || it.unitPrice)).toFixed(2)),
      }
    })
    const po: StorePurchase = {
      id: nextId('PO', existing),
      billNo,
      vendorId: vendor!.id,
      vendorName: vendor!.name,
      purchaseDate: date,
      items: purchaseItems,
      subtotal: Number(purchaseItems.reduce((a, r) => a + r.amount, 0).toFixed(2)),
      gst,
      total,
      status: 'Received',
      createdBy: 'Store',
    }
    setData((s) => {
      s.storePurchases = [po, ...(s.storePurchases || [])]
      // Increment main stock + ledger
      for (const r of purchaseItems) {
        const it = (s.storeItems || []).find((x) => x.id === r.itemId)
        if (it) {
          it.mainStock += r.quantity
          it.lastPurchase = date
          it.unitPrice = r.unitPrice
        }
        ;(s.storeLedger = s.storeLedger || []).unshift({
          id: `LG${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          date,
          itemId: r.itemId,
          itemName: r.itemName,
          location: 'Main Store',
          type: 'Purchase',
          reference: billNo,
          inQty: r.quantity,
          outQty: 0,
          balance: it ? it.mainStock : 0,
          note: `Purchase from ${vendor!.name}`,
        })
      }
      s.store = s.storeItems
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Purchase / Bill Entry"
      size="xl"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={save}>
            Save Purchase
          </button>
        </>
      }
    >
      <div className="grid md:grid-cols-3 gap-3">
        <div>
          <label className="label">Vendor *</label>
          <select className="input" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
            <option value="">Select vendor</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
        <LabelInput label="Bill No *" value={billNo} onChange={setBillNo} />
        <LabelInput label="Purchase Date" type="date" value={date} onChange={setDate} />
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-sm">Items</h4>
          <button
            className="btn-secondary text-xs"
            onClick={() => setRows([...rows, { itemId: '', qty: 1, price: 0 }])}
          >
            <Plus className="w-3.5 h-3.5" /> Add row
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit Rate (₹)</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => {
                const it = items.find((x) => x.id === r.itemId)
                return (
                  <tr key={idx}>
                    <td>
                      <select
                        className="input !py-1 !text-xs"
                        value={r.itemId}
                        onChange={(e) => {
                          const id = e.target.value
                          const chosen = items.find((x) => x.id === id)
                          const next = [...rows]
                          next[idx] = { ...r, itemId: id, price: chosen?.unitPrice || 0 }
                          setRows(next)
                        }}
                      >
                        <option value="">Select item</option>
                        {items.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name} ({i.unit})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        className="input !py-1 !text-xs !w-24"
                        value={r.qty}
                        onChange={(e) => {
                          const next = [...rows]
                          next[idx] = { ...r, qty: Number(e.target.value) }
                          setRows(next)
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="input !py-1 !text-xs !w-28"
                        value={r.price}
                        onChange={(e) => {
                          const next = [...rows]
                          next[idx] = { ...r, price: Number(e.target.value) }
                          setRows(next)
                        }}
                      />
                    </td>
                    <td className="font-semibold">
                      ₹{(r.qty * r.price).toLocaleString('en-IN')}
                      {it && <div className="text-[10px] text-slate-400">{it.name}</div>}
                    </td>
                    <td>
                      <button
                        className="text-red-500 p-1 rounded hover:bg-red-50"
                        onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <div className="w-full max-w-xs space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Subtotal</span>
            <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">GST (12%)</span>
            <span className="font-semibold">₹{gst.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t">
            <span className="font-semibold">Total</span>
            <span className="font-bold text-brand-700">₹{total.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
      {err && <div className="mt-3 text-sm text-red-700 bg-red-50 p-2 rounded">{err}</div>}
    </Modal>
  )
}

function PurchaseViewModal({ purchase, onClose }: { purchase: StorePurchase; onClose: () => void }) {
  return (
    <Modal open={true} onClose={onClose} title={`Purchase — ${purchase.billNo}`} size="lg">
      <div className="grid md:grid-cols-3 gap-3 text-sm mb-4">
        <InfoPair label="Vendor" value={purchase.vendorName} />
        <InfoPair label="Date" value={purchase.purchaseDate} />
        <InfoPair label="Status" value={<StatusPill status={purchase.status} />} />
      </div>
      <table className="table-base">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {purchase.items.map((r, i) => (
            <tr key={i}>
              <td>{r.itemName}</td>
              <td>{r.quantity}</td>
              <td>₹{r.unitPrice.toFixed(2)}</td>
              <td className="font-semibold">₹{r.amount.toLocaleString('en-IN')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex justify-end text-sm">
        <div className="w-64 space-y-1">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{purchase.subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span>GST</span>
            <span>₹{purchase.gst.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between font-bold border-t pt-1">
            <span>Total</span>
            <span className="text-brand-700">₹{purchase.total.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    </Modal>
  )
}

/* -------------------------------------------------- Indent / Issue --------------- */

function IndentIssueSection({ canEdit, scope }: { canEdit: boolean; scope: Scope }) {
  const indents = useData((d) => d.storeIndents || [])
  const items = useData((d) => d.storeItems || [])
  const [openNew, setOpenNew] = useState(false)
  const [issueAgainst, setIssueAgainst] = useState<StoreIndent | null>(null)
  const filtered =
    scope === 'main'
      ? indents
      : indents.filter((i) => i.source === 'Sub Store')

  return (
    <>
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div>
          <h3 className="font-semibold text-slate-700">Indents &amp; Issues</h3>
          <p className="text-xs text-slate-500">
            Issue against an indent, or raise a direct issue to a department / sub-store.
          </p>
        </div>
        {canEdit && (
          <div className="flex items-center gap-2">
            <button className="btn-secondary" onClick={() => setOpenNew(true)}>
              <Plus className="w-4 h-4" /> New Indent
            </button>
            <button className="btn-primary" onClick={() => setIssueAgainst({} as StoreIndent)}>
              <FileOutput className="w-4 h-4" /> Direct Issue
            </button>
          </div>
        )}
      </div>
      <Table
        columns={[
          {
            key: 'no',
            label: 'Indent No',
            render: (r: StoreIndent) => <span className="font-mono text-xs">{r.indentNo}</span>,
          },
          { key: 'src', label: 'Source', render: (r: StoreIndent) => r.source },
          { key: 'dept', label: 'Department', render: (r: StoreIndent) => r.department },
          { key: 'period', label: 'Period', render: (r: StoreIndent) => r.period || '—' },
          { key: 'raised', label: 'Raised On', render: (r: StoreIndent) => r.raisedOn },
          { key: 'req', label: 'Required By', render: (r: StoreIndent) => r.requiredBy || '—' },
          { key: 'items', label: 'Items', render: (r: StoreIndent) => r.items.length },
          { key: 'st', label: 'Status', render: (r: StoreIndent) => <StatusPill status={r.status} /> },
          {
            key: 'act',
            label: '',
            render: (r: StoreIndent) =>
              canEdit && r.status !== 'Issued' ? (
                <button className="btn-primary !py-1 !px-2 text-xs" onClick={() => setIssueAgainst(r)}>
                  Issue <ArrowRight className="w-3 h-3" />
                </button>
              ) : null,
          },
        ]}
        rows={filtered}
        empty="No indents yet."
      />
      {openNew && (
        <NewIndentModal
          open={openNew}
          onClose={() => setOpenNew(false)}
          items={items}
          existing={indents}
        />
      )}
      {issueAgainst && (
        <IssueModal
          indent={issueAgainst.id ? issueAgainst : null}
          items={items}
          onClose={() => setIssueAgainst(null)}
        />
      )}
    </>
  )
}

function NewIndentModal({
  open,
  onClose,
  items,
  existing,
}: {
  open: boolean
  onClose: () => void
  items: StoreItem[]
  existing: StoreIndent[]
}) {
  const [source, setSource] = useState<StoreIndent['source']>('Department')
  const [period, setPeriod] = useState<StoreIndent['period']>('Monthly')
  const [department, setDepartment] = useState('')
  const [requiredBy, setRequiredBy] = useState('')
  const [rows, setRows] = useState<{ itemId: string; qty: number }[]>([{ itemId: '', qty: 1 }])
  const [err, setErr] = useState('')

  function save() {
    if (!department.trim()) return setErr('Department is required')
    const valid = rows
      .filter((r) => r.itemId && r.qty > 0)
      .map((r) => {
        const it = items.find((x) => x.id === r.itemId)!
        return {
          itemId: it.id,
          itemName: it.name,
          requestedQty: r.qty,
          unit: it.unit,
        }
      })
    if (valid.length === 0) return setErr('Add at least one item')
    const indent: StoreIndent = {
      id: nextId('IND', existing),
      indentNo: `IND/${new Date().getFullYear()}/${500 + existing.length}`,
      raisedBy: 'Store',
      department,
      source,
      period: source === 'Sub Store' ? period : 'Adhoc',
      raisedOn: new Date().toISOString().slice(0, 10),
      requiredBy: requiredBy || undefined,
      items: valid,
      status: 'Pending',
    }
    setData((s) => {
      s.storeIndents = [indent, ...(s.storeIndents || [])]
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Raise New Indent"
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={save}>
            Save Indent
          </button>
        </>
      }
    >
      <div className="grid md:grid-cols-3 gap-3">
        <div>
          <label className="label">Source *</label>
          <select
            className="input"
            value={source}
            onChange={(e) => setSource(e.target.value as StoreIndent['source'])}
          >
            <option>Department</option>
            <option>Sub Store</option>
          </select>
        </div>
        {source === 'Sub Store' && (
          <div>
            <label className="label">Period</label>
            <select
              className="input"
              value={period}
              onChange={(e) => setPeriod(e.target.value as StoreIndent['period'])}
            >
              <option>Monthly</option>
              <option>Half-Yearly</option>
              <option>Yearly</option>
            </select>
          </div>
        )}
        <LabelInput label="Department / From *" value={department} onChange={setDepartment} />
        <LabelInput label="Required By" type="date" value={requiredBy} onChange={setRequiredBy} />
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-sm">Requested items</h4>
          <button
            className="btn-secondary text-xs"
            onClick={() => setRows([...rows, { itemId: '', qty: 1 }])}
          >
            <Plus className="w-3.5 h-3.5" /> Add row
          </button>
        </div>
        <table className="table-base">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Unit</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => {
              const it = items.find((x) => x.id === r.itemId)
              return (
                <tr key={idx}>
                  <td>
                    <select
                      className="input !py-1 !text-xs"
                      value={r.itemId}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, itemId: e.target.value }
                        setRows(next)
                      }}
                    >
                      <option value="">Select item</option>
                      {items.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input !py-1 !text-xs !w-28"
                      value={r.qty}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, qty: Number(e.target.value) }
                        setRows(next)
                      }}
                    />
                  </td>
                  <td className="text-xs text-slate-500">{it?.unit || '—'}</td>
                  <td>
                    <button
                      className="text-red-500 p-1 rounded hover:bg-red-50"
                      onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {err && <div className="mt-3 text-sm text-red-700 bg-red-50 p-2 rounded">{err}</div>}
    </Modal>
  )
}

function IssueModal({
  indent,
  items,
  onClose,
}: {
  indent: StoreIndent | null
  items: StoreItem[]
  onClose: () => void
}) {
  const issues = useData((d) => d.storeIssues || [])
  const [toType, setToType] = useState<StoreIssue['toType']>(
    indent?.source === 'Sub Store' ? 'Sub Store' : indent ? 'Department' : 'Department'
  )
  const [toName, setToName] = useState(indent?.department || '')
  const [rows, setRows] = useState<{ itemId: string; qty: number }[]>(
    indent
      ? indent.items.map((r) => ({ itemId: r.itemId, qty: r.requestedQty }))
      : [{ itemId: '', qty: 1 }]
  )

  const from: StoreLocation = 'Main Store'

  function save() {
    const valid = rows
      .filter((r) => r.itemId && r.qty > 0)
      .map((r) => {
        const it = items.find((x) => x.id === r.itemId)!
        return {
          itemId: it.id,
          itemName: it.name,
          quantity: r.qty,
          unit: it.unit,
          unitPrice: it.unitPrice,
          amount: Number((r.qty * it.unitPrice).toFixed(2)),
        }
      })
    if (!valid.length || !toName.trim()) return

    const issue: StoreIssue = {
      id: nextId('ISU', issues),
      issueNo: `IS/${new Date().getFullYear()}/${700 + issues.length}`,
      from,
      toType,
      toName,
      indentId: indent?.id,
      issuedOn: new Date().toISOString().slice(0, 10),
      issuedBy: 'Store',
      items: valid,
      total: Number(valid.reduce((a, r) => a + r.amount, 0).toFixed(2)),
    }
    setData((s) => {
      s.storeIssues = [issue, ...(s.storeIssues || [])]
      // Update stocks
      for (const r of valid) {
        const it = (s.storeItems || []).find((x) => x.id === r.itemId)
        if (!it) continue
        it.mainStock = Math.max(0, it.mainStock - r.quantity)
        if (toType === 'Sub Store') it.subStock += r.quantity
        ;(s.storeLedger = s.storeLedger || []).unshift({
          id: `LG${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          date: issue.issuedOn,
          itemId: r.itemId,
          itemName: r.itemName,
          location: 'Main Store',
          type:
            toType === 'Sub Store'
              ? 'Issue-SubStore'
              : toType === 'Patient'
              ? 'Issue-Patient'
              : 'Issue-Dept',
          reference: issue.issueNo,
          inQty: 0,
          outQty: r.quantity,
          balance: it.mainStock,
        })
        if (toType === 'Sub Store') {
          s.storeLedger.unshift({
            id: `LG${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
            date: issue.issuedOn,
            itemId: r.itemId,
            itemName: r.itemName,
            location: 'Sub Store',
            type: 'Purchase',
            reference: issue.issueNo,
            inQty: r.quantity,
            outQty: 0,
            balance: it.subStock,
          })
        }
      }
      if (indent) {
        const idx = (s.storeIndents || []).findIndex((x) => x.id === indent.id)
        if (idx >= 0) {
          const cur = s.storeIndents![idx]
          cur.items = cur.items.map((i) => ({
            ...i,
            issuedQty: valid.find((v) => v.itemId === i.itemId)?.quantity || i.issuedQty,
          }))
          cur.status = cur.items.every((i) => (i.issuedQty || 0) >= i.requestedQty)
            ? 'Issued'
            : 'Partially Issued'
        }
      }
      s.store = s.storeItems
    })
    onClose()
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={indent ? `Issue against ${indent.indentNo}` : 'Direct Issue'}
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={save}>
            Generate Issue Note
          </button>
        </>
      }
    >
      <div className="grid md:grid-cols-3 gap-3">
        <div>
          <label className="label">Issue To *</label>
          <select
            className="input"
            value={toType}
            onChange={(e) => setToType(e.target.value as StoreIssue['toType'])}
          >
            <option>Department</option>
            <option>Sub Store</option>
            <option>Patient</option>
          </select>
        </div>
        <LabelInput
          label={toType === 'Patient' ? 'Patient / OPD No *' : 'Name / Department *'}
          value={toName}
          onChange={setToName}
        />
        <InfoPair label="From" value={from} />
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-sm">Items to issue</h4>
          {!indent && (
            <button
              className="btn-secondary text-xs"
              onClick={() => setRows([...rows, { itemId: '', qty: 1 }])}
            >
              <Plus className="w-3.5 h-3.5" /> Add row
            </button>
          )}
        </div>
        <table className="table-base">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>On hand (Main)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => {
              const it = items.find((x) => x.id === r.itemId)
              return (
                <tr key={idx}>
                  <td>
                    <select
                      className="input !py-1 !text-xs"
                      value={r.itemId}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, itemId: e.target.value }
                        setRows(next)
                      }}
                    >
                      <option value="">Select item</option>
                      {items.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name} ({i.unit})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input !py-1 !text-xs !w-24"
                      value={r.qty}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, qty: Number(e.target.value) }
                        setRows(next)
                      }}
                    />
                  </td>
                  <td className="text-xs">
                    <span className={it && it.mainStock < r.qty ? 'text-rose-600 font-semibold' : ''}>
                      {it?.mainStock ?? '—'}
                    </span>
                  </td>
                  <td>
                    {!indent && (
                      <button
                        className="text-red-500 p-1 rounded hover:bg-red-50"
                        onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

/* -------------------------------------------------- Issue Notes ----------------- */

function IssueNotesSection({ scope }: { scope: Scope }) {
  const rows = useData((d) => d.storeIssues || [])
  const data =
    scope === 'main'
      ? rows.filter((r) => r.from === 'Main Store')
      : rows.filter((r) => r.from === 'Sub Store')
  const [view, setView] = useState<StoreIssue | null>(null)

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-700">Issue Notes</h3>
        <button
          className="btn-secondary"
          onClick={() =>
            exportSheet(
              'issue_notes',
              data.map((r) => ({
                'Issue No': r.issueNo,
                From: r.from,
                To: r.toName,
                Type: r.toType,
                Date: r.issuedOn,
                Items: r.items.length,
                Total: r.total,
              }))
            )
          }
        >
          <Download className="w-4 h-4" /> Export
        </button>
      </div>
      <Table
        columns={[
          { key: 'no', label: 'Issue No', render: (r: StoreIssue) => <span className="font-mono text-xs">{r.issueNo}</span> },
          { key: 'from', label: 'From', render: (r: StoreIssue) => r.from },
          { key: 'to', label: 'To', render: (r: StoreIssue) => `${r.toName} (${r.toType})` },
          { key: 'date', label: 'Date', render: (r: StoreIssue) => r.issuedOn },
          { key: 'items', label: 'Items', render: (r: StoreIssue) => r.items.length },
          {
            key: 'total',
            label: 'Value',
            render: (r: StoreIssue) => '₹' + r.total.toLocaleString('en-IN'),
          },
          {
            key: 'act',
            label: '',
            render: (r: StoreIssue) => (
              <button className="btn-ghost !p-1 text-xs" onClick={() => setView(r)}>
                View
              </button>
            ),
          },
        ]}
        rows={data}
        empty="No issue notes yet."
      />
      {view && <IssueViewModal issue={view} onClose={() => setView(null)} />}
    </>
  )
}

function IssueViewModal({ issue, onClose }: { issue: StoreIssue; onClose: () => void }) {
  return (
    <Modal
      open={true}
      onClose={onClose}
      title={`Issue Note — ${issue.issueNo}`}
      size="lg"
      footer={
        <button className="btn-secondary" onClick={() => window.print()}>
          <Printer className="w-4 h-4" /> Print
        </button>
      }
    >
      <div className="grid md:grid-cols-3 gap-3 text-sm mb-4 printable">
        <InfoPair label="From" value={issue.from} />
        <InfoPair label="To" value={`${issue.toName} (${issue.toType})`} />
        <InfoPair label="Date" value={issue.issuedOn} />
      </div>
      <table className="table-base">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Unit</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {issue.items.map((r, i) => (
            <tr key={i}>
              <td>{r.itemName}</td>
              <td>{r.quantity}</td>
              <td>{r.unit}</td>
              <td>₹{r.unitPrice.toFixed(2)}</td>
              <td className="font-semibold">₹{r.amount.toLocaleString('en-IN')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex justify-end mt-3 font-bold text-brand-700">
        Total: ₹{issue.total.toLocaleString('en-IN')}
      </div>
    </Modal>
  )
}

/* -------------------------------------------------- Stock / Ledger -------------- */

function StockLedgerSection({ location }: { location: StoreLocation }) {
  const items = useData((d) => d.storeItems || [])
  const ledger = useData((d) => d.storeLedger || [])
  const [selItem, setSelItem] = useState<string>('')
  const [q, setQ] = useState('')

  const stock = useMemo(() => {
    return items
      .map((it) => ({
        ...it,
        stockHere: location === 'Main Store' ? it.mainStock : it.subStock,
      }))
      .filter((it) => it.name.toLowerCase().includes(q.toLowerCase()))
  }, [items, q, location])

  const ledgerRows = useMemo(() => {
    return ledger
      .filter((e) => e.location === location)
      .filter((e) => (selItem ? e.itemId === selItem : true))
      .slice(0, 500)
  }, [ledger, location, selItem])

  return (
    <div className="space-y-4">
      <div className="card p-4 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Filter items…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select className="input !w-auto" value={selItem} onChange={(e) => setSelItem(e.target.value)}>
          <option value="">All items (ledger)</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <button
          className="btn-secondary"
          onClick={() =>
            exportSheet(
              `${location.replace(' ', '_')}_stock`,
              stock.map((s) => ({
                Item: s.name,
                Code: s.code || s.id,
                Unit: s.unit,
                'On Hand': s.stockHere,
                'Min Stock': s.minStock,
                Rate: s.unitPrice,
                Value: s.stockHere * s.unitPrice,
              }))
            )
          }
        >
          <Download className="w-4 h-4" /> Export Stock
        </button>
      </div>

      <div>
        <h4 className="font-semibold text-slate-700 mb-2">
          Stock Statement — {location}
        </h4>
        <Table
          columns={[
            { key: 'code', label: 'Code', render: (r) => <span className="font-mono text-xs">{r.code || r.id}</span> },
            { key: 'name', label: 'Item', render: (r) => <span className="font-medium">{r.name}</span> },
            { key: 'grp', label: 'Group', render: (r) => r.group },
            { key: 'unit', label: 'Unit', render: (r) => r.unit },
            {
              key: 'stock',
              label: 'On Hand',
              render: (r) => (
                <span className={r.stockHere <= r.minStock ? 'text-rose-600 font-semibold' : 'font-medium'}>
                  {r.stockHere}
                </span>
              ),
            },
            { key: 'min', label: 'Min', render: (r) => r.minStock },
            { key: 'rate', label: 'Rate', render: (r) => '₹' + r.unitPrice.toFixed(2) },
            {
              key: 'val',
              label: 'Value',
              render: (r) => '₹' + (r.stockHere * r.unitPrice).toLocaleString('en-IN'),
            },
          ]}
          rows={stock}
        />
      </div>

      <div>
        <h4 className="font-semibold text-slate-700 mb-2">
          Ledger — {location} {selItem ? `· ${items.find((i) => i.id === selItem)?.name || ''}` : ''}
        </h4>
        <Table
          columns={[
            { key: 'date', label: 'Date', render: (r: StoreLedgerEntry) => r.date },
            { key: 'item', label: 'Item', render: (r: StoreLedgerEntry) => r.itemName },
            { key: 'type', label: 'Type', render: (r: StoreLedgerEntry) => <StatusPill status={r.type} /> },
            { key: 'ref', label: 'Ref', render: (r: StoreLedgerEntry) => <span className="font-mono text-xs">{r.reference || '—'}</span> },
            { key: 'in', label: 'In', render: (r: StoreLedgerEntry) => r.inQty || '—' },
            { key: 'out', label: 'Out', render: (r: StoreLedgerEntry) => r.outQty || '—' },
            { key: 'bal', label: 'Balance', render: (r: StoreLedgerEntry) => <span className="font-semibold">{r.balance}</span> },
          ]}
          rows={ledgerRows}
          empty="No ledger entries."
        />
      </div>
    </div>
  )
}

/* -------------------------------------------------- Sub-store Indents ----------- */

function SubStoreIndentSection({ canEdit, period }: { canEdit: boolean; period: 'Monthly' | 'Bulk' }) {
  const indents = useData((d) => d.storeIndents || [])
  const items = useData((d) => d.storeItems || [])
  const subIndents = indents.filter(
    (i) => i.source === 'Sub Store' && (period === 'Monthly' ? i.period === 'Monthly' : i.period !== 'Monthly')
  )
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-semibold text-slate-700">
            {period === 'Monthly' ? 'Monthly Indent — Sub Store' : 'Half-yearly / Yearly Indent — Sub Store'}
          </h3>
          <p className="text-xs text-slate-500">
            {period === 'Monthly'
              ? 'Raise a monthly indent to the main store from the sub-store/pharmacy.'
              : 'Generate larger periodic indents (6-monthly / yearly).'}
          </p>
        </div>
        {canEdit && (
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" />
            Raise {period === 'Monthly' ? 'Monthly' : 'Bulk'} Indent
          </button>
        )}
      </div>
      <Table
        columns={[
          { key: 'no', label: 'Indent No', render: (r: StoreIndent) => <span className="font-mono text-xs">{r.indentNo}</span> },
          { key: 'period', label: 'Period', render: (r: StoreIndent) => r.period || '—' },
          { key: 'raised', label: 'Raised On', render: (r: StoreIndent) => r.raisedOn },
          { key: 'req', label: 'Required By', render: (r: StoreIndent) => r.requiredBy || '—' },
          { key: 'items', label: 'Items', render: (r: StoreIndent) => r.items.length },
          { key: 'st', label: 'Status', render: (r: StoreIndent) => <StatusPill status={r.status} /> },
        ]}
        rows={subIndents}
        empty="No indents yet. Raise your first one."
      />
      {open && (
        <SubIndentModal
          period={period}
          items={items}
          existing={indents}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

function SubIndentModal({
  period,
  items,
  existing,
  onClose,
}: {
  period: 'Monthly' | 'Bulk'
  items: StoreItem[]
  existing: StoreIndent[]
  onClose: () => void
}) {
  const [bulkPeriod, setBulkPeriod] = useState<'Half-Yearly' | 'Yearly'>('Half-Yearly')
  const [rows, setRows] = useState<{ itemId: string; qty: number }[]>([{ itemId: '', qty: 1 }])
  const [requiredBy, setRequiredBy] = useState('')

  function autoSuggest() {
    // Suggest items where sub-stock < minStock + based on a "consumption multiplier" for the period.
    const mult = period === 'Monthly' ? 1 : bulkPeriod === 'Half-Yearly' ? 6 : 12
    const suggested = items
      .filter((i) => i.subStock < i.minStock || i.group === 'Medicines & Pharmacy' || i.group === 'Consumables')
      .slice(0, 10)
      .map((i) => ({ itemId: i.id, qty: Math.max(i.minStock - i.subStock, 20) * mult }))
    setRows(suggested.length ? suggested : rows)
  }

  function save() {
    const valid = rows
      .filter((r) => r.itemId && r.qty > 0)
      .map((r) => {
        const it = items.find((x) => x.id === r.itemId)!
        return { itemId: it.id, itemName: it.name, requestedQty: r.qty, unit: it.unit }
      })
    if (!valid.length) return
    const indent: StoreIndent = {
      id: nextId('IND', existing),
      indentNo: `IND/${new Date().getFullYear()}/${500 + existing.length}`,
      raisedBy: 'Pharmacy (Sub Store)',
      department: 'Pharmacy (Sub Store)',
      source: 'Sub Store',
      period: period === 'Monthly' ? 'Monthly' : bulkPeriod,
      raisedOn: new Date().toISOString().slice(0, 10),
      requiredBy: requiredBy || undefined,
      items: valid,
      status: 'Pending',
    }
    setData((s) => {
      s.storeIndents = [indent, ...(s.storeIndents || [])]
    })
    onClose()
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={period === 'Monthly' ? 'New Monthly Indent' : 'New Bulk Indent'}
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={save}>
            Submit Indent
          </button>
        </>
      }
    >
      <div className="grid md:grid-cols-3 gap-3">
        {period === 'Bulk' && (
          <div>
            <label className="label">Period</label>
            <select
              className="input"
              value={bulkPeriod}
              onChange={(e) => setBulkPeriod(e.target.value as 'Half-Yearly' | 'Yearly')}
            >
              <option>Half-Yearly</option>
              <option>Yearly</option>
            </select>
          </div>
        )}
        <LabelInput label="Required By" type="date" value={requiredBy} onChange={setRequiredBy} />
        <div className="flex items-end">
          <button className="btn-secondary" onClick={autoSuggest}>
            <Hash className="w-4 h-4" /> Auto-suggest from low stock
          </button>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-sm">Items</h4>
          <button
            className="btn-secondary text-xs"
            onClick={() => setRows([...rows, { itemId: '', qty: 1 }])}
          >
            <Plus className="w-3.5 h-3.5" /> Add row
          </button>
        </div>
        <table className="table-base">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Sub Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => {
              const it = items.find((x) => x.id === r.itemId)
              return (
                <tr key={idx}>
                  <td>
                    <select
                      className="input !py-1 !text-xs"
                      value={r.itemId}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, itemId: e.target.value }
                        setRows(next)
                      }}
                    >
                      <option value="">Select</option>
                      {items.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input !py-1 !text-xs !w-24"
                      value={r.qty}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, qty: Number(e.target.value) }
                        setRows(next)
                      }}
                    />
                  </td>
                  <td className="text-xs">{it?.subStock ?? '—'}</td>
                  <td>
                    <button
                      className="text-red-500 p-1 rounded hover:bg-red-50"
                      onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

/* -------------------------------------------------- Patient Issue --------------- */

function PatientIssueSection({ canEdit }: { canEdit: boolean }) {
  const issues = useData((d) => d.storeIssues || [])
  const items = useData((d) => d.storeItems || [])
  const [open, setOpen] = useState(false)
  const patientIssues = issues.filter((i) => i.toType === 'Patient' && i.from === 'Sub Store')

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-semibold text-slate-700">Issue to Patients</h3>
          <p className="text-xs text-slate-500">
            Dispense medicines and consumables from the Sub Store (Pharmacy) to a patient.
          </p>
        </div>
        {canEdit && (
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> New Dispense
          </button>
        )}
      </div>
      <Table
        columns={[
          { key: 'no', label: 'Issue No', render: (r: StoreIssue) => <span className="font-mono text-xs">{r.issueNo}</span> },
          { key: 'patient', label: 'Patient / OPD', render: (r: StoreIssue) => `${r.toName} ${r.patientId ? `(#${r.patientId})` : ''}` },
          { key: 'date', label: 'Date', render: (r: StoreIssue) => r.issuedOn },
          { key: 'items', label: 'Items', render: (r: StoreIssue) => r.items.length },
          { key: 'total', label: 'Amount', render: (r: StoreIssue) => '₹' + r.total.toLocaleString('en-IN') },
        ]}
        rows={patientIssues}
        empty="No patient dispensations yet."
      />
      {open && <PatientIssueModal items={items} onClose={() => setOpen(false)} />}
    </>
  )
}

function PatientIssueModal({
  items,
  onClose,
}: {
  items: StoreItem[]
  onClose: () => void
}) {
  const issues = useData((d) => d.storeIssues || [])
  const [patientId, setPatientId] = useState('')
  const [patientName, setPatientName] = useState('')
  const [rows, setRows] = useState<{ itemId: string; qty: number }[]>([{ itemId: '', qty: 1 }])
  const [err, setErr] = useState('')

  function save() {
    if (!patientName.trim()) return setErr('Patient name is required')
    const valid = rows
      .filter((r) => r.itemId && r.qty > 0)
      .map((r) => {
        const it = items.find((x) => x.id === r.itemId)!
        return {
          itemId: it.id,
          itemName: it.name,
          quantity: r.qty,
          unit: it.unit,
          unitPrice: it.unitPrice,
          amount: Number((r.qty * it.unitPrice).toFixed(2)),
        }
      })
    if (!valid.length) return setErr('Add at least one item')
    const issue: StoreIssue = {
      id: nextId('ISU-P', issues),
      issueNo: `PH/${new Date().getFullYear()}/${900 + issues.length}`,
      from: 'Sub Store',
      toType: 'Patient',
      toName: patientName,
      patientId: patientId || undefined,
      issuedOn: new Date().toISOString().slice(0, 10),
      issuedBy: 'Pharmacy',
      items: valid,
      total: Number(valid.reduce((a, r) => a + r.amount, 0).toFixed(2)),
    }
    setData((s) => {
      s.storeIssues = [issue, ...(s.storeIssues || [])]
      for (const r of valid) {
        const it = (s.storeItems || []).find((x) => x.id === r.itemId)
        if (!it) continue
        it.subStock = Math.max(0, it.subStock - r.quantity)
        ;(s.storeLedger = s.storeLedger || []).unshift({
          id: `LG${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          date: issue.issuedOn,
          itemId: r.itemId,
          itemName: r.itemName,
          location: 'Sub Store',
          type: 'Issue-Patient',
          reference: issue.issueNo,
          inQty: 0,
          outQty: r.quantity,
          balance: it.subStock,
          note: `To ${patientName}`,
        })
      }
      s.store = s.storeItems
    })
    onClose()
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      title="Dispense to Patient (Sub Store)"
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={save}>
            Generate Slip
          </button>
        </>
      }
    >
      <div className="grid md:grid-cols-3 gap-3">
        <LabelInput label="Patient name *" value={patientName} onChange={setPatientName} />
        <LabelInput label="Patient ID / OPD" value={patientId} onChange={setPatientId} />
        <InfoPair label="From" value="Sub Store (Pharmacy)" />
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-sm">Items</h4>
          <button
            className="btn-secondary text-xs"
            onClick={() => setRows([...rows, { itemId: '', qty: 1 }])}
          >
            <Plus className="w-3.5 h-3.5" /> Add row
          </button>
        </div>
        <table className="table-base">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Sub Stock</th>
              <th>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => {
              const it = items.find((x) => x.id === r.itemId)
              return (
                <tr key={idx}>
                  <td>
                    <select
                      className="input !py-1 !text-xs"
                      value={r.itemId}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, itemId: e.target.value }
                        setRows(next)
                      }}
                    >
                      <option value="">Select</option>
                      {items.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input !py-1 !text-xs !w-24"
                      value={r.qty}
                      onChange={(e) => {
                        const next = [...rows]
                        next[idx] = { ...r, qty: Number(e.target.value) }
                        setRows(next)
                      }}
                    />
                  </td>
                  <td className="text-xs">
                    <span className={it && it.subStock < r.qty ? 'text-rose-600 font-semibold' : ''}>
                      {it?.subStock ?? '—'}
                    </span>
                  </td>
                  <td className="font-semibold">
                    ₹{it ? (it.unitPrice * r.qty).toLocaleString('en-IN') : '0'}
                  </td>
                  <td>
                    <button
                      className="text-red-500 p-1 rounded hover:bg-red-50"
                      onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {err && <div className="mt-3 text-sm text-red-700 bg-red-50 p-2 rounded">{err}</div>}
    </Modal>
  )
}

/* -------------------------------------------------- Tiny bits ------------------- */

function LabelInput({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string
  value: string | undefined
  onChange: (v: string) => void
  type?: string
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        type={type}
        className="input"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

function InfoPair({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">{label}</div>
      <div className="text-sm font-medium text-slate-700">{value}</div>
    </div>
  )
}
