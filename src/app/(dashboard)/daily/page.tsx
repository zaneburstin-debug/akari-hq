'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Task, Profile } from '@/types/database'
import { PRIORITY_CONFIG, STATUS_CONFIG } from '@/lib/utils'
import { Zap, User, CheckCircle2 } from 'lucide-react'

interface DailyTask {
  task: Task
  reason: string
}

export default function DailyFocusPage() {
  const [members, setMembers] = useState<Profile[]>([])
  const [allTasks, setAllTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    Promise.all([
      supabase.from('profiles').select('*'),
      supabase
        .from('tasks')
        .select('*, assignee:profiles!tasks_assignee_id_fkey(*)')
        .neq('status', 'done')
        .order('created_at', { ascending: true }),
    ]).then(([profileRes, taskRes]) => {
      if (profileRes.data) setMembers(profileRes.data)
      if (taskRes.data) setAllTasks(taskRes.data)
      setLoading(false)
    })
  }, [])

  function getDailyTasks(memberId: string, memberName: string): DailyTask[] {
    const memberTasks = allTasks.filter(t => t.assignee_id === memberId)
    const unassigned = allTasks.filter(t => !t.assignee_id)
    const results: DailyTask[] = []

    // 1. Urgent/high priority tasks first
    const urgent = memberTasks.filter(t => t.priority === 'urgent' || t.priority === 'high')
    for (const task of urgent.slice(0, 2)) {
      results.push({ task, reason: `${PRIORITY_CONFIG[task.priority].label} priority — needs attention today` })
    }

    // 2. Overdue tasks
    const overdue = memberTasks.filter(t => t.due_date && new Date(t.due_date) < new Date())
    for (const task of overdue) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: 'Overdue — clear this off the board' })
      }
    }

    // 3. In-progress tasks (finish what you started)
    const inProgress = memberTasks.filter(t => t.status === 'in_progress')
    for (const task of inProgress) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: 'Already in progress — momentum matters' })
      }
    }

    // 4. Due soon
    const dueSoon = memberTasks.filter(t => {
      if (!t.due_date) return false
      const diff = new Date(t.due_date).getTime() - Date.now()
      return diff > 0 && diff < 3 * 24 * 60 * 60 * 1000 // within 3 days
    })
    for (const task of dueSoon) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: 'Due soon — get ahead of it' })
      }
    }

    // 5. Fill remaining with unassigned or todo tasks
    const todo = [...unassigned, ...memberTasks.filter(t => t.status === 'todo')]
    for (const task of todo) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: task.assignee_id ? 'Next up in your queue' : 'Unassigned — grab it' })
      }
    }

    return results.slice(0, 3)
  }

  if (loading) return <div className="text-[var(--color-text-dim)]">Loading...</div>

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Zap size={20} className="text-[var(--color-accent)]" />
          <h1 className="text-2xl font-bold">Daily Focus</h1>
        </div>
        <p className="text-sm text-[var(--color-text-muted)]">{today}</p>
      </div>

      <p className="text-sm text-[var(--color-text-dim)] mb-8">
        3 tasks per person, picked based on priority, deadlines, and momentum.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {members.map(member => {
          const dailyTasks = getDailyTasks(member.id, member.display_name || member.email)

          return (
            <div key={member.id} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-sm font-medium">
                  {(member.display_name || member.email)[0].toUpperCase()}
                </div>
                <div>
                  <h2 className="text-sm font-semibold">{member.display_name || member.email}</h2>
                  <p className="text-xs text-[var(--color-text-dim)]">
                    {allTasks.filter(t => t.assignee_id === member.id).length} total tasks
                  </p>
                </div>
              </div>

              {dailyTasks.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-[var(--color-text-dim)] py-4">
                  <CheckCircle2 size={16} className="text-green-500" />
                  All clear for today
                </div>
              ) : (
                <div className="space-y-3">
                  {dailyTasks.map(({ task, reason }, i) => (
                    <div key={task.id} className="flex gap-3">
                      <span className="text-xs font-bold text-[var(--color-accent)] mt-1 w-5 shrink-0">
                        {i + 1}.
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{task.title}</p>
                        <p className="text-xs text-[var(--color-text-dim)] mt-0.5">{reason}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded"
                            style={{ background: `${PRIORITY_CONFIG[task.priority].color}20`, color: PRIORITY_CONFIG[task.priority].color }}
                          >
                            {PRIORITY_CONFIG[task.priority].label}
                          </span>
                          <span className="text-[10px] text-[var(--color-text-dim)]">
                            {STATUS_CONFIG[task.status].label}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {members.length === 0 && (
        <div className="text-center text-[var(--color-text-dim)] py-16">
          No team members found. Sign in and create tasks to get started.
        </div>
      )}
    </div>
  )
}
