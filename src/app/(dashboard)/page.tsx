'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Task, Space } from '@/types/database'
import { STATUS_CONFIG, PRIORITY_CONFIG, timeAgo } from '@/lib/utils'
import Link from 'next/link'
import { CheckCircle2, Clock, AlertCircle, FolderKanban, ArrowRight, TrendingUp } from 'lucide-react'

export default function DashboardHome() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [spaces, setSpaces] = useState<Space[]>([])
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [greeting, setGreeting] = useState('')

  const supabase = createClient()

  useEffect(() => {
    const hour = new Date().getHours()
    if (hour < 12) setGreeting('Good morning')
    else if (hour < 17) setGreeting('Good afternoon')
    else setGreeting('Good evening')

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUser({ id: user.id, email: user.email || '' })
    })

    supabase.from('spaces').select('*').order('created_at').then(({ data }) => {
      if (data) setSpaces(data)
    })

    supabase
      .from('tasks')
      .select('*, assignee:profiles!tasks_assignee_id_fkey(*)')
      .order('updated_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setTasks(data)
      })
  }, [])

  const myTasks = tasks.filter(t => t.assignee_id === user?.id && t.status !== 'done')
  const urgent = tasks.filter(t => t.priority === 'urgent' && t.status !== 'done')
  const completed = tasks.filter(t => t.status === 'done')
  const recentlyDone = completed.slice(0, 5)
  const overdue = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done')

  const stats = [
    { label: 'Open Tasks', value: myTasks.length, icon: Clock, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    { label: 'Urgent', value: urgent.length, icon: AlertCircle, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
    { label: 'Completed', value: completed.length, icon: CheckCircle2, color: '#22c55e', bg: 'rgba(34,197,94,0.1)' },
    { label: 'Overdue', value: overdue.length, icon: TrendingUp, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  ]

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="animate-fade-in">
      {/* Hero header */}
      <div className="mb-8">
        <p className="text-sm text-[var(--color-text-dim)] mb-1">{today}</p>
        <h1 className="text-3xl font-bold tracking-tight gradient-text">{greeting}</h1>
        <p className="text-[var(--color-text-muted)] mt-1 text-sm">
          {myTasks.length === 0 && urgent.length === 0
            ? "You're all clear. Time to build."
            : `${myTasks.length} open task${myTasks.length !== 1 ? 's' : ''} across ${spaces.length} space${spaces.length !== 1 ? 's' : ''}.`
          }
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(stat => (
          <div key={stat.label} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 card-hover">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[var(--color-text-muted)] tracking-wide">{stat.label}</span>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: stat.bg }}>
                <stat.icon size={16} style={{ color: stat.color }} strokeWidth={1.5} />
              </div>
            </div>
            <span className="text-3xl font-bold stat-value">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* My tasks */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 card-hover">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">My Open Tasks</h2>
            {myTasks.length > 0 && (
              <span className="text-[10px] font-medium text-[var(--color-accent)] bg-[var(--color-accent-dim)] px-2 py-0.5 rounded-full">
                {myTasks.length}
              </span>
            )}
          </div>
          {myTasks.length === 0 ? (
            <div className="flex items-center gap-3 py-6 justify-center">
              <CheckCircle2 size={20} className="text-green-500" />
              <p className="text-sm text-[var(--color-text-muted)]">All clear</p>
            </div>
          ) : (
            <div className="space-y-1">
              {myTasks.slice(0, 6).map(task => (
                <div key={task.id} className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-[var(--color-surface-hover)] transition-colors">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: PRIORITY_CONFIG[task.priority].color }} />
                  <span className="text-sm flex-1 truncate">{task.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full" style={{
                    background: `${STATUS_CONFIG[task.status].color}15`,
                    color: STATUS_CONFIG[task.status].color,
                  }}>
                    {STATUS_CONFIG[task.status].label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Spaces */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 card-hover">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Spaces</h2>
          </div>
          {spaces.length === 0 ? (
            <div className="py-6 text-center">
              <FolderKanban size={24} className="text-[var(--color-text-dim)] mx-auto mb-2" />
              <p className="text-sm text-[var(--color-text-dim)]">Create your first space from the sidebar</p>
            </div>
          ) : (
            <div className="space-y-1">
              {spaces.map(space => {
                const count = tasks.filter(t => t.space_id === space.id && t.status !== 'done').length
                return (
                  <Link
                    key={space.id}
                    href={`/spaces/${space.id}`}
                    className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-[var(--color-surface-hover)] transition-all group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[var(--color-accent-dim)] flex items-center justify-center">
                      <FolderKanban size={14} className="text-[var(--color-accent)]" />
                    </div>
                    <span className="text-sm flex-1 font-medium">{space.name}</span>
                    <span className="text-xs text-[var(--color-text-dim)]">{count} open</span>
                    <ArrowRight size={14} className="text-[var(--color-text-dim)] opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Recently completed */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 card-hover">
          <h2 className="text-sm font-semibold mb-4">Recently Completed</h2>
          {recentlyDone.length === 0 ? (
            <p className="text-sm text-[var(--color-text-dim)] py-4 text-center">Nothing completed yet</p>
          ) : (
            <div className="space-y-1">
              {recentlyDone.map(task => (
                <div key={task.id} className="flex items-center gap-3 py-2 px-2 rounded-lg">
                  <CheckCircle2 size={14} className="text-green-500 shrink-0" />
                  <span className="text-sm text-[var(--color-text-muted)] flex-1 truncate line-through decoration-[var(--color-text-dim)]">{task.title}</span>
                  <span className="text-[10px] text-[var(--color-text-dim)]">{timeAgo(task.updated_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Overdue */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 card-hover">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Overdue</h2>
            {overdue.length > 0 && (
              <span className="text-[10px] font-medium text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                {overdue.length}
              </span>
            )}
          </div>
          {overdue.length === 0 ? (
            <div className="flex items-center gap-3 py-6 justify-center">
              <CheckCircle2 size={20} className="text-green-500" />
              <p className="text-sm text-[var(--color-text-muted)]">Nothing overdue</p>
            </div>
          ) : (
            <div className="space-y-1">
              {overdue.map(task => (
                <div key={task.id} className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-[var(--color-surface-hover)] transition-colors">
                  <AlertCircle size={14} className="text-amber-500 shrink-0" />
                  <span className="text-sm flex-1 truncate">{task.title}</span>
                  <span className="text-[10px] text-[var(--color-accent)] font-medium">
                    {task.due_date && new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
