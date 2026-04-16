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
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STATUSES.map(status => {
          const config = STATUS_CONFIG[status]
          const columnTasks = getColumnTasks(status)

          return (
            <div
              key={status}
              className="w-72 shrink-0"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, status)}
            >
              {/* Column header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: config.color }} />
                  <span className="text-sm font-medium text-[var(--color-text-muted)]">{config.label}</span>
                  <span className="text-xs text-[var(--color-text-dim)] bg-[var(--color-bg)] px-1.5 py-0.5 rounded">
                    {columnTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => handleAddTask(status)}
                  className="text-[var(--color-text-dim)] hover:text-[var(--color-text)]"
                >
                  <Plus size={16} />
                </button>
              </div>

              {/* Cards */}
              <div className="space-y-2 min-h-[200px]">
                {columnTasks.map(task => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => setDragTask(task)}
                    onDragEnd={() => setDragTask(null)}
                  >
                    <TaskCard task={task} onClick={() => handleEditTask(task)} />
                  </div>
                ))}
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
