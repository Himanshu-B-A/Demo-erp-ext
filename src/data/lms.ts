import type { LMSResource } from '@/types'

export type VideoSource =
  | { kind: 'youtube'; id: string; embedUrl: string; thumb: string }
  | { kind: 'vimeo'; id: string; embedUrl: string; thumb?: string }
  | { kind: 'file'; src: string; thumb?: string }
  | { kind: 'unknown'; src: string }

/**
 * Detect a playable video source from a user-supplied URL.
 * Works for full YouTube URLs, youtu.be short links, embed links,
 * Vimeo links, and direct .mp4 / .webm files.
 * Unlisted YouTube / Vimeo videos play through the standard embed URL.
 */
export function detectVideoSource(url: string): VideoSource {
  if (!url) return { kind: 'unknown', src: '' }
  const trimmed = url.trim()

  // YouTube patterns
  const yt =
    trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([\w-]{6,})/i) ||
    trimmed.match(/^https?:\/\/(?:www\.)?youtube\.com\/.*[?&]v=([\w-]{6,})/i)
  if (yt && yt[1]) {
    const id = yt[1]
    return {
      kind: 'youtube',
      id,
      embedUrl: `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`,
      thumb: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    }
  }

  // Vimeo
  const vimeo = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/i)
  if (vimeo && vimeo[1]) {
    return {
      kind: 'vimeo',
      id: vimeo[1],
      embedUrl: `https://player.vimeo.com/video/${vimeo[1]}`,
    }
  }

  // Direct video file
  if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(trimmed) || trimmed.startsWith('data:video/')) {
    return { kind: 'file', src: trimmed }
  }

  return { kind: 'unknown', src: trimmed }
}

export function nextLmsId(existing: LMSResource[]): string {
  let max = 0
  for (const r of existing) {
    const m = r.id.match(/(\d+)$/)
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  return `LMS${String(max + 1).padStart(3, '0')}`
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
