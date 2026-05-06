import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import { useData, setData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import {
  CalendarDays, Download, Pencil, Plus, Trash2, Clock, X, Lock,
  Printer, FileSpreadsheet, ChevronDown, Palette,
} from 'lucide-react'
import type { TimetableSlot, YearLevel } from '@/types'
import {
  PHASE_BY_YEAR,
  getAllowedSubjectsForYear,
  getAllowedYearsForUser,
  phaseLabelForYear,
  slotSubjectVisibleForDepartment,
} from '@/data/academic'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
type Day = typeof DAYS[number]

const DEFAULT_SLOTS: [string, string][] = [
  ['08:30', '09:30'],
  ['09:30', '10:30'],
  ['10:45', '11:45'],
  ['11:45', '12:45'],
  ['14:00', '15:00'],
  ['15:00', '16:00'],
]

const SLOT_TYPES: TimetableSlot['type'][] = ['Lecture', 'Practical', 'Clinical', 'Tutorial', 'Seminar']

const TYPE_COLORS: Record<string, string> = {
  Lecture: 'bg-brand-50 border-brand-200 text-brand-800',
  Practical: 'bg-amber-50 border-amber-200 text-amber-800',
  Clinical: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  Tutorial: 'bg-indigo-50 border-indigo-200 text-indigo-800',
  Seminar: 'bg-rose-50 border-rose-200 text-rose-800',
}

// Printable inline colors (must match UI tokens, but using hex so Excel/print render correctly)
const PRINT_TYPE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  Lecture:   { bg: '#EFF6FF', border: '#BFDBFE', text: '#1E40AF' },
  Practical: { bg: '#FFFBEB', border: '#FDE68A', text: '#92400E' },
  Clinical:  { bg: '#ECFDF5', border: '#A7F3D0', text: '#065F46' },
  Tutorial:  { bg: '#EEF2FF', border: '#C7D2FE', text: '#3730A3' },
  Seminar:   { bg: '#FFF1F2', border: '#FECDD3', text: '#9F1239' },
}

const EDIT_ROLES = new Set(['admin', 'principal', 'hod', 'faculty'])

type CellEditState =
  | { kind: 'new'; day: Day; startTime: string; endTime: string }
  | { kind: 'edit'; slot: TimetableSlot }

type TimeRowEditState =
  | { kind: 'new' }
  | { kind: 'edit'; startTime: string; endTime: string }

