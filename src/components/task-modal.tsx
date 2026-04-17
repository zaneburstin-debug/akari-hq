'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Task, TaskStatus, TaskPriority, Profile } from '@/types/database'
import { STATUSES, PRIORITIES, STATUS_CONFIG, PRIORITY_CONFIG } from '@/lib/utils'
import { X } from 'lucide-react'
import Attachments from './attachments'
import CommentThread from './comment-thread'

interface TaskModalProps {
  spaceId: string
  task?: Task | null
  defaultStatus?: TaskStatus
  onClose: () => void
  onSaved: () => void
}

export default function TaskModal({ spaceId, task, defaultStatus, onClose, onSaved }: TaskModalProps) {
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [status, setStatus] = useState<TaskStatus>(task?.status || defaultStatus || 'todo')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority || 'medium')
  const [assigneeId, setAssigneeId] = useState(task?.assignee_id || '')
  const [dueDate, setDueDate] = useState(task?.due_date || '')
  const [members, setMembers] = useState<Profile[]>([])
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    supabase.from('profiles').select('*').then(({ data }) => {
      if (data) setMembers(data)
    })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const payload = {
      space_id: spaceId,
      title: title.trim(),
      description: description.trim() || null,
      status,
      priority,
      assignee_id: assigneeId || null,
      due_date: dueDate || null,
    }

    if (task) {
      await supabase.from('tasks').update(payload).eq('id', task.id)
    } else {
      const { data: maxPos } = await supabase
        .from('tasks')
        .select('position')
        .eq('space_id', spaceId)
        .eq('status', status)
        .order('position', { ascending: false })
        .limit(1)
        .single()

      await supabase.from('tasks').insert({
        ...payload,
        position: (maxPos?.position ?? 0) + 1,
        created_by: user.id,
      })
    }

    setSaving(false)
    onSaved()
    onClose()
  }

  async function handleDelete() {
    if (!task) return
    if (!confirm('Delete this task?')) return
    await supabase.from('tasks').delete().eq('id', task.id)
    onSaved()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md animate-fade-in" onClick={onClose}>
      <div
        className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl w-full max-w-2xl mx-4 p-7 shadow-2xl shadow-black/50 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold">{task ? 'Edit Task' : 'New Task'}</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--color-text-dim)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] transition-all">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Title</label>
            <input
              type="text"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full text-base !rounded-xl !py-3"
              autoFocus
            />
          </div>

          <div>
            <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Description</label>
            <textarea
              placeholder="Add details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[80px] resize-y !rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className="w-full !rounded-xl">
                {STATUSES.map(s => (
                  <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="w-full !rounded-xl">
                {PRIORITIES.map(p => (
                  <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Assignee</label>
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="w-full !rounded-xl">
                <option value="">Unassigned</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.display_name || m.email}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Due date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full !rounded-xl"
              />
            </div>
          </div>

          {task && (
            <>
              <div className="pt-4 border-t border-[var(--color-border)]">
                <Attachments taskId={task.id} />
              </div>
              <div className="pt-4 border-t border-[var(--color-border)]">
                <CommentThread taskId={task.id} />
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)]">
            {task ? (
              <button
                type="button"
                onClick={handleDelete}
                className="text-sm text-[var(--color-accent)] hover:underline"
              >
                Delete
              </button>
            ) : <span />}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="px-5 py-2.5 text-sm font-semibold bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white rounded-xl disabled:opacity-50 hover:shadow-[0_0_20px_rgba(230,57,70,0.3)] transition-all"
              >
                {saving ? 'Saving...' : task ? 'Update' : 'Create task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
