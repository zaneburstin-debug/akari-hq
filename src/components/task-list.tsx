'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Task } from '@/types/database'
import { STATUS_CONFIG, PRIORITY_CONFIG, getInitials } from '@/lib/utils'
import TaskModal from './task-modal'
import { Plus, ArrowUpDown } from 'lucide-react'

type SortKey = 'title' | 'status' | 'priority' | 'due_date' | 'created_at'

export default function TaskList({ spaceId }: { spaceId: string }) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('created_at')
  const [sortAsc, setSortAsc] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    loadTasks()

    const channel = supabase
      .channel(`tasks-list-${spaceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `space_id=eq.${spaceId}` }, () => {
        loadTasks()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [spaceId])

  async function loadTasks() {
    const { data } = await supabase
      .from('tasks')
      .select('*, assignee:profiles!tasks_assignee_id_fkey(*)')
      .eq('space_id', spaceId)
      .order('created_at', { ascending: false })

    if (data) setTasks(data)
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(true)
    }
  }

  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 }
  const statusOrder = { todo: 0, in_progress: 1, in_review: 2, done: 3 }

  const sorted = [...tasks].sort((a, b) => {
    let cmp = 0
    switch (sortKey) {
      case 'title': cmp = a.title.localeCompare(b.title); break
      case 'priority': cmp = priorityOrder[a.priority] - priorityOrder[b.priority]; break
      case 'status': cmp = statusOrder[a.status] - statusOrder[b.status]; break
      case 'due_date': cmp = (a.due_date || 'z').localeCompare(b.due_date || 'z'); break
      case 'created_at': cmp = a.created_at.localeCompare(b.created_at); break
    }
    return sortAsc ? cmp : -cmp
  })

  const headerClass = "text-xs font-medium text-[var(--color-text-dim)] uppercase tracking-wider cursor-pointer hover:text-[var(--color-text-muted)] flex items-center gap-1"

  return (
    <>
      <div className="mb-4">
        <button
          onClick={() => { setEditTask(null); setModalOpen(true) }}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)] rounded-lg"
        >
          <Plus size={16} />
          Add task
        </button>
      </div>

      <div className="border border-[var(--color-border)] rounded-xl overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[1fr_100px_100px_100px_110px] gap-4 px-4 py-3 bg-[var(--color-surface)] border-b border-[var(--color-border)]">
          <button className={headerClass} onClick={() => handleSort('title')}>
            Title <ArrowUpDown size={12} />
          </button>
          <button className={headerClass} onClick={() => handleSort('status')}>
            Status <ArrowUpDown size={12} />
          </button>
          <button className={headerClass} onClick={() => handleSort('priority')}>
            Priority <ArrowUpDown size={12} />
          </button>
          <span className={headerClass}>Assignee</span>
          <button className={headerClass} onClick={() => handleSort('due_date')}>
            Due <ArrowUpDown size={12} />
          </button>
        </div>

        {/* Rows */}
        {sorted.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[var(--color-text-dim)]">
            No tasks yet
          </div>
        ) : (
          sorted.map(task => {
            const statusCfg = STATUS_CONFIG[task.status]
            const priorityCfg = PRIORITY_CONFIG[task.priority]
            return (
              <div
                key={task.id}
                onClick={() => { setEditTask(task); setModalOpen(true) }}
                className="grid grid-cols-[1fr_100px_100px_100px_110px] gap-4 px-4 py-3 border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
              >
                <span className="text-sm truncate">{task.title}</span>
                <span className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: statusCfg.color }} />
                  <span className="text-xs text-[var(--color-text-muted)]">{statusCfg.label}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: priorityCfg.color }} />
                  <span className="text-xs text-[var(--color-text-muted)]">{priorityCfg.label}</span>
                </span>
                <span>
                  {task.assignee && (
                    <div className="w-6 h-6 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-[10px] font-medium">
                      {getInitials(task.assignee.display_name, task.assignee.email)}
                    </div>
                  )}
                </span>
                <span className="text-xs text-[var(--color-text-dim)]">
                  {task.due_date
                    ? new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    : '—'}
                </span>
              </div>
            )
          })
        )}
      </div>

      {modalOpen && (
        <TaskModal
          spaceId={spaceId}
          task={editTask}
          onClose={() => { setModalOpen(false); setEditTask(null) }}
          onSaved={loadTasks}
        />
      )}
    </>
  )
}
