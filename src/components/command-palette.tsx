'use client'

import { useEffect, useState, useRef, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Task, Idea, Space } from '@/types/database'
import {
  Search, X, LayoutDashboard, Lightbulb, Zap, Settings,
  Network, FolderKanban, CheckSquare, Plus, ArrowRight, CornerDownLeft,
} from 'lucide-react'

type Result =
  | { kind: 'nav'; id: string; title: string; icon: React.ComponentType<{ size?: number }>; href: string }
  | { kind: 'space'; id: string; title: string; href: string }
  | { kind: 'task'; id: string; title: string; status: string; href: string }
  | { kind: 'idea'; id: string; title: string; href: string }
  | { kind: 'action'; id: string; title: string; icon: React.ComponentType<{ size?: number }>; action: () => void }

const NAV_ITEMS: Result[] = [
  { kind: 'nav', id: 'dash', title: 'Dashboard', icon: LayoutDashboard, href: '/' },
  { kind: 'nav', id: 'ideas', title: 'Ideas', icon: Lightbulb, href: '/ideas' },
  { kind: 'nav', id: 'graph', title: 'Idea Graph', icon: Network, href: '/graph' },
  { kind: 'nav', id: 'daily', title: 'Daily Focus', icon: Zap, href: '/daily' },
  { kind: 'nav', id: 'settings', title: 'Profile settings', icon: Settings, href: '/settings' },
]

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [spaces, setSpaces] = useState<Space[]>([])
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    if (!open) return
    setQuery('')
    setSelectedIdx(0)
    inputRef.current?.focus()

    Promise.all([
      supabase.from('tasks').select('id, title, status, space_id').order('updated_at', { ascending: false }).limit(50),
      supabase.from('ideas').select('id, title, tags, body, created_by, updated_at, created_at').order('updated_at', { ascending: false }).limit(50),
      supabase.from('spaces').select('id, name').order('created_at'),
    ]).then(([t, i, s]) => {
      if (t.data) setTasks(t.data as Task[])
      if (i.data) setIdeas(i.data as Idea[])
      if (s.data) setSpaces(s.data as Space[])
    })
  }, [open])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const all: Result[] = []

    // Actions first (only if query)
    if (q.length > 0) {
      if (q.startsWith('new task') || q.startsWith('add task') || q === 'nt') {
        all.push({
          kind: 'action',
          id: 'new-task',
          title: 'Create new task...',
          icon: Plus,
          action: () => { onClose(); router.push('/') },
        })
      }
      if (q.startsWith('new idea') || q.startsWith('add idea') || q === 'ni') {
        all.push({
          kind: 'action',
          id: 'new-idea',
          title: 'Create new idea...',
          icon: Plus,
          action: () => { onClose(); router.push('/ideas') },
        })
      }
    }

    // Nav matches
    const navMatches = NAV_ITEMS.filter(n => !q || n.title.toLowerCase().includes(q))
    all.push(...navMatches)

    // Spaces
    const spaceMatches = spaces.filter(s => !q || s.name.toLowerCase().includes(q))
    for (const s of spaceMatches) {
      all.push({ kind: 'space', id: s.id, title: s.name, href: `/spaces/${s.id}` })
    }

    // Tasks
    const taskMatches = tasks.filter(t => !q || t.title.toLowerCase().includes(q))
    for (const t of taskMatches.slice(0, 10)) {
      all.push({ kind: 'task', id: t.id, title: t.title, status: t.status, href: `/spaces/${t.space_id}` })
    }

    // Ideas
    const ideaMatches = ideas.filter(i => {
      if (!q) return true
      const hay = (i.title + ' ' + (i.body || '') + ' ' + (i.tags || []).join(' ')).toLowerCase()
      return hay.includes(q)
    })
    for (const i of ideaMatches.slice(0, 10)) {
      all.push({ kind: 'idea', id: i.id, title: i.title, href: `/ideas` })
    }

    return all
  }, [query, tasks, ideas, spaces])

  useEffect(() => {
    setSelectedIdx(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIdx(i => Math.min(i + 1, Math.max(0, results.length - 1)))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIdx(i => Math.max(0, i - 1))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const r = results[selectedIdx]
        if (!r) return
        executeResult(r)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, results, selectedIdx])

  function executeResult(r: Result) {
    if (r.kind === 'action') {
      r.action()
      return
    }
    onClose()
    router.push(r.href)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 backdrop-blur-sm pt-[15vh]" onClick={onClose}>
      <div
        className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl w-full max-w-xl mx-4 shadow-2xl shadow-black/60 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--color-border)]">
          <Search size={16} className="text-[var(--color-text-dim)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search tasks, ideas, spaces... or type 'new task'"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-[var(--color-text)] placeholder:text-[var(--color-text-dim)] !p-0"
          />
          <button onClick={onClose} className="text-[var(--color-text-dim)] hover:text-[var(--color-text)] text-xs">
            <X size={14} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="text-center text-[var(--color-text-dim)] text-sm py-8">
              No results. Try a different search.
            </div>
          ) : (
            renderGroupedResults(results, selectedIdx, executeResult)
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-[var(--color-border)] bg-[var(--color-bg)] text-[10px] text-[var(--color-text-dim)]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--color-surface)] rounded border border-[var(--color-border)] font-mono">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--color-surface)] rounded border border-[var(--color-border)] font-mono"><CornerDownLeft size={10} /></kbd>
              select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--color-surface)] rounded border border-[var(--color-border)] font-mono">esc</kbd>
              close
            </span>
          </div>
          <span>Akari HQ</span>
        </div>
      </div>
    </div>
  )
}

