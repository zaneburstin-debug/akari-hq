'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types/database'
import { Save, Target } from 'lucide-react'

const STRENGTH_OPTIONS = [
  { key: 'software', label: 'Software / AI / Tech' },
  { key: 'design', label: 'Design / Brand' },
  { key: 'people', label: 'People / Community' },
  { key: 'space', label: 'Physical Space / Buildout' },
  { key: 'operations', label: 'Operations / Finance' },
  { key: 'marketing', label: 'Marketing / Content' },
  { key: 'sales', label: 'Sales / Partnerships' },
  { key: 'research', label: 'Research / Analysis' },
]

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [role, setRole] = useState('')
  const [strengths, setStrengths] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    load()
  }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    if (data) {
      setProfile(data)
      setDisplayName(data.display_name || '')
      setRole(data.role || '')
      setStrengths(data.strengths || [])
    }
  }

  async function save() {
    if (!profile) return
    setSaving(true)
    await supabase.from('profiles').update({
      display_name: displayName.trim() || null,
      role: role.trim() || null,
      strengths,
    }).eq('id', profile.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function toggleStrength(key: string) {
    setStrengths(s => s.includes(key) ? s.filter(x => x !== key) : [...s, key])
  }

  if (!profile) return <div className="text-[var(--color-text-dim)]">Loading...</div>

  return (
    <div className="animate-fade-in max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight gradient-text">Profile</h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Your role and strengths power the smart task delegation on Daily Focus.
        </p>
      </div>

      <div className="space-y-6">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6">
          <h2 className="text-sm font-semibold mb-4">Basic info</h2>

          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Email</label>
              <p className="text-sm text-[var(--color-text-muted)]">{profile.email}</p>
            </div>

            <div>
              <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Display name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How you want to show up"
                className="w-full !rounded-xl"
              />
            </div>

            <div>
              <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Founder / CTO / Head of Space"
                className="w-full !rounded-xl"
              />
            </div>
          </div>
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Target size={14} className="text-[var(--color-accent)]" />
              Strengths
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Pick what you&apos;re strongest at. Tasks matching these keywords will be routed to you on Daily Focus.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {STRENGTH_OPTIONS.map(opt => {
              const active = strengths.includes(opt.key)
              return (
                <button
                  key={opt.key}
                  onClick={() => toggleStrength(opt.key)}
                  className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-all text-left ${
                    active
                      ? 'bg-[var(--color-accent-dim)] text-[var(--color-accent)] border-[rgba(230,57,70,0.3)]'
                      : 'bg-[var(--color-bg)] text-[var(--color-text-muted)] border-[var(--color-border)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          {saved && (
            <span className="text-sm text-green-500 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              Saved
            </span>
          )}
          <button
            onClick={save}
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white rounded-xl disabled:opacity-50 hover:shadow-[0_0_20px_rgba(230,57,70,0.3)] transition-all flex items-center gap-2"
          >
            <Save size={14} />
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  )
}
