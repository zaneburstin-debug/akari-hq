'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Attachment, AttachmentKind } from '@/types/database'
import { Paperclip, Link as LinkIcon, FileText, X, Upload, ExternalLink, Image as ImageIcon, Video, File, Eye, EyeOff } from 'lucide-react'

interface AttachmentsProps {
  taskId?: string
  ideaId?: string
  spaceId?: string
  compact?: boolean
}

function detectKind(url: string): AttachmentKind {
  const u = url.toLowerCase()
  if (u.includes('docs.google.com') || u.includes('drive.google.com') || u.includes('sheets.google.com') || u.includes('slides.google.com')) return 'google_doc'
  if (u.includes('notion.so') || u.includes('notion.site')) return 'notion'
  if (u.includes('figma.com')) return 'figma'
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube'
  return 'link'
}

// Try to extract a meaningful title from Google Docs URL patterns
function deriveGoogleTitle(url: string): string | null {
  // Google Docs: /document/d/ID/edit → Google Doc
  // Google Sheets: /spreadsheets/d/ID/edit → Google Sheet
  // Google Slides: /presentation/d/ID/edit → Google Slides
  if (/\/spreadsheets\//.test(url)) return 'Google Sheet'
  if (/\/presentation\//.test(url)) return 'Google Slides'
  if (/\/document\//.test(url)) return 'Google Doc'
  if (/\/drive\//.test(url)) return 'Google Drive'
  return null
}

// Convert a Google Docs URL into its /preview variant (embeddable in iframe)
function toPreviewUrl(url: string, kind: AttachmentKind): string | null {
  if (kind === 'google_doc') {
    // Replace /edit with /preview, strip hash/query
    const cleaned = url.replace(/\/edit.*$/, '/preview').replace(/\?.*$/, '').replace(/#.*$/, '')
    if (!cleaned.endsWith('/preview')) {
      // URL might not have /edit — force preview
      return cleaned.replace(/\/$/, '') + '/preview'
    }
    return cleaned
  }
  if (kind === 'youtube') {
    // https://www.youtube.com/watch?v=ID → https://www.youtube.com/embed/ID
    const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?#]+)/)
    if (m) return `https://www.youtube.com/embed/${m[1]}`
    return null
  }
  if (kind === 'figma') {
    return `https://www.figma.com/embed?embed_host=akari&url=${encodeURIComponent(url)}`
  }
  return null
}

function kindIcon(kind: AttachmentKind) {
  switch (kind) {
    case 'google_doc': return <FileText size={14} className="text-blue-400" />
    case 'notion': return <FileText size={14} className="text-white" />
    case 'figma': return <ImageIcon size={14} className="text-purple-400" />
    case 'youtube': return <Video size={14} className="text-red-500" />
    case 'file': return <File size={14} className="text-[var(--color-text-muted)]" />
    default: return <LinkIcon size={14} className="text-[var(--color-text-muted)]" />
  }
}

function kindLabel(kind: AttachmentKind, url?: string): string {
  if (kind === 'google_doc' && url) {
    return deriveGoogleTitle(url) || 'Google Doc'
  }
  switch (kind) {
    case 'google_doc': return 'Google Doc'
    case 'notion': return 'Notion'
    case 'figma': return 'Figma'
    case 'youtube': return 'YouTube'
    case 'file': return 'File'
    default: return 'Link'
  }
}

export default function Attachments({ taskId, ideaId, spaceId, compact }: AttachmentsProps) {
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkTitle, setLinkTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const supabase = createClient()

  useEffect(() => {
    loadAttachments()

    const filter = taskId
      ? `task_id=eq.${taskId}`
      : ideaId
      ? `idea_id=eq.${ideaId}`
      : `space_id=eq.${spaceId}`

    const channel = supabase
      .channel(`attachments-${taskId || ideaId || spaceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attachments', filter }, () => {
        loadAttachments()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [taskId, ideaId, spaceId])

  async function loadAttachments() {
    let q = supabase.from('attachments').select('*, uploader:profiles!attachments_uploaded_by_fkey(*)').order('created_at', { ascending: false })
    if (taskId) q = q.eq('task_id', taskId)
    else if (ideaId) q = q.eq('idea_id', ideaId)
    else if (spaceId) q = q.eq('space_id', spaceId)

    const { data } = await q
    if (data) setAttachments(data)
  }

  async function addLink(e: React.FormEvent) {
    e.preventDefault()
    if (!linkUrl.trim()) return

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const url = linkUrl.trim()
    const kind = detectKind(url)
    const title = linkTitle.trim() || deriveGoogleTitle(url) || kindLabel(kind)

    await supabase.from('attachments').insert({
      task_id: taskId || null,
      idea_id: ideaId || null,
      space_id: spaceId || null,
      title,
      url,
      kind,
      uploaded_by: user.id,
    })

    setLinkUrl('')
    setLinkTitle('')
    setShowAdd(false)
  }

  async function uploadFile(file: globalThis.File) {
    setUploading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setUploading(false); return }

    const ext = file.name.split('.').pop() || 'bin'
    const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('attachments')
      .upload(path, file, { contentType: file.type })

    if (uploadError) {
      alert('Upload failed: ' + uploadError.message)
      setUploading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage.from('attachments').getPublicUrl(path)

    await supabase.from('attachments').insert({
      task_id: taskId || null,
      idea_id: ideaId || null,
      space_id: spaceId || null,
      title: file.name,
      url: publicUrl,
      kind: 'file',
      file_path: path,
      mime_type: file.type,
      size_bytes: file.size,
      uploaded_by: user.id,
    })

    setUploading(false)
  }

  async function deleteAttachment(att: Attachment) {
    if (!confirm('Remove this attachment?')) return

    if (att.file_path) {
      await supabase.storage.from('attachments').remove([att.file_path])
    }
    await supabase.from('attachments').delete().eq('id', att.id)
  }

  function formatSize(bytes: number | null): string {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes}B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`
  }

  function canPreview(kind: AttachmentKind): boolean {
    return kind === 'google_doc' || kind === 'youtube' || kind === 'figma'
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] flex items-center gap-2">
          <Paperclip size={12} />
          Attachments {attachments.length > 0 && `(${attachments.length})`}
        </h4>
        <div className="flex gap-1">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="text-xs px-2 py-1 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] transition-all disabled:opacity-50 flex items-center gap-1"
          >
            <Upload size={12} />
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="text-xs px-2 py-1 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] transition-all flex items-center gap-1"
          >
            <LinkIcon size={12} />
            Link
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) uploadFile(file)
          if (fileInputRef.current) fileInputRef.current.value = ''
        }}
      />

      {showAdd && (
        <form onSubmit={addLink} className="space-y-2 animate-fade-in bg-[var(--color-bg)] p-3 rounded-xl border border-[var(--color-border)]">
          <input
            type="url"
            placeholder="Paste Google Doc, Sheet, Slide, Notion, Figma, YouTube, or any URL..."
            value={linkUrl}
            onChange={(e) => {
              setLinkUrl(e.target.value)
              // Auto-populate title if user pastes a Google URL
              if (!linkTitle && e.target.value) {
                const t = deriveGoogleTitle(e.target.value)
                if (t) setLinkTitle(t)
              }
            }}
            className="w-full text-sm !py-2 !rounded-lg"
            autoFocus
          />
          <input
            type="text"
            placeholder="Title (optional — auto-filled for Google)"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            className="w-full text-sm !py-2 !rounded-lg"
          />
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setShowAdd(false)} className="text-xs px-3 py-1.5 text-[var(--color-text-muted)]">Cancel</button>
            <button type="submit" disabled={!linkUrl.trim()} className="text-xs px-3 py-1.5 bg-[var(--color-accent)] text-white rounded-lg font-medium disabled:opacity-50">Add</button>
          </div>
          <p className="text-[10px] text-[var(--color-text-dim)]">
            Tip: for Google Docs to preview inline, set share permission to &ldquo;Anyone with link can view&rdquo;.
          </p>
        </form>
      )}

      <div className="space-y-1.5">
        {attachments.map(att => {
          const isExpanded = expandedId === att.id
          const previewable = canPreview(att.kind)
          const previewUrl = previewable ? toPreviewUrl(att.url, att.kind) : null

          return (
            <div key={att.id} className="group">
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-[var(--color-border-hover)] transition-all">
                {kindIcon(att.kind)}
                <a
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-0"
                >
                  <div className="text-xs font-medium text-[var(--color-text)] truncate hover:text-[var(--color-accent)] transition-colors">{att.title}</div>
                  <div className="text-[10px] text-[var(--color-text-dim)] flex items-center gap-1.5">
                    <span>{kindLabel(att.kind, att.url)}</span>
                    {att.size_bytes && <><span>&middot;</span><span>{formatSize(att.size_bytes)}</span></>}
                  </div>
                </a>
                {previewable && previewUrl && (
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : att.id)}
                    className="text-[var(--color-text-dim)] hover:text-[var(--color-text)] transition-all p-1"
                    title={isExpanded ? 'Hide preview' : 'Preview inline'}
                  >
                    {isExpanded ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                )}
                <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-dim)] hover:text-[var(--color-text)] transition-all p-1" title="Open in new tab">
                  <ExternalLink size={12} />
                </a>
                <button
                  onClick={() => deleteAttachment(att)}
                  className="opacity-0 group-hover:opacity-100 text-[var(--color-text-dim)] hover:text-[var(--color-accent)] transition-all p-1"
                  title="Remove"
                >
                  <X size={12} />
                </button>
              </div>

              {/* Inline preview */}
              {isExpanded && previewUrl && (
                <div className="mt-2 rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-bg)] animate-fade-in">
                  <iframe
                    src={previewUrl}
                    className="w-full h-[520px] border-0"
                    sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-presentation"
                    loading="lazy"
                    title={att.title}
                  />
                </div>
              )}
            </div>
          )
        })}

        {attachments.length === 0 && !showAdd && !compact && (
          <p className="text-xs text-[var(--color-text-dim)] py-2">No attachments yet. Click <span className="text-[var(--color-text-muted)]">Link</span> to paste a Google Doc or any URL.</p>
        )}
      </div>
    </div>
  )
}
