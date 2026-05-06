import { useMemo, useState } from 'react'
import { useData, setData } from '@/data/store'
import PageHeader from '@/components/PageHeader'
import StatCard from '@/components/StatCard'
import { StatusBadge } from '@/components/StatusBadge'
import DataTable, { type Column } from '@/components/DataTable'
import { Wallet, Download, CreditCard, IndianRupee, AlertTriangle } from 'lucide-react'
import type { FeeTransaction } from '@/types'
import Modal from '@/components/Modal'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts'

const COLORS = ['#0d9488', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6']

export default function FeesPage() {
  const fees = useData((d) => d.fees)
  const [category, setCategory] = useState('All')
  const [status, setStatus] = useState('All')
  const [payOpen, setPayOpen] = useState<FeeTransaction | null>(null)

  const stats = useMemo(() => {
    const collected = fees.filter((f) => f.status === 'Paid').reduce((a, f) => a + f.amount, 0)
    const pending = fees.filter((f) => f.status === 'Pending').reduce((a, f) => a + f.amount, 0)
    const overdue = fees.filter((f) => f.status === 'Overdue').reduce((a, f) => a + f.amount, 0)
    return { collected, pending, overdue, total: collected + pending + overdue }
  }, [fees])

  const byCategory = useMemo(() => {
    const m: Record<string, number> = {}
    for (const f of fees) {
      if (f.status === 'Paid') m[f.category] = (m[f.category] || 0) + f.amount
    }
    return Object.entries(m).map(([name, value]) => ({ name, value }))
  }, [fees])

  const filtered = useMemo(
    () =>
      fees.filter(
        (f) => (category === 'All' || f.category === category) && (status === 'All' || f.status === status)
      ),
    [fees, category, status]
  )

  function markPaid(f: FeeTransaction) {
    setData((d) => {
      const row = d.fees.find((x) => x.id === f.id)
      if (row) {
        row.status = 'Paid'
        row.mode = 'Online'
        row.paidDate = new Date().toISOString().slice(0, 10)
        row.receiptNo = `RCPT${Math.floor(Math.random() * 900000 + 100000)}`
      }
      return d
    })
    setPayOpen(null)
  }

  const columns: Column<FeeTransaction>[] = [
    { key: 'receiptNo', header: 'Receipt', render: (f) => f.receiptNo || '—' },
    { key: 'studentName', header: 'Student', sortable: true },
    { key: 'category', header: 'Category', sortable: true },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      accessor: (f) => f.amount,
      render: (f) => <span className="font-semibold">₹{f.amount.toLocaleString('en-IN')}</span>,
    },
    { key: 'dueDate', header: 'Due Date', sortable: true },
    {
      key: 'status',
      header: 'Status',
      render: (f) => <StatusBadge status={f.status} />,
    },
    {
      key: 'action',
      header: '',
      render: (f) =>
        f.status !== 'Paid' ? (
          <button className="btn-primary !py-1.5" onClick={() => setPayOpen(f)}>
            <CreditCard className="w-3.5 h-3.5" /> Pay
          </button>
        ) : (
          <span className="text-xs text-slate-400">Paid via {f.mode}</span>
        ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Fees Management"
        subtitle="Collect, track & report fees across all categories"
        icon={Wallet}
        actions={
          <button className="btn-secondary">
            <Download className="w-4 h-4" /> Export Report
          </button>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Collected" value={'₹' + (stats.collected / 10000000).toFixed(2) + ' Cr'} icon={IndianRupee} tone="emerald" />
        <StatCard label="Pending" value={'₹' + (stats.pending / 100000).toFixed(1) + ' L'} icon={Wallet} tone="amber" />
        <StatCard label="Overdue" value={'₹' + (stats.overdue / 100000).toFixed(1) + ' L'} icon={AlertTriangle} tone="rose" />
        <StatCard label="Collection Rate" value={Math.round((stats.collected / Math.max(stats.total, 1)) * 100) + '%'} icon={Wallet} tone="brand" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <div className="card p-5">
          <h3 className="font-semibold mb-3">Collection by Category</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
              <Tooltip formatter={(v: any) => `₹${(v / 100000).toFixed(1)}L`} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {byCategory.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold mb-3">Fee Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Paid', value: stats.collected },
                  { name: 'Pending', value: stats.pending },
                  { name: 'Overdue', value: stats.overdue },
                ]}
                dataKey="value"
                innerRadius={60}
                outerRadius={90}
              >
                <Cell fill="#10b981" />
                <Cell fill="#f59e0b" />
                <Cell fill="#ef4444" />
              </Pie>
              <Tooltip formatter={(v: any) => `₹${(v / 100000).toFixed(1)}L`} />
              <Legend iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-4 mb-4 flex items-center gap-3 flex-wrap">
        <select className="input !w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>All</option>
          <option>Admission</option>
          <option>Tuition</option>
          <option>Examination</option>
          <option>Library</option>
          <option>Mess</option>
        </select>
        <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>All</option>
          <option>Paid</option>
          <option>Pending</option>
          <option>Overdue</option>
        </select>
      </div>

      <DataTable columns={columns} rows={filtered} pageSize={12} />

      {payOpen && <PayModal fee={payOpen} onClose={() => setPayOpen(null)} onPaid={markPaid} />}
    </div>
  )
}

function PayModal({
  fee,
  onClose,
  onPaid,
}: {
  fee: FeeTransaction
  onClose: () => void
  onPaid: (f: FeeTransaction) => void
}) {
  return (
    <Modal
      open={true}
      onClose={onClose}
      title="Process Payment"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => onPaid(fee)}>
            <CreditCard className="w-4 h-4" /> Confirm Payment
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="p-4 bg-brand-50 border border-brand-100 rounded-lg">
          <div className="text-xs text-brand-700">Amount Due</div>
          <div className="text-3xl font-bold text-brand-800">₹{fee.amount.toLocaleString('en-IN')}</div>
          <div className="text-sm text-brand-700 mt-1">
            {fee.category} · {fee.studentName}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Payment Mode</label>
            <select className="input">
              <option>Online (UPI/Card/Netbanking)</option>
              <option>Cash</option>
              <option>Cheque</option>
              <option>NEFT/RTGS</option>
            </select>
          </div>
          <div>
            <label className="label">Gateway</label>
            <select className="input">
              <option>Razorpay</option>
              <option>Paytm</option>
              <option>HDFC Smart Gateway</option>
              <option>Institution Gateway</option>
            </select>
          </div>
        </div>
        <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg">
          In demo mode, no real transaction is processed. A receipt will be generated instantly and an email notification simulated.
        </div>
      </div>
    </Modal>
  )
}
