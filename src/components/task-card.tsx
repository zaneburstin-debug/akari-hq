'use client'

import type { Task } from '@/types/database'
import { PRIORITY_CONFIG, timeAgo, getInitials } from '@/lib/utils'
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
      className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-3.5 cursor-pointer hover:border-[var(--color-border-hover)] transition-colors group"
    >
      {/* Priority dot + title */}
      <div className="flex items-start gap-2">
        <div
          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
          style={{ background: priority.color }}
          title={priority.label}
        />
        <h4 className="text-sm font-medium text-[var(--color-text)] leading-snug">
          {task.title}
        </h4>
      </div>

      {/* Meta row */}
      <div className="flex items-center gap-3 mt-3 text-xs text-[var(--color-text-dim)]">
        {task.due_date && (
          <span className="flex items-center gap-1">
            <Calendar size={12} />
            {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        )}
        {(task.comment_count ?? 0) > 0 && (
          <span className="flex items-center gap-1">
            <MessageSquare size={12} />
            {task.comment_count}
          </span>
        )}
        <span className="ml-auto" title={task.assignee?.display_name || task.assignee?.email || ''}>
          {task.assignee && (
            <div className="w-5 h-5 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-[10px] font-medium">
              {getInitials(task.assignee.display_name, task.assignee.email)}
            </div>
          )}
        </span>
      </div>
    </div>
  )
}