export default function TimetablePage() {
  const { user } = useAuth()
  const canEdit = !!user && EDIT_ROLES.has(user.role)

  const timetable = useData((d) => d.timetable)
  const allYears = useData((d) => d.years)
  const faculty = useData((d) => d.faculty)

  /** Years where this HOD/faculty member teaches (their department’s MBBS phase). */
  const allowedTeachingYears = useMemo<YearLevel[]>(() => {
    const allowed = getAllowedYearsForUser(user?.role, user?.department)
    if (allowed.length === 0) return allYears
    return allowed
  }, [allYears, user?.role, user?.department])

  /** Everyone can switch tabs across all phases; filtering below decides what each role sees. */
  const years = allYears

  const [year, setYear] = useState<YearLevel>(() => allYears[0] ?? '1st Year')
  const [editMode, setEditMode] = useState(false)
  const [cellEdit, setCellEdit] = useState<CellEditState | null>(null)
  const [timeRowEdit, setTimeRowEdit] = useState<TimeRowEditState | null>(null)
  const [extraRowsByYear, setExtraRowsByYear] = useState<Record<string, [string, string][]>>({})
  const [exportMenu, setExportMenu] = useState(false)

  useEffect(() => {
    if (!years.includes(year) && years[0]) setYear(years[0])
  }, [years, year])

  const phase = PHASE_BY_YEAR[year]
  const yearSubjects = useMemo(() => getAllowedSubjectsForYear(year), [year])

  const yearSlots = useMemo(() => {
    const base = timetable.filter((t) => t.year === year)
    if (user?.role !== 'hod' && user?.role !== 'faculty') return base
    if (allowedTeachingYears.includes(year)) {
      return base.filter((t) => slotSubjectVisibleForDepartment(t.subject, user?.department))
    }
    return base
  }, [timetable, year, user?.role, user?.department, allowedTeachingYears])

  const timeRows = useMemo(() => {
    const set = new Map<string, [string, string]>()
    yearSlots.forEach((s) => {
      set.set(`${s.startTime}-${s.endTime}`, [s.startTime, s.endTime])
    })
    ;(extraRowsByYear[year] || []).forEach(([s, e]) => {
      set.set(`${s}-${e}`, [s, e])
    })
    const arr = Array.from(set.values())
    if (arr.length === 0) return [...DEFAULT_SLOTS]
    arr.sort((a, b) => a[0].localeCompare(b[0]))
    return arr
  }, [yearSlots, extraRowsByYear, year])

  const grid = useMemo(() => {
    const map: Record<string, TimetableSlot> = {}
    for (const s of yearSlots) map[`${s.day}-${s.startTime}`] = s
    return map
  }, [yearSlots])

  function buildStyledHTML(): string {
    const academicYear = (() => {
      const now = new Date()
      const y = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1
      return `${y}-${String((y + 1) % 100).padStart(2, '0')}`
    })()

    const rowsHtml = timeRows
      .map(([start, end]) => {
        const cells = DAYS.map((d) => {
          const slot = grid[`${d}-${start}`]
          if (!slot) {
            return `<td style="border:1px solid #CBD5E1;background:#F8FAFC;height:72px;"></td>`
          }
          const c = PRINT_TYPE_COLORS[slot.type] || PRINT_TYPE_COLORS.Lecture
          return `
            <td style="border:1px solid #CBD5E1;padding:6px 8px;background:${c.bg};color:${c.text};vertical-align:top;">
              <div style="font-weight:700;font-size:12px;line-height:1.2;">${escapeHtml(slot.subject)}</div>
              <div style="font-size:10px;opacity:.85;margin-top:2px;">${escapeHtml(slot.faculty || '')}</div>
              <div style="display:flex;justify-content:space-between;margin-top:4px;font-size:9px;">
                <span>${escapeHtml(slot.room || '')}</span>
                <span style="font-weight:700;text-transform:uppercase;letter-spacing:.04em;">${slot.type}</span>
              </div>
            </td>`
        }).join('')
        return `
          <tr>
            <td style="border:1px solid #CBD5E1;padding:6px 8px;background:#F1F5F9;font-family:ui-monospace,SFMono-Regular,monospace;font-weight:700;font-size:11px;color:#334155;white-space:nowrap;">
              ${start}<br/><span style="color:#64748B;">– ${end}</span>
            </td>
            ${cells}
          </tr>`
      })
      .join('')

    const legend = Object.entries(PRINT_TYPE_COLORS)
      .map(
        ([k, c]) =>
          `<span style="display:inline-block;padding:2px 10px;border:1px solid ${c.border};background:${c.bg};color:${c.text};border-radius:999px;font-size:11px;font-weight:600;margin:0 4px 4px 0;">${k}</span>`
      )
      .join('')

    const totalCols = DAYS.length + 1

    return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>Timetable · ${year} · JJMMC</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Inter, -apple-system, Segoe UI, Helvetica, Arial, sans-serif; color:#0F172A; margin: 24px; }
  .title { text-align:center; margin-bottom: 6px; }
  .title h1 { margin:0; font-size:20px; letter-spacing:.02em; }
  .title .sub { color:#475569; font-size:13px; margin-top:2px; }
  .meta { display:flex; justify-content:space-between; margin:14px 0 8px; font-size:11px; color:#475569; }
  table { width:100%; border-collapse: collapse; table-layout: fixed; }
  th { background:#0F766E; color:white; font-size:11px; text-transform:uppercase; letter-spacing:.06em; padding:8px; border:1px solid #0F766E; }
  .legend { margin-top: 14px; }
  .footer { margin-top:18px; display:flex; justify-content:space-between; font-size:10px; color:#64748B; border-top:1px solid #E2E8F0; padding-top:8px; }
  @media print {
    body { margin: 10mm; }
    @page { size: A4 landscape; margin: 8mm; }
    .no-print { display:none !important; }
  }
</style>
</head>
<body>
  <div class="title">
    <div style="font-size:11px;color:#64748B;letter-spacing:.2em;text-transform:uppercase;">J.J.M. Medical College · Davangere</div>
    <h1>Weekly Class Timetable · ${escapeHtml(year)}</h1>
    <div class="sub">Academic Year ${academicYear}</div>
  </div>
  <div class="meta">
    <div><b>Total Classes:</b> ${yearSlots.length}</div>
    <div><b>Time Slots:</b> ${timeRows.length}</div>
    <div><b>Printed:</b> ${new Date().toLocaleString()}</div>
  </div>
  <table>
    <colgroup>
      <col style="width:12%" />
      ${DAYS.map(() => `<col style="width:${Math.floor(88 / DAYS.length)}%" />`).join('')}
    </colgroup>
    <thead>
      <tr>
        <th>Time</th>
        ${DAYS.map((d) => `<th>${d}</th>`).join('')}
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
    <tfoot>
      <tr><td colspan="${totalCols}" style="padding-top:10px;border:none;" class="legend">${legend}</td></tr>
    </tfoot>
  </table>
  <div class="footer">
    <div>Generated by JJMMC ERP</div>
    <div>Principal's Office · Academic Section</div>
  </div>
</body>
</html>`
  }

  function exportStyledExcel() {
    const html = buildStyledHTML()
    // Excel happily opens HTML with inline CSS preserving colors & borders.
    saveBlob(
      new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' }),
      `timetable-${year}.xls`
    )
  }

  function exportPlainXLSX() {
    const headers = ['Time', ...DAYS]
    const rows = timeRows.map(([start, end]) => {
      const timeLabel = `${start} - ${end}`
      const cells = DAYS.map((d) => {
        const slot = grid[`${d}-${start}`]
        if (!slot) return ''
        return `${slot.subject}\n${slot.type}\n${slot.faculty}\n${slot.room}`
      })
      return [timeLabel, ...cells]
    })
    const wb = XLSX.utils.book_new()
    const title = [[`JJMMC Timetable — ${year}`]]
    const ws = XLSX.utils.aoa_to_sheet([...title, [], headers, ...rows])
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: DAYS.length } }]
    ws['!cols'] = [{ wch: 16 }, ...DAYS.map(() => ({ wch: 26 }))]
    ws['!rows'] = [{ hpt: 24 }, {}, { hpt: 22 }, ...rows.map(() => ({ hpt: 60 }))]
    XLSX.utils.book_append_sheet(wb, ws, year)
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
    saveBlob(new Blob([out], { type: 'application/octet-stream' }), `timetable-${year}.xlsx`)
  }

  function exportCSV() {
    const headers = ['Time', ...DAYS]
    const rows = timeRows.map(([start, end]) => {
      const timeLabel = `${start} - ${end}`
      const cells = DAYS.map((d) => {
        const slot = grid[`${d}-${start}`]
        if (!slot) return ''
        return `${slot.subject} · ${slot.type} · ${slot.faculty} · ${slot.room}`
      })
      return [timeLabel, ...cells]
    })
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
    ].join('\n')
    saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `timetable-${year}.csv`)
  }

  function printSheet() {
    const html = buildStyledHTML()
    const w = window.open('', '_blank', 'width=1100,height=780')
    if (!w) {
      alert('Please allow pop-ups to print the timetable.')
      return
    }
    w.document.open()
    w.document.write(html)
    w.document.close()
    w.focus()
    setTimeout(() => {
      try {
        w.print()
      } catch {
        /* noop */
      }
    }, 350)
  }

  function upsertSlot(partial: Partial<TimetableSlot> & { day: Day; startTime: string; endTime: string; subject: string }) {
    setData((d) => {
      if ((partial as any).id) {
        const id = (partial as any).id as string
        const idx = d.timetable.findIndex((s) => s.id === id)
        if (idx >= 0) d.timetable[idx] = { ...d.timetable[idx], ...partial } as TimetableSlot
      } else {
        const newSlot: TimetableSlot = {
          id: `TT${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
          day: partial.day,
          startTime: partial.startTime,
          endTime: partial.endTime,
          subject: partial.subject,
          faculty: partial.faculty || '',
          room: partial.room || '',
          year,
          type: partial.type || 'Lecture',
        }
        d.timetable.push(newSlot)
      }
      return d
    })
  }

  function deleteSlot(id: string) {
    setData((d) => {
      d.timetable = d.timetable.filter((s) => s.id !== id)
      return d
    })
  }

  function updateTimeRow(oldStart: string, oldEnd: string, newStart: string, newEnd: string) {
    setData((d) => {
      d.timetable = d.timetable.map((s) =>
        s.year === year && s.startTime === oldStart && s.endTime === oldEnd
          ? { ...s, startTime: newStart, endTime: newEnd }
          : s
      )
      return d
    })
    setExtraRowsByYear((prev) => {
      const list = (prev[year] || []).filter(([s, e]) => !(s === oldStart && e === oldEnd))
      return { ...prev, [year]: [...list, [newStart, newEnd]] }
    })
  }

  function deleteTimeRow(start: string, end: string) {
    setData((d) => {
      d.timetable = d.timetable.filter(
        (s) => !(s.year === year && s.startTime === start && s.endTime === end)
      )
      return d
    })
    setExtraRowsByYear((prev) => ({
      ...prev,
      [year]: (prev[year] || []).filter(([s, e]) => !(s === start && e === end)),
    }))
  }

  function addEmptyTimeRow(start: string, end: string) {
    setExtraRowsByYear((prev) => {
      const list = prev[year] || []
      if (list.some(([s, e]) => s === start && e === end)) return prev
      return { ...prev, [year]: [...list, [start, end]] }
    })
  }

  const canEditThisPhase =
    user?.role === 'admin' ||
    user?.role === 'principal' ||
    ((user?.role === 'hod' || user?.role === 'faculty') && allowedTeachingYears.includes(year))

  const showEditControls = canEdit && editMode && canEditThisPhase

  return (
    <div>
      <PageHeader
        title="Timetable"
        subtitle={
          canEdit
            ? `Academic schedule across years — click any cell to ${editMode ? 'edit' : 'view'}`
            : 'Academic schedule across years with lectures, practicals, clinics & seminars'
        }
        icon={CalendarDays}
        actions={
          <>
            {canEdit && (
              <button
                className={editMode ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setEditMode((v) => !v)}
              >
                {editMode ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
                {editMode ? 'Exit Edit Mode' : 'Edit Timetable'}
              </button>
            )}
            <button className="btn-secondary" onClick={printSheet}>
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
            <div className="relative">
              <button className="btn-secondary" onClick={() => setExportMenu((v) => !v)}>
                <Download className="w-4 h-4" /> Export
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {exportMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setExportMenu(false)} />
                  <div className="absolute right-0 mt-1 z-50 w-72 rounded-lg border border-slate-200 bg-white shadow-lg p-1.5">
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                      Designed / printable
                    </div>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-100 text-sm flex items-start gap-2"
                      onClick={() => { exportStyledExcel(); setExportMenu(false) }}
                    >
                      <Palette className="w-4 h-4 text-brand-700 mt-0.5" />
                      <div>
                        <div className="font-medium">Styled Excel (.xls)</div>
                        <div className="text-[11px] text-slate-500">Keeps colors, borders & college header</div>
                      </div>
                    </button>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-100 text-sm flex items-start gap-2"
                      onClick={() => { printSheet(); setExportMenu(false) }}
                    >
                      <Printer className="w-4 h-4 text-emerald-700 mt-0.5" />
                      <div>
                        <div className="font-medium">Print / Save as PDF</div>
                        <div className="text-[11px] text-slate-500">Opens a print dialog — choose "Save as PDF"</div>
                      </div>
                    </button>
                    <div className="h-px bg-slate-100 my-1" />
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                      Data only
                    </div>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-100 text-sm flex items-center gap-2"
                      onClick={() => { exportPlainXLSX(); setExportMenu(false) }}
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> Data Excel (.xlsx)
                    </button>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-100 text-sm flex items-center gap-2"
                      onClick={() => { exportCSV(); setExportMenu(false) }}
                    >
                      <Download className="w-4 h-4 text-slate-600" /> CSV
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        }
      />

      <div className="card p-4 mb-4 flex items-center gap-3 flex-wrap">
        {years.map((y) => (
          <button
            key={y}
            onClick={() => setYear(y)}
            className={`px-3 py-1.5 rounded-lg text-sm border ${
              year === y
                ? 'bg-brand-700 text-white border-brand-700'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            {phaseLabelForYear(y)}
          </button>
        ))}
        {(user?.role === 'hod' || user?.role === 'faculty') && !allowedTeachingYears.includes(year) && (
          <span className="text-[11px] text-slate-500 max-w-md">
            Full timetable for this phase (reference). Switch to{' '}
            {allowedTeachingYears.map((y) => phaseLabelForYear(y)).join(' or ')} to edit your department’s sessions.
          </span>
        )}
        <div className="ml-auto text-sm text-slate-500">
          {yearSlots.length} classes · {timeRows.length} time rows
        </div>
        {showEditControls && (
          <button
            className="btn-secondary !py-1.5"
            onClick={() => setTimeRowEdit({ kind: 'new' })}
          >
            <Plus className="w-3.5 h-3.5" /> Add Time Row
          </button>
        )}
      </div>

      {phase && (
        <div className="card p-3 mb-4 text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-brand-700">{phase.phase}</span>
          <span className="text-slate-400">·</span>
          <span>{phase.description}</span>
          <span className="text-slate-400">·</span>
          <span>
            <b className="text-slate-700">Subjects:</b> {phase.subjects.join(', ')}
          </span>
        </div>
      )}

      {!canEdit && (
        <div className="card p-3 mb-4 text-xs text-slate-500 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5" />
          View-only access. Changes can only be made by admins, HODs, the principal, or faculty.
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-3 text-left font-semibold text-slate-500 text-xs uppercase w-36">
                  Time
                </th>
                {DAYS.map((d) => (
                  <th
                    key={d}
                    className="px-3 py-3 text-left font-semibold text-slate-500 text-xs uppercase min-w-[160px]"
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeRows.map(([start, end]) => (
                <tr key={`${start}-${end}`} className="border-t border-slate-100">
                  <td className="px-3 py-3 text-xs font-semibold text-slate-500 align-top">
                    <div
                      className={`group relative ${
                        showEditControls
                          ? 'cursor-pointer hover:bg-slate-50 rounded-md p-1.5 -m-1.5'
                          : ''
                      }`}
                      onClick={() =>
                        showEditControls && setTimeRowEdit({ kind: 'edit', startTime: start, endTime: end })
                      }
                    >
                      <div className="flex items-start gap-1.5">
                        <Clock className="w-3 h-3 mt-0.5 text-slate-400" />
                        <div>
                          <div className="font-mono text-slate-700">{start}</div>
                          <div className="font-mono text-slate-400">– {end}</div>
                        </div>
                      </div>
                      {showEditControls && (
                        <Pencil className="w-3 h-3 absolute top-1 right-1 opacity-0 group-hover:opacity-60 text-slate-500" />
                      )}
                    </div>
                  </td>
                  {DAYS.map((d) => {
                    const slot = grid[`${d}-${start}`]
                    return (
                      <td key={d} className="px-2 py-2">
                        {slot ? (
                          <div
                            className={`h-20 rounded-lg border p-2 text-xs ${TYPE_COLORS[slot.type]} ${
                              showEditControls ? 'cursor-pointer hover:ring-2 hover:ring-brand-400 transition' : ''
                            }`}
                            onClick={() =>
                              showEditControls && setCellEdit({ kind: 'edit', slot })
                            }
                          >
                            <div className="font-semibold leading-tight">{slot.subject}</div>
                            <div className="text-[10px] opacity-70 mt-0.5 truncate">{slot.faculty}</div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px] opacity-70">{slot.room}</span>
                              <span className="text-[10px] font-semibold uppercase">{slot.type}</span>
                            </div>
                          </div>
                        ) : showEditControls ? (
                          <button
                            onClick={() =>
                              setCellEdit({ kind: 'new', day: d, startTime: start, endTime: end })
                            }
                            className="h-20 w-full rounded-lg border-2 border-dashed border-slate-200 bg-slate-50/40 hover:bg-brand-50 hover:border-brand-300 text-slate-400 hover:text-brand-700 flex items-center justify-center transition"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="h-20 rounded-lg bg-slate-50/60" />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mt-4 text-xs text-slate-500">
        {Object.entries(TYPE_COLORS).map(([k, cls]) => (
          <div key={k} className={`border ${cls} px-2.5 py-1 rounded-full`}>
            {k}
          </div>
        ))}
      </div>

      {cellEdit && (
        <CellEditModal
          state={cellEdit}
          facultyOptions={faculty.map((f) => f.name)}
          subjectOptions={yearSubjects}
          onClose={() => setCellEdit(null)}
          onSave={(data) => {
            if (cellEdit.kind === 'edit') {
              upsertSlot({ ...data, id: cellEdit.slot.id } as any)
            } else {
              upsertSlot(data)
            }
            setCellEdit(null)
          }}
          onDelete={() => {
            if (cellEdit.kind === 'edit') {
              deleteSlot(cellEdit.slot.id)
            }
            setCellEdit(null)
          }}
        />
      )}

      {timeRowEdit && (
        <TimeRowModal
          state={timeRowEdit}
          onClose={() => setTimeRowEdit(null)}
          onSave={(start, end) => {
            if (timeRowEdit.kind === 'edit') {
              updateTimeRow(timeRowEdit.startTime, timeRowEdit.endTime, start, end)
            } else {
              addEmptyTimeRow(start, end)
            }
            setTimeRowEdit(null)
          }}
          onDelete={() => {
            if (timeRowEdit.kind === 'edit') {
              if (
                confirm(
                  `Delete all classes in ${timeRowEdit.startTime} – ${timeRowEdit.endTime} for ${year}?`
                )
              ) {
                deleteTimeRow(timeRowEdit.startTime, timeRowEdit.endTime)
                setTimeRowEdit(null)
              }
            } else {
              setTimeRowEdit(null)
            }
          }}
        />
      )}
    </div>
  )
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function CellEditModal({
  state,
  facultyOptions,
  subjectOptions,
  onClose,
  onSave,
  onDelete,
}: {
  state: CellEditState
  facultyOptions: string[]
  subjectOptions: string[]
  onClose: () => void
  onSave: (data: {
    day: Day
    startTime: string
    endTime: string
    subject: string
    faculty: string
    room: string
    type: TimetableSlot['type']
  }) => void
  onDelete: () => void
}) {
  const initial =
    state.kind === 'edit'
      ? state.slot
      : ({
          day: state.day,
          startTime: state.startTime,
          endTime: state.endTime,
          subject: '',
          faculty: '',
          room: '',
          type: 'Lecture',
        } as TimetableSlot)

  const [day, setDay] = useState<Day>(initial.day as Day)
  const [startTime, setStartTime] = useState(initial.startTime)
  const [endTime, setEndTime] = useState(initial.endTime)
  const [subject, setSubject] = useState(initial.subject)
  const [facultyName, setFacultyName] = useState(initial.faculty)
  const [room, setRoom] = useState(initial.room)
  const [type, setType] = useState<TimetableSlot['type']>(initial.type)

  function save() {
    if (!subject.trim()) {
      alert('Subject is required')
      return
    }
    if (!startTime || !endTime) {
      alert('Start and end time are required')
      return
    }
    onSave({ day, startTime, endTime, subject: subject.trim(), faculty: facultyName, room, type })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={state.kind === 'edit' ? 'Edit Class' : 'Add Class'}
      size="md"
      footer={
        <>
          {state.kind === 'edit' && (
            <button className="btn-secondary !text-rose-600 mr-auto" onClick={onDelete}>
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          )}
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={save}>
            {state.kind === 'edit' ? 'Save Changes' : 'Add Class'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Day</label>
          <select className="input" value={day} onChange={(e) => setDay(e.target.value as Day)}>
            {DAYS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Type</label>
          <select
            className="input"
            value={type}
            onChange={(e) => setType(e.target.value as TimetableSlot['type'])}
          >
            {SLOT_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Start Time</label>
          <input
            className="input"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>
        <div>
          <label className="label">End Time</label>
          <input
            className="input"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
        <div className="col-span-2">
          <label className="label">Subject *</label>
          <input
            className="input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            list="timetable-subject-options"
            placeholder={
              subjectOptions.length
                ? subjectOptions.slice(0, 3).join(' · ')
                : 'Anatomy · Cardiology · Physiology …'
            }
          />
          <datalist id="timetable-subject-options">
            {subjectOptions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          {subjectOptions.length > 0 && (
            <p className="text-[11px] text-slate-500 mt-1">
              Recommended for this year: {subjectOptions.join(', ')}
            </p>
          )}
        </div>
        <div className="col-span-2">
          <label className="label">Faculty</label>
          <input
            className="input"
            value={facultyName}
            onChange={(e) => setFacultyName(e.target.value)}
            list="faculty-options"
            placeholder="Dr. Suresh Hanagavadi"
          />
          <datalist id="faculty-options">
            {facultyOptions.map((f) => <option key={f} value={f} />)}
          </datalist>
        </div>
        <div className="col-span-2">
          <label className="label">Room</label>
          <input
            className="input"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Lecture Hall 2 · Lab 3 · Ward A …"
          />
        </div>
      </div>
    </Modal>
  )
}

function TimeRowModal({
  state,
  onClose,
  onSave,
  onDelete,
}: {
  state: TimeRowEditState
  onClose: () => void
  onSave: (start: string, end: string) => void
  onDelete: () => void
}) {
  const [start, setStart] = useState(state.kind === 'edit' ? state.startTime : '08:30')
  const [end, setEnd] = useState(state.kind === 'edit' ? state.endTime : '09:30')

  function save() {
    if (!start || !end) {
      alert('Both times are required')
      return
    }
    if (start >= end) {
      alert('Start time must be before end time')
      return
    }
    onSave(start, end)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={state.kind === 'edit' ? 'Edit Time Row' : 'Add Time Row'}
      size="sm"
      footer={
        <>
          {state.kind === 'edit' && (
            <button className="btn-secondary !text-rose-600 mr-auto" onClick={onDelete}>
              <Trash2 className="w-4 h-4" /> Delete Row
            </button>
          )}
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={save}>
            {state.kind === 'edit' ? 'Save Times' : 'Add Row'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Start Time</label>
          <input
            className="input"
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div>
          <label className="label">End Time</label>
          <input
            className="input"
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
      </div>
      {state.kind === 'edit' && (
        <p className="mt-3 text-xs text-slate-500">
          Updating these times will move every class currently in this row to the new time.
        </p>
      )}
    </Modal>
  )
}
