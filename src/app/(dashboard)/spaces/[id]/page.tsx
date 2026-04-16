'use client'

import { useState, useEffect, use } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Space } from '@/types/database'
import KanbanBoard from '@/components/kanban-board'
import TaskList from '@/components/task-list'
import { LayoutGrid, List, Settings, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'

export default function SpacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [space, setSpace] = useState<Space | null>(null)
  const [view, setView] = useState<'board' | 'list'>('board')
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    supabase.from('spaces').select('*').eq('id', id).single().then(({ data }) => {
      if (data) {
        setSpace(data)
        setName(data.name)
      }
    })
  }, [id])

  async function saveName() {
    if (!name.trim() || !space) return
    await supabase.from('spaces').update({ name: name.trim() }).eq('id', space.id)
    setSpace({ ...space, name: name.trim() })
    setEditing(false)
  }

  async function deleteSpace() {
    if (!space) return
    if (!confirm(`Delete "${space.name}" and all its tasks?`)) return
    await supabase.from('tasks').delete().eq('space_id', space.id)
    await supabase.from('spaces').delete().eq('id', space.id)
    router.push('/')
  }

  if (!space) return <div className="text-[var(--color-text-dim)]">Loading...</div>

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {editing ? (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => e.key === 'Enter' && saveName()}
              className="text-2xl font-bold !bg-transparent !border-none !p-0"
              autoFocus
            />
          ) : (
            <h1
              className="text-2xl font-bold cursor-pointer hover:text-[var(--color-accent)]"
              onClick={() => setEditing(true)}
            >
              {space.name}
            </h1>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg overflow-hidden">
            <button
              onClick={() => setView('board')}
              className={cn(
                'px-3 py-1.5 text-sm flex items-center gap-1.5',
                view === 'board' ? 'bg-[var(--color-accent-dim)] text-[var(--color-accent)]' : 'text-[var(--color-text-muted)]'
              )}
            >
              <LayoutGrid size={14} /> Board
            </button>
            <button
              onClick={() => setView('list')}
              className={cn(
                'px-3 py-1.5 text-sm flex items-center gap-1.5',
                view === 'list' ? 'bg-[var(--color-accent-dim)] text-[var(--color-accent)]' : 'text-[var(--color-text-muted)]'
              )}
            >
              <List size={14} /> List
            </button>
          </div>
          <button
            onClick={deleteSpace}
            className="p-2 text-[var(--color-text-dim)] hover:text-[var(--color-accent)] rounded-lg"
            title="Delete space"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {view === 'board' ? <KanbanBoard spaceId={id} /> : <TaskList spaceId={id} />}
    </div>
  )
}
