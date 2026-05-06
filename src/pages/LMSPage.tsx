import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  PlayCircle,
  Upload,
  Search,
  Image as ImageIcon,
  Link as LinkIcon,
  FileText,
  Film,
  Eye,
  EyeOff,
  Shield,
  Download,
  Trash2,
  X,
  Plus,
  Youtube,
  Lock,
  Globe,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import StatCard from '@/components/StatCard'
import Modal from '@/components/Modal'
import { useData, setData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { detectVideoSource, fileToDataUrl, formatBytes, nextLmsId } from '@/data/lms'
import {
  canonicalStudentYear,
  departmentsMatch,
  getAllowedYearsForUser,
  getAllowedSubjectsForYear,
  getYearForDepartment,
  internshipLmsVisibleToStudent,
  isClinicalDepartment,
  isInternshipYear,
  isSubjectAllowedForYear,
  phaseLabelForYear,
  subjectBelongsToDepartment,
} from '@/data/academic'
import type { LMSResource, LMSResourceKind, LMSVisibility, YearLevel } from '@/types'

const KIND_META: Record<
  LMSResourceKind,
  { label: string; color: string; icon: typeof Film }
> = {
  video: { label: 'Video', color: 'bg-rose-100 text-rose-700 border-rose-200', icon: Film },
  image: { label: 'Image', color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: ImageIcon },
  link: { label: 'Link', color: 'bg-sky-100 text-sky-700 border-sky-200', icon: LinkIcon },
  note: { label: 'Note', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: FileText },
}

const VISIBILITY_META: Record<
  LMSVisibility,
  { label: string; icon: typeof Eye; color: string; hint: string }
> = {
  public: {
    label: 'Public',
    icon: Globe,
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    hint: 'Anyone in the college can view',
  },
  unlisted: {
    label: 'Unlisted',
    icon: EyeOff,
    color: 'text-slate-700 bg-slate-100 border-slate-200',
    hint: 'Only people with the link/card can view',
  },
  restricted: {
    label: 'Restricted',
    icon: Lock,
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    hint: 'Visible to staff / selected years only',
  },
}

export default function LMSPage() {
  const { user } = useAuth()
  const lms = useData((d) => d.lms || [])
  const departments = useData((d) => d.departments)
  const allYears = useData((d) => d.years)
  const me = useData((d) =>
    user?.linkedId && (user.role === 'student' || user.role === 'parent')
      ? d.students.find((st) => st.id === user.linkedId)
      : undefined
  )

  // Upload permissions: admin / principal / HOD / faculty can upload. Students
  // are view-only. Parents are not routed to LMS (see sidebar + guard below).
  const canUpload =
    user?.role === 'admin' ||
    user?.role === 'principal' ||
    user?.role === 'hod' ||
    user?.role === 'faculty'

  // Year scope: staff from getAllowedYearsForUser; students/parents only their cohort (not full `allYears`).
  const allowedYears = useMemo<YearLevel[]>(() => {
    if (user?.role === 'student' || user?.role === 'parent') {
      if (!me?.year) return []
      const y = canonicalStudentYear(me.year)
      return y ? [y] : []
    }
    const a = getAllowedYearsForUser(user?.role, user?.department)
    return a.length ? a : allYears
  }, [user?.role, user?.department, allYears, me?.year])

  const isYearLocked = allowedYears.length > 0 && allowedYears.length < allYears.length

  const [search, setSearch] = useState('')
  const [kindFilter, setKindFilter] = useState<'all' | LMSResourceKind>('all')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [yearFilter, setYearFilter] = useState<'All' | YearLevel>('All')

  useEffect(() => {
    if (allowedYears.length === 1) setYearFilter(allowedYears[0]!)
  }, [allowedYears])
  const [uploadOpen, setUploadOpen] = useState(false)
  const [viewing, setViewing] = useState<LMSResource | null>(null)

  const subjects = useMemo(() => {
    const set = new Set<string>()
    const viewerYear =
      (user?.role === 'student' || user?.role === 'parent') && me?.year ? me.year : null
    lms.forEach((r) => {
      if (!r.subject) return
      if (viewerYear) {
        if (isSubjectAllowedForYear(r.subject, viewerYear)) set.add(r.subject)
      } else {
        set.add(r.subject)
      }
    })
    return ['All', ...Array.from(set).sort()]
  }, [lms, user?.role, me?.year])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return lms
      .filter((r) => {
        // HOD / faculty: strict department + subject isolation (no cross-department LMS).
        if (user?.role === 'faculty' || user?.role === 'hod') {
          const ud = user.department
          if (!ud) return true
          if (r.department && !departmentsMatch(r.department, ud)) return false
          if (r.subject && !subjectBelongsToDepartment(r.subject, ud)) return false
          if (!r.department && !r.subject) return false
          if (r.year && r.year !== 'All' && !allowedYears.includes(r.year as YearLevel)) return false
          return true
        }
        return true
      })
      .filter((r) => {
        // Students / parents: phase-aligned content; internship = rotation department only.
        if (user?.role !== 'student' && user?.role !== 'parent') return true
        if (!me?.year) return false
        const y = canonicalStudentYear(me.year)
        if (isInternshipYear(me.year)) {
          return internshipLmsVisibleToStudent(r.department, r.subject, me?.department)
        }
        if (r.year && r.year !== 'All') {
          return canonicalStudentYear(r.year as YearLevel) === y
        }
        if (r.year === 'All' || !r.year) {
          if (r.subject) return isSubjectAllowedForYear(r.subject, y)
          if (r.department) {
            const dy = getYearForDepartment(r.department)
            return !dy || canonicalStudentYear(dy) === y
          }
          return false
        }
        return false
      })
      .filter((r) => {
        if (user?.role === 'student' || user?.role === 'parent') {
          if (r.visibility === 'restricted') {
            // Students still see their-year restricted notes; others hidden
            if (r.year && r.year !== 'All') return true
            return true
          }
        }
        return true
      })
      .filter((r) => (kindFilter === 'all' ? true : r.kind === kindFilter))
      .filter((r) => (subjectFilter === 'All' ? true : r.subject === subjectFilter))
      .filter((r) => (yearFilter === 'All' ? true : r.year === yearFilter || r.year === 'All'))
      .filter((r) => {
        if (!q) return true
        return (
          r.title.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q) ||
          r.tags?.some((t) => t.toLowerCase().includes(q)) ||
          r.subject?.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1))
  }, [
    lms,
    kindFilter,
    subjectFilter,
    yearFilter,
    search,
    user?.role,
    user?.id,
    user?.name,
    allowedYears,
    me?.year,
    me?.department,
  ])

  const stats = useMemo(
    () => ({
      total: lms.length,
      videos: lms.filter((r) => r.kind === 'video').length,
      images: lms.filter((r) => r.kind === 'image').length,
      totalViews: lms.reduce((a, r) => a + (r.views || 0), 0),
    }),
    [lms]
  )

  function handleDelete(id: string) {
    if (!confirm('Delete this resource? This cannot be undone.')) return
    setData((d) => {
      d.lms = (d.lms || []).filter((r) => r.id !== id)
    })
  }

  function handleOpen(resource: LMSResource) {
    setViewing(resource)
    setData((d) => {
      const r = (d.lms || []).find((x) => x.id === resource.id)
      if (r) r.views = (r.views || 0) + 1
    })
  }

  if (user?.role === 'parent') {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div>
      <PageHeader
        title="Learning Management"
        subtitle={
          user?.role === 'faculty' || user?.role === 'hod'
            ? `${user?.department ?? 'Your department'} — videos, notes & references (department-scoped)`
            : 'Videos, notes, slides & curated references — plays right inside the ERP'
        }
        icon={PlayCircle}
        actions={
          canUpload ? (
            <button className="btn-primary" onClick={() => setUploadOpen(true)}>
              <Upload className="w-4 h-4" />
              Upload Content
            </button>
          ) : (
            <div className="badge-slate text-xs">
              <Shield className="w-3.5 h-3.5" />
              View only — content uploaded by Admin, Principal, HOD or Faculty
            </div>
          )
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Resources" value={stats.total} icon={PlayCircle} tone="brand" />
        <StatCard label="Videos" value={stats.videos} icon={Film} tone="rose" />
        <StatCard label="Images & Slides" value={stats.images} icon={ImageIcon} tone="indigo" />
        <StatCard label="Total Views" value={stats.totalViews} icon={Eye} tone="emerald" />
      </div>

      <div className="card p-4 mb-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search title, subject, tag…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'video', 'image', 'link', 'note'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKindFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  kindFilter === k
                    ? 'bg-brand-700 text-white border-brand-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {k === 'all' ? 'All types' : KIND_META[k].label}
              </button>
            ))}
          </div>
          <select
            className="input lg:w-48"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            className="input lg:w-40"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value as 'All' | YearLevel)}
            disabled={allowedYears.length === 1}
          >
            {allowedYears.length !== 1 && <option value="All">All phases</option>}
            {allowedYears.map((y) => (
              <option key={y} value={y}>
                {phaseLabelForYear(y)}
              </option>
            ))}
          </select>
          {isYearLocked && (
            <span className="badge-slate text-[11px]">
              <Lock className="w-3 h-3" />
              {allowedYears.length === 1
                ? `Locked to ${phaseLabelForYear(allowedYears[0]!)}`
                : 'Phase-restricted'}
            </span>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <PlayCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="font-semibold text-slate-700">No resources yet</h3>
          <p className="text-sm text-slate-500">
            {canUpload
              ? 'Upload your first video, image or reference link to get started.'
              : 'Teaching content will appear here once uploaded by the Admin or Principal.'}
          </p>
          {canUpload && (
            <button className="btn-primary mt-4" onClick={() => setUploadOpen(true)}>
              <Plus className="w-4 h-4" />
              Upload
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((r) => (
            <ResourceCard
              key={r.id}
              resource={r}
              canDelete={canUpload}
              onOpen={() => handleOpen(r)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </div>
      )}

      {uploadOpen && (
        <UploadModal
          open={uploadOpen}
          onClose={() => setUploadOpen(false)}
          existing={lms}
          departments={departments}
          years={allowedYears}
          uploaderId={user?.id || 'U-admin'}
          uploaderName={user?.name || 'Administrator'}
        />
      )}

      {viewing && <ViewerModal resource={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}

function ResourceCard({
  resource,
  onOpen,
  onDelete,
  canDelete,
}: {
  resource: LMSResource
  onOpen: () => void
  onDelete: () => void
  canDelete: boolean
}) {
  const meta = KIND_META[resource.kind]
  const vis = VISIBILITY_META[resource.visibility]
  const Icon = meta.icon
  const VisIcon = vis.icon

  const thumb = useMemo(() => {
    if (resource.thumbnail) return resource.thumbnail
    if (resource.kind === 'image') return resource.imageData || ''
    if (resource.kind === 'video' && resource.url) {
      const v = detectVideoSource(resource.url)
      if (v.kind === 'youtube') return v.thumb
    }
    return ''
  }, [resource])

  return (
    <div className="card overflow-hidden flex flex-col hover:shadow-lg transition group">
      <button
        onClick={onOpen}
        className="relative aspect-video bg-gradient-to-br from-slate-900 to-slate-700 overflow-hidden text-left"
      >
        {thumb ? (
          <img
            src={thumb}
            alt={resource.title}
            className="w-full h-full object-cover group-hover:scale-105 transition"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Icon className="w-12 h-12 text-white/70" />
          </div>
        )}
        {resource.kind === 'video' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition">
            <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
              <PlayCircle className="w-8 h-8 text-brand-700" />
            </div>
          </div>
        )}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.color}`}>
            <Icon className="w-3 h-3 inline mr-1" />
            {meta.label}
          </span>
        </div>
        <div
          className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${vis.color}`}
          title={vis.hint}
        >
          <VisIcon className="w-3 h-3 inline mr-1" />
          {vis.label}
        </div>
      </button>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-slate-800 line-clamp-2 min-h-[2.5rem]">{resource.title}</h3>
        {resource.description && (
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{resource.description}</p>
        )}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {resource.subject && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              {resource.subject}
            </span>
          )}
          {resource.year && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-brand-50 text-brand-700">
              {resource.year === 'All' ? 'All phases' : phaseLabelForYear(resource.year as YearLevel)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-3 pt-3 border-t border-slate-100">
          <div>
            <Eye className="w-3 h-3 inline mr-1" />
            {resource.views || 0} views
          </div>
          <div className="truncate max-w-[60%] text-right">{resource.uploadedByName}</div>
        </div>
        <div className="flex items-center gap-2 mt-3">
          <button onClick={onOpen} className="btn-primary flex-1 !py-1.5 text-xs">
            {resource.kind === 'video' ? (
              <>
                <PlayCircle className="w-3.5 h-3.5" /> Play
              </>
            ) : resource.kind === 'image' ? (
              <>
                <Eye className="w-3.5 h-3.5" /> View
              </>
            ) : resource.kind === 'link' ? (
              <>
                <LinkIcon className="w-3.5 h-3.5" /> Open
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5" /> Read
              </>
            )}
          </button>
          {canDelete && (
            <button
              onClick={onDelete}
              className="btn-ghost !p-1.5 text-red-500 hover:bg-red-50"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function ViewerModal({ resource, onClose }: { resource: LMSResource; onClose: () => void }) {
  const video = useMemo(
    () => (resource.kind === 'video' && resource.url ? detectVideoSource(resource.url) : null),
    [resource]
  )
  const vis = VISIBILITY_META[resource.visibility]
  const VisIcon = vis.icon

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-card w-full max-w-5xl max-h-[95vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="font-semibold truncate">{resource.title}</h3>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
              <span>{resource.uploadedByName}</span>
              <span>·</span>
              <span>{resource.uploadedAt}</span>
              {resource.subject && (
                <>
                  <span>·</span>
                  <span>{resource.subject}</span>
                </>
              )}
              <span className={`badge ${vis.color}`}>
                <VisIcon className="w-3 h-3" />
                {vis.label}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto bg-slate-50">
          {resource.kind === 'video' && video && (
            <div className="aspect-video bg-black">
              {video.kind === 'youtube' ? (
                <iframe
                  src={video.embedUrl}
                  title={resource.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : video.kind === 'vimeo' ? (
                <iframe
                  src={video.embedUrl}
                  title={resource.title}
                  className="w-full h-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              ) : video.kind === 'file' ? (
                <video src={video.src} controls autoPlay className="w-full h-full" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white p-6 text-center">
                  <Youtube className="w-10 h-10 mb-2 opacity-70" />
                  <p className="text-sm">
                    This URL couldn't be embedded directly. Opening externally…
                  </p>
                  <a
                    href={video.src}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary mt-3"
                  >
                    Open link
                  </a>
                </div>
              )}
            </div>
          )}
          {resource.kind === 'image' && resource.imageData && (
            <div className="flex items-center justify-center p-4">
              <img
                src={resource.imageData}
                alt={resource.title}
                className="max-h-[70vh] rounded-lg shadow-lg object-contain"
              />
            </div>
          )}
          {resource.kind === 'link' && resource.url && (
            <div className="p-6">
              <div className="card p-6 max-w-2xl mx-auto text-center">
                <LinkIcon className="w-10 h-10 text-brand-700 mx-auto mb-3" />
                <h4 className="font-semibold mb-1">External reference</h4>
                <p className="text-sm text-slate-500 mb-4 break-all">{resource.url}</p>
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                >
                  <LinkIcon className="w-4 h-4" /> Open link in new tab
                </a>
              </div>
            </div>
          )}
          {resource.kind === 'note' && (
            <div className="p-6 max-w-3xl mx-auto">
              <div className="card p-6 whitespace-pre-wrap text-slate-700 leading-relaxed">
                {resource.body}
              </div>
            </div>
          )}
          {resource.description && resource.kind !== 'note' && (
            <div className="p-5 bg-white border-t border-slate-100">
              <h4 className="text-xs uppercase text-slate-400 font-semibold tracking-wide mb-2">
                About this resource
              </h4>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{resource.description}</p>
              {resource.tags && resource.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {resource.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        {resource.allowDownload && (resource.imageData || resource.url) && (
          <div className="px-5 py-3 border-t border-slate-100 flex justify-end">
            <a
              href={resource.imageData || resource.url}
              download={resource.title}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

function UploadModal({
  open,
  onClose,
  existing,
  departments,
  years,
  uploaderId,
  uploaderName,
}: {
  open: boolean
  onClose: () => void
  existing: LMSResource[]
  departments: string[]
  years: YearLevel[]
  uploaderId: string
  uploaderName: string
}) {
  const [kind, setKind] = useState<LMSResourceKind>('video')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [url, setUrl] = useState('')
  const [imageData, setImageData] = useState('')
  const [imageName, setImageName] = useState('')
  const [imageSize, setImageSize] = useState(0)
  const [body, setBody] = useState('')
  const [subject, setSubject] = useState('')
  const [year, setYear] = useState<YearLevel | 'All'>('All')
  const [department, setDepartment] = useState('')
  const [tags, setTags] = useState('')
  const [visibility, setVisibility] = useState<LMSVisibility>('unlisted')
  const [allowDownload, setAllowDownload] = useState(false)
  const [error, setError] = useState('')

  const phaseSubjectsForYear = year === 'All' ? null : getAllowedSubjectsForYear(year as YearLevel)
  const departmentOptions = useMemo(() => {
    if (year === 'All') return departments
    if (isInternshipYear(year as YearLevel)) {
      return departments.filter((d) => isClinicalDepartment(d))
    }
    const subs = phaseSubjectsForYear ?? []
    if (!subs.length) return departments
    return departments.filter((d) => subs.includes(d))
  }, [year, departments, phaseSubjectsForYear])

  const preview = useMemo(() => {
    if (kind === 'video' && url) return detectVideoSource(url)
    return null
  }, [kind, url])

  async function handleImageFile(file: File | null) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, WEBP, GIF).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image is larger than 5 MB. Please compress before uploading.')
      return
    }
    const data = await fileToDataUrl(file)
    setImageData(data)
    setImageName(file.name)
    setImageSize(file.size)
    setError('')
  }

  function handleSubmit() {
    if (!title.trim()) {
      setError('Title is required.')
      return
    }
    if (kind === 'video' && !url.trim()) {
      setError('Please paste a video link (YouTube / Vimeo / direct MP4).')
      return
    }
    if (kind === 'video') {
      const v = detectVideoSource(url)
      if (v.kind === 'unknown') {
        setError(
          "Couldn't recognise the video link. Paste a YouTube (watch/embed/youtu.be), Vimeo, or direct .mp4 link."
        )
        return
      }
    }
    if (kind === 'image' && !imageData && !url.trim()) {
      setError('Please upload an image file or paste an image URL.')
      return
    }
    if (kind === 'link' && !url.trim()) {
      setError('Please paste the link URL.')
      return
    }
    if (kind === 'note' && !body.trim()) {
      setError('Note body cannot be empty.')
      return
    }
    if (year !== 'All') {
      if (isInternshipYear(year as YearLevel)) {
        const dept = department.trim()
        if (dept && !isClinicalDepartment(dept)) {
          setError('For Internship (CRMI), choose a clinical posting department.')
          return
        }
      } else {
        const subs = getAllowedSubjectsForYear(year as YearLevel)
        const st = subject.trim()
        if (st && !subs.includes(st)) {
          setError(
            `Subject must be one of the ${phaseLabelForYear(year as YearLevel)} subjects: ${subs.join(', ')}.`
          )
          return
        }
        if (department && !subs.includes(department)) {
          setError(
            `Department must match ${phaseLabelForYear(year as YearLevel)} (same list as subjects).`
          )
          return
        }
      }
    }

    const resource: LMSResource = {
      id: nextLmsId(existing),
      title: title.trim(),
      description: description.trim() || undefined,
      kind,
      visibility,
      uploadedBy: uploaderId,
      uploadedByName: uploaderName,
      uploadedAt: new Date().toISOString().slice(0, 10),
      subject: subject.trim() || undefined,
      year: year || undefined,
      department: department || undefined,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      allowDownload: kind === 'image' || kind === 'link' ? allowDownload : undefined,
      views: 0,
    }
    if (kind === 'video' || kind === 'link') resource.url = url.trim()
    if (kind === 'image') {
      if (imageData) resource.imageData = imageData
      else if (url.trim()) resource.imageData = url.trim()
    }
    if (kind === 'note') resource.body = body

    setData((d) => {
      d.lms = [resource, ...(d.lms || [])]
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload Learning Resource"
      size="xl"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSubmit}>
            <Upload className="w-4 h-4" />
            Publish
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="label">Resource Type</label>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {(Object.keys(KIND_META) as LMSResourceKind[]).map((k) => {
              const m = KIND_META[k]
              const Icon = m.icon
              const active = kind === k
              return (
                <button
                  key={k}
                  onClick={() => setKind(k)}
                  type="button"
                  className={`p-3 rounded-lg border text-sm flex items-center gap-2 transition ${
                    active
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <div className="text-left">
                    <div className="font-semibold">{m.label}</div>
                    <div className="text-[10px] text-slate-500">
                      {k === 'video'
                        ? 'YouTube / Vimeo / MP4'
                        : k === 'image'
                        ? 'Slide, photo, chart'
                        : k === 'link'
                        ? 'External reference'
                        : 'Text / instructions'}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="label">Title *</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cardiac Cycle — full walkthrough"
            />
          </div>
          <div className="md:col-span-2">
            <label className="label">Description</label>
            <textarea
              className="input min-h-[80px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note about what this covers (optional)"
            />
          </div>
        </div>

        {kind === 'video' && (
          <div>
            <label className="label">Video URL *</label>
            <input
              className="input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... | youtu.be/... | vimeo.com/... | direct .mp4"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Unlisted YouTube / Vimeo videos are supported — paste the share link.
            </p>
            {preview && preview.kind === 'youtube' && (
              <div className="mt-3 aspect-video rounded-lg overflow-hidden border border-slate-200 bg-black">
                <iframe
                  src={preview.embedUrl}
                  className="w-full h-full"
                  title="preview"
                  allowFullScreen
                />
              </div>
            )}
            {preview && preview.kind === 'vimeo' && (
              <div className="mt-3 aspect-video rounded-lg overflow-hidden border border-slate-200 bg-black">
                <iframe
                  src={preview.embedUrl}
                  className="w-full h-full"
                  title="preview"
                  allowFullScreen
                />
              </div>
            )}
            {preview && preview.kind === 'file' && (
              <div className="mt-3 aspect-video rounded-lg overflow-hidden border border-slate-200 bg-black">
                <video src={preview.src} controls className="w-full h-full" />
              </div>
            )}
            {preview && preview.kind === 'unknown' && url && (
              <div className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                Couldn't detect provider. Must be YouTube, Vimeo or a direct video file URL.
              </div>
            )}
          </div>
        )}

        {kind === 'image' && (
          <div className="space-y-3">
            <div>
              <label className="label">Upload image file</label>
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-lg p-6 cursor-pointer hover:bg-slate-50">
                <Upload className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-600">
                  {imageName ? `${imageName} (${formatBytes(imageSize)})` : 'Click to choose an image (max 5 MB)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
            <div className="text-center text-xs text-slate-400">— or paste a hosted image URL —</div>
            <input
              className="input"
              placeholder="https://example.com/slide.jpg"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            {(imageData || url) && (
              <div className="mt-2 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 p-2 flex items-center justify-center">
                <img
                  src={imageData || url}
                  alt="preview"
                  className="max-h-64 object-contain"
                  onError={() => setError('Could not load image from that URL.')}
                />
              </div>
            )}
          </div>
        )}

        {kind === 'link' && (
          <div>
            <label className="label">Link URL *</label>
            <input
              className="input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
        )}

        {kind === 'note' && (
          <div>
            <label className="label">Note body *</label>
            <textarea
              className="input min-h-[160px]"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Paste or type instructions, reading material, FAQs…"
            />
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="label">Subject</label>
            {year === 'All' ? (
              <input
                className="input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Anatomy / Pharmacology…"
              />
            ) : (
              <select className="input" value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option value="">— Optional —</option>
                {getAllowedSubjectsForYear(year as YearLevel).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className="label">Target phase</label>
            <select
              className="input"
              value={year}
              onChange={(e) => {
                const v = e.target.value as YearLevel | 'All'
                setYear(v)
                if (v === 'All') return
                if (isInternshipYear(v)) {
                  if (department && !isClinicalDepartment(department)) setDepartment('')
                  return
                }
                const subs = getAllowedSubjectsForYear(v)
                if (subject && !subs.includes(subject)) setSubject('')
                if (department && !subs.includes(department)) setDepartment('')
              }}
            >
              <option value="All">All phases</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {phaseLabelForYear(y)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Department</label>
            <select
              className="input"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">— Any —</option>
              {departmentOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="label">Tags (comma separated)</label>
            <input
              className="input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="foundation, revision, ECG"
            />
          </div>
        </div>

        <div>
          <label className="label">Visibility</label>
          <div className="grid sm:grid-cols-3 gap-2">
            {(Object.keys(VISIBILITY_META) as LMSVisibility[]).map((v) => {
              const m = VISIBILITY_META[v]
              const Icon = m.icon
              const active = visibility === v
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVisibility(v)}
                  className={`p-3 rounded-lg border text-sm flex items-start gap-2 transition text-left ${
                    active
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 mt-0.5" />
                  <div>
                    <div className="font-semibold">{m.label}</div>
                    <div className="text-[10px] text-slate-500">{m.hint}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {(kind === 'image' || kind === 'link') && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={allowDownload}
              onChange={(e) => setAllowDownload(e.target.checked)}
            />
            Allow students to download this resource
          </label>
        )}

        {error && (
          <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">
            {error}
          </div>
        )}
      </div>
    </Modal>
  )
}
