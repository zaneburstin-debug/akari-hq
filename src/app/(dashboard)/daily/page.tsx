'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Task, Profile } from '@/types/database'
import { PRIORITY_CONFIG, STATUS_CONFIG } from '@/lib/utils'
import { Zap, CheckCircle2, User, Target } from 'lucide-react'

interface DailyTask {
  task: Task
  reason: string
  matchScore: number
}

// Keywords that map to different strengths
const STRENGTH_KEYWORDS: Record<string, string[]> = {
  software: ['code', 'build', 'dev', 'api', 'deploy', 'bug', 'fix', 'refactor', 'test', 'database', 'backend', 'frontend', 'app', 'script', 'tech', 'ai', 'agent', 'engineer'],
  design: ['design', 'ui', 'ux', 'figma', 'mockup', 'wireframe', 'brand', 'logo', 'prototype', 'visual'],
  people: ['meet', 'call', 'hire', 'interview', 'onboard', 'culture', 'team', 'community', 'relationship', 'partner'],
  space: ['lease', 'space', 'studio', 'build-out', 'buildout', 'equipment', 'venue', 'location', 'facility', 'contractor', 'furniture'],
  operations: ['ops', 'process', 'vendor', 'supplier', 'logistics', 'finance', 'legal', 'contract', 'admin', 'invoice', 'tax'],
  marketing: ['marketing', 'content', 'social', 'post', 'campaign', 'ad', 'launch', 'email', 'newsletter', 'seo', 'brand'],
  sales: ['sales', 'pitch', 'deal', 'client', 'prospect', 'lead', 'close', 'demo', 'outreach'],
  research: ['research', 'study', 'analyze', 'data', 'report', 'metric', 'insight'],
}

function matchScore(task: Task, member: Profile): number {
  const text = (task.title + ' ' + (task.description || '')).toLowerCase()
  let score = 0

  const strengths = member.strengths || []
  if (member.role) strengths.push(member.role.toLowerCase())

  for (const strength of strengths) {
    const keywords = STRENGTH_KEYWORDS[strength.toLowerCase()] || [strength.toLowerCase()]
    for (const kw of keywords) {
      if (text.includes(kw)) score += 10
    }
  }
  return score
}

export default function DailyFocusPage() {
  const [members, setMembers] = useState<Profile[]>([])
  const [allTasks, setAllTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    load()
  }, [])

  async function load() {
    const [profileRes, taskRes] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('tasks').select('*, assignee:profiles!tasks_assignee_id_fkey(*)').neq('status', 'done').order('created_at', { ascending: true }),
    ])
    if (profileRes.data) setMembers(profileRes.data)
    if (taskRes.data) setAllTasks(taskRes.data)
    setLoading(false)
  }

  function getDailyTasks(member: Profile): DailyTask[] {
    const memberTasks = allTasks.filter(t => t.assignee_id === member.id)
    const unassigned = allTasks.filter(t => !t.assignee_id)
    const results: DailyTask[] = []

    // 1. Urgent tasks assigned to them
    const urgent = memberTasks.filter(t => t.priority === 'urgent')
    for (const task of urgent.slice(0, 2)) {
      results.push({ task, reason: `Urgent priority — tackle first`, matchScore: 100 })
    }

    // 2. Overdue
    const overdue = memberTasks.filter(t => t.due_date && new Date(t.due_date) < new Date())
    for (const task of overdue) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: 'Overdue — clear this off the board', matchScore: 90 })
      }
    }

    // 3. In-progress momentum
    const inProgress = memberTasks.filter(t => t.status === 'in_progress')
    for (const task of inProgress) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: 'Already in motion — keep momentum', matchScore: 80 })
      }
    }

    // 4. Strength-matched unassigned tasks (core feature)
    const scoredUnassigned = unassigned
      .map(t => ({ task: t, score: matchScore(t, member) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)

    for (const { task, score } of scoredUnassigned) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        const roleLabel = member.role || 'your strengths'
        results.push({ task, reason: `Matches ${roleLabel} — grab this`, matchScore: score })
      }
    }

    // 5. Due soon
    const dueSoon = memberTasks.filter(t => {
      if (!t.due_date) return false
      const diff = new Date(t.due_date).getTime() - Date.now()
      return diff > 0 && diff < 3 * 24 * 60 * 60 * 1000
    })
    for (const task of dueSoon) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: 'Due this week', matchScore: 70 })
      }
    }

    // 6. Fill with high-priority remaining tasks
    const remaining = [...memberTasks, ...unassigned].sort((a, b) => {
      const order = { urgent: 0, high: 1, medium: 2, low: 3 }
      return order[a.priority] - order[b.priority]
    })
    for (const task of remaining) {
      if (results.length >= 3) break
      if (!results.find(r => r.task.id === task.id)) {
        results.push({ task, reason: task.assignee_id ? 'Next up in your queue' : 'Needs an owner', matchScore: 50 })
      }
    }

    return results.slice(0, 3)
  }

  if (loading) return <div className="text-[var(--color-text-dim)]">Loading...</div>

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[var(--color-accent-dim)] flex items-center justify-center">
          <Zap size={20} className="text-[var(--color-accent)]" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight gradient-text">Daily Focus</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-0.5">{today}</p>
        </div>
      </div>

      <p className="text-sm text-[var(--color-text-dim)] mb-8 max-w-2xl">
        3 tasks per person each day. Matched to your strengths, priorities, and deadlines. Unassigned tasks get routed to whoever&apos;s strongest for the job.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {members.map(member => {
          const dailyTasks = getDailyTasks(member)

          return (
            <div key={member.id} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 card-hover">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-sm font-bold">
                    {(member.display_name || member.email)[0].toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold">{member.display_name || member.email}</h2>
                    {member.role && (
                      <p className="text-xs text-[var(--color-text-muted)] flex items-center gap-1">
                        <Target size={10} />
                        {member.role}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-xs text-[var(--color-text-dim)]">
                  {allTasks.filter(t => t.assignee_id === member.id).length} total
                </span>
              </div>

              {dailyTasks.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-[var(--color-text-dim)] py-6 justify-center">
                  <CheckCircle2 size={18} className="text-green-500" />
                  All clear for today
                </div>
              ) : (
                <div className="space-y-4">
                  {dailyTasks.map(({ task, reason }, i) => (
                    <div key={task.id} className="flex gap-3 p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                      <span className="text-lg font-bold text-[var(--color-accent)] w-6 shrink-0">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">{task.title}</p>
                        <p className="text-xs text-[var(--color-text-dim)] mt-1">{reason}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: `${PRIORITY_CONFIG[task.priority].color}20`, color: PRIORITY_CONFIG[task.priority].color }}>
                            {PRIORITY_CONFIG[task.priority].label}
                          </span>
                          <span className="text-[10px] text-[var(--color-text-dim)]">
                            {STATUS_CONFIG[task.status].label}
                          </span>
                          {task.due_date && (
                            <span className="text-[10px] text-[var(--color-text-dim)]">
                              &middot; Due {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!member.role && (
                <div className="mt-5 pt-4 border-t border-[var(--color-border)] text-xs text-[var(--color-text-dim)] flex items-center gap-2">
                  <User size={12} />
                  <span>Set a role in <a href="/settings" className="text-[var(--color-accent)] hover:underline">profile settings</a> for smarter matching</span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {members.length === 0 && (
        <div className="text-center text-[var(--color-text-dim)] py-16">
          No team members yet. Sign in to get started.
        </div>
      )}
    </div>
  )
}