function renderGroupedResults(results: Result[], selectedIdx: number, exec: (r: Result) => void) {
  const groups: { label: string; items: { r: Result; idx: number }[] }[] = [
    { label: 'Actions', items: [] },
    { label: 'Navigate', items: [] },
    { label: 'Spaces', items: [] },
    { label: 'Tasks', items: [] },
    { label: 'Ideas', items: [] },
  ]

  results.forEach((r, idx) => {
    if (r.kind === 'action') groups[0].items.push({ r, idx })
    else if (r.kind === 'nav') groups[1].items.push({ r, idx })
    else if (r.kind === 'space') groups[2].items.push({ r, idx })
    else if (r.kind === 'task') groups[3].items.push({ r, idx })
    else if (r.kind === 'idea') groups[4].items.push({ r, idx })
  })

  return groups.filter(g => g.items.length > 0).map(g => (
    <div key={g.label} className="mb-2 last:mb-0">
      <div className="text-[9px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] px-3 py-1.5">
        {g.label}
      </div>
      {g.items.map(({ r, idx }) => (
        <button
          key={r.id}
          onClick={() => exec(r)}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition-colors ${
            selectedIdx === idx
              ? 'bg-[var(--color-accent-dim)] text-[var(--color-accent)]'
              : 'text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <ResultIcon r={r} selected={selectedIdx === idx} />
          <span className="flex-1 truncate">{r.title}</span>
          {r.kind === 'task' && (
            <span className="text-[10px] text-[var(--color-text-dim)] capitalize">{r.status.replace('_', ' ')}</span>
          )}
          {r.kind !== 'action' && (
            <ArrowRight size={12} className={`shrink-0 transition-opacity ${selectedIdx === idx ? 'opacity-100' : 'opacity-0'}`} />
          )}
        </button>
      ))}
    </div>
  ))
}

function ResultIcon({ r, selected }: { r: Result; selected: boolean }) {
  const color = selected ? 'currentColor' : 'var(--color-text-dim)'
  if (r.kind === 'nav' || r.kind === 'action') {
    const Icon = r.icon
    return <Icon size={16} />
  }
  if (r.kind === 'space') return <FolderKanban size={16} style={{ color }} />
  if (r.kind === 'task') return <CheckSquare size={16} style={{ color }} />
  if (r.kind === 'idea') return <Lightbulb size={16} style={{ color }} />
  return null
}
