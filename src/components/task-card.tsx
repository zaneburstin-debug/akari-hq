'use client'

import type { Task } from '@/types/database'
import { PRIORITY_CONFIG, getInitials } from '@/lib/utils'
import { MessageSquare, Calendar } from 'lucide-react'

export default function TaskCard({
  task,
  onClick,
}: {
  task: Task
  onClick: () => void
}) {
  const priority = PRIORITY_CONFIG[task.priority]

  return (
    <div
      onClick={onClick}
      className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-4 cursor-pointer hover:border-[var(--color-border-hover)] hover:shadow-[0_4px_24px_rgba(0,0,0,0.3)] hover:-translate-y-0.5 transition-all duration-200 group"
    >
      {/* Priority bar */}
      <div className="w-8 h-0.5 rounded-full mb-3 opacity-80" style={{ background: priority.color }} />

      {/* Title */}
      <h4 className="text-sm font-medium text-[var(--color-text)] leading-snug group-hover:text-white transition-colors">
        {task.title}
      </h4>

      {task.description && (
        <p className="text-xs text-[var(--color-text-dim)] mt-1.5 line-clamp-2">{task.description}</p>
      )}

      {/* Meta row */}
      <div className="flex items-center gap-3 mt-3.5 text-xs text-[var(--color-text-dim)]">
        {task.due_date && (
          <span className="flex items-center gap-1 bg-[var(--color-bg)] px-2 py-0.5 rounded-md">
            <Calendar size={10} />
            {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        )}
        {(task.comment_count ?? 0) > 0 && (
          <span className="flex items-center gap-1">
            <MessageSquare size={10} />
            {task.comment_count}
          </span>
        )}
        {task.assignee && (
          <div className="ml-auto w-6 h-6 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-[10px] font-bold ring-2 ring-[var(--color-surface)]" title={task.assignee.display_name || task.assignee.email}>
            {getInitials(task.assignee.display_name, task.assignee.email)}
          </div>
        )}
      </div>
    </div>
  )
}
