import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react'

export interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  accessor?: (row: T) => string | number
  sortable?: boolean
  className?: string
}

export default function DataTable<T extends { id: string }>({
  columns,
  rows,
  pageSize = 10,
  searchable = true,
  emptyState,
  onRowClick,
}: {
  columns: Column<T>[]
  rows: T[]
  pageSize?: number
  searchable?: boolean
  emptyState?: ReactNode
  onRowClick?: (row: T) => void
}) {
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const filtered = useMemo(() => {
    if (!query) return rows
    const q = query.toLowerCase()
    return rows.filter((r) =>
      columns.some((c) => {
        const v = c.accessor ? c.accessor(r) : (r as any)[c.key]
        return String(v ?? '')
          .toLowerCase()
          .includes(q)
      })
    )
  }, [rows, query, columns])

  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    const col = columns.find((c) => c.key === sortKey)
    if (!col) return filtered
    const acc = col.accessor || ((r: any) => r[col.key])
    return [...filtered].sort((a, b) => {
      const av = acc(a)
      const bv = acc(b)
      if (av == null) return 1
      if (bv == null) return -1
      if (typeof av === 'number' && typeof bv === 'number')
        return sortDir === 'asc' ? av - bv : bv - av
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av))
    })
  }, [filtered, sortKey, sortDir, columns])

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = sorted.slice(page * pageSize, page * pageSize + pageSize)

  return (
    <div className="card overflow-hidden">
      {searchable && (
        <div className="card-header">
          <div className="relative w-full max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input pl-9"
              placeholder="Search…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {sorted.length} record{sorted.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              {columns.map((c) => {
                const isActive = sortKey === c.key
                return (
                  <th
                    key={c.key}
                    className={`${c.className || ''} ${c.sortable ? 'cursor-pointer select-none' : ''}`}
                    onClick={() => {
                      if (!c.sortable) return
                      if (sortKey === c.key) {
                        setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
                      } else {
                        setSortKey(c.key)
                        setSortDir('asc')
                      }
                    }}
                  >
                    <span className="inline-flex items-center gap-1">
                      {c.header}
                      {c.sortable && isActive && (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3 h-3" />
                        ) : (
                          <ArrowDown className="w-3 h-3" />
                        )
                      )}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {current.map((row) => (
              <tr
                key={row.id}
                onClick={() => onRowClick?.(row)}
                className={onRowClick ? 'cursor-pointer' : ''}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.className || ''}>
                    {c.render ? c.render(row) : String((row as any)[c.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
            {current.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="text-center py-10 text-slate-400 dark:text-slate-500">
                  {emptyState || 'No records found'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="px-4 py-3 border-t border-slate-100 dark:border-surface-800 flex items-center justify-between text-sm">
          <div className="text-slate-500 dark:text-slate-400">
            Page {page + 1} of {pages}
          </div>
          <div className="flex gap-1">
            <button
              className="btn-secondary !py-1.5"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              className="btn-secondary !py-1.5"
              onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
              disabled={page === pages - 1}
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
