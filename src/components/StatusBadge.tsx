export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase()
  const map: Record<string, string> = {
    active: 'badge-green',
    paid: 'badge-green',
    approved: 'badge-green',
    issued: 'badge-green',
    present: 'badge-green',
    completed: 'badge-green',
    enrolled: 'badge-green',
    processed: 'badge-green',
    graded: 'badge-blue',
    'in progress': 'badge-blue',
    upcoming: 'badge-blue',
    open: 'badge-blue',
    'under review': 'badge-amber',
    pending: 'badge-amber',
    partial: 'badge-amber',
    'on leave': 'badge-amber',
    requested: 'badge-amber',
    late: 'badge-amber',
    overdue: 'badge-red',
    rejected: 'badge-red',
    absent: 'badge-red',
    dropped: 'badge-red',
    failed: 'badge-red',
    closed: 'badge-slate',
    retired: 'badge-slate',
  }
  const cls = map[s] || 'badge-slate'
  return <span className={cls}>{status}</span>
}
