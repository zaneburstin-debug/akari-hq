'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Task, TaskStatus } from '@/types/database'
import { STATUSES, STATUS_CONFIG } from '@/lib/utils'
import TaskCard from './task-card'
import TaskModal from './task-modal'
import { Plus } from 'lucide-react'

export default function KanbanBoard({ spaceId }: { spaceId: string }) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo')
  const [dragTask, setDragTask] = useState<Task | null>(null)
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null)

  const supabase = createClient()

  useEffect(() => {
    loadTasks()

    const channel = supabase
      .channel(`tasks-${spaceId}`)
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
      .order('position', { ascending: true })

    if (data) setTasks(data)
  }

  function getColumnTasks(status: TaskStatus) {
    return tasks.filter(t => t.status === status)
  }

  function handleAddTask(status: TaskStatus) {
    setEditTask(null)
    setDefaultStatus(status)
    setModalOpen(true)
  }

  function handleEditTask(task: Task) {
    setEditTask(task)
    setModalOpen(true)
  }

  async function handleDrop(e: React.DragEvent, targetStatus: TaskStatus) {
    e.preventDefault()
    setDragOverCol(null)
    if (!dragTask || dragTask.status === targetStatus) return

    await supabase
      .from('tasks')
      .update({ status: targetStatus })
      .eq('id', dragTask.id)

    setDragTask(null)
    loadTasks()
  }

  return (
    <>
      <div className="flex gap-5 overflow-x-auto pb-4">
        {STATUSES.map(status => {
          const config = STATUS_CONFIG[status]
          const columnTasks = getColumnTasks(status)
          const isOver = dragOverCol === status

          return (
            <div
              key={status}
              className={`w-[280px] shrink-0 transition-all duration-200 ${isOver ? 'scale-[1.02]' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOverCol(status) }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e, status)}
            >
              {/* Column header */}
              <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: config.color, boxShadow: `0 0 8px ${config.color}40` }} />
                  <span className="text-sm font-semibold text-[var(--color-text)]">{config.label}</span>
                  <span className="text-[10px] font-medium text-[var(--color-text-dim)] bg-[var(--color-surface)] px-2 py-0.5 rounded-full border border-[var(--color-border)]">
                    {columnTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => handleAddTask(status)}
                  className="w-6 h-6 flex items-center justify-center rounded-lg text-[var(--color-text-dim)] hover:text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)] transition-all"
                >
                  <Plus size={14} strokeWidth={2.5} />
                </button>
              </div>

              {/* Drop zone */}
              <div className={`space-y-3 min-h-[200px] rounded-xl p-2 transition-colors duration-200 ${isOver ? 'bg-[var(--color-accent-dim)] border border-dashed border-[var(--color-accent)]' : 'border border-transparent'}`}>
                {columnTasks.map(task => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => setDragTask(task)}
                    onDragEnd={() => { setDragTask(null); setDragOverCol(null) }}
                    className={`transition-opacity ${dragTask?.id === task.id ? 'opacity-40' : ''}`}
                  >
                    <TaskCard task={task} onClick={() => handleEditTask(task)} />
                  </div>
                ))}

                {columnTasks.length === 0 && !isOver && (
                  <button
                    onClick={() => handleAddTask(status)}
                    className="w-full py-8 border border-dashed border-[var(--color-border)] rounded-xl text-xs text-[var(--color-text-dim)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-all"
                  >
                    + Add task
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {modalOpen && (
        <TaskModal
          spaceId={spaceId}
          task={editTask}
          defaultStatus={defaultStatus}
          onClose={() => { setModalOpen(false); setEditTask(null) }}
          onSaved={loadTasks}
        />
      )}
    </>
  )
}
