import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { setData, useData } from '@/data/store'
import { StatusBadge } from '@/components/StatusBadge'
import DataTable, { type Column } from '@/components/DataTable'
import { Wallet, CreditCard } from 'lucide-react'
import type { FeeTransaction } from '@/types'
import StatCard from '@/components/StatCard'
import { useMemo, useState } from 'react'
import Modal from '@/components/Modal'

export default function MyFeesPage() {
  const { user } = useAuth()
  const fees = useData((d) => d.fees.filter((f) => f.studentId === user?.linkedId))
  const [payOpen, setPayOpen] = useState<FeeTransaction | null>(null)

  const stats = useMemo(() => ({
    paid: fees.filter((f) => f.status === 'Paid').reduce((a, f) => a + f.amount, 0),
    pending: fees.filter((f) => f.status !== 'Paid').reduce((a, f) => a + f.amount, 0),
  }), [fees])

  function pay(f: FeeTransaction) {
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
    { key: 'category', header: 'Category', sortable: true },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      accessor: (f) => f.amount,
      render: (f) => '₹' + f.amount.toLocaleString('en-IN'),
    },
    { key: 'dueDate', header: 'Due', sortable: true },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge status={f.status} /> },
    { key: 'receiptNo', header: 'Receipt', render: (f) => f.receiptNo || '—' },
    {
      key: 'action',
      header: '',
      render: (f) => f.status !== 'Paid' && (
        <button className="btn-primary !py-1.5" onClick={() => setPayOpen(f)}>
          <CreditCard className="w-3.5 h-3.5" /> Pay
        </button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader title="My Fees" icon={Wallet} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <StatCard label="Total Paid" value={'₹' + stats.paid.toLocaleString('en-IN')} icon={Wallet} tone="emerald" />
        <StatCard label="Pending" value={'₹' + stats.pending.toLocaleString('en-IN')} icon={Wallet} tone={stats.pending > 0 ? 'amber' : 'slate'} />
        <StatCard label="Invoices" value={fees.length} icon={Wallet} tone="brand" />
      </div>

      <DataTable columns={columns} rows={fees} pageSize={10} />

      {payOpen && (
        <Modal
          open={true}
          onClose={() => setPayOpen(null)}
          title="Pay Fee"
          footer={
            <>
              <button className="btn-secondary" onClick={() => setPayOpen(null)}>Cancel</button>
              <button className="btn-primary" onClick={() => pay(payOpen)}>
                <CreditCard className="w-4 h-4" /> Pay ₹{payOpen.amount.toLocaleString('en-IN')}
              </button>
            </>
          }
        >
          <div className="p-4 bg-brand-50 border border-brand-100 dark:bg-brand-300/10 dark:border-brand-300/25 rounded-lg">
            <div className="text-xs text-brand-700 dark:text-brand-200">{payOpen.category}</div>
            <div className="text-3xl font-bold text-brand-800 dark:text-brand-200 mt-1">₹{payOpen.amount.toLocaleString('en-IN')}</div>
            <div className="text-sm text-brand-700 dark:text-brand-200 mt-1">Due by {payOpen.dueDate}</div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-3">Demo mode — no actual payment is processed.</div>
        </Modal>
      )}
    </div>
  )
}
