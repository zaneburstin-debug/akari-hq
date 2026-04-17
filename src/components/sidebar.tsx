'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import type { Space, Profile } from '@/types/database'
import {
  LayoutDashboard,
  FolderKanban,
  Lightbulb,
  Plus,
  LogOut,
  Zap,
  Network,
  Settings,
} from 'lucide-react'
import { cn, getInitials } from '@/lib/utils'

export default function Sidebar({ onOpenPalette }: { onOpenPalette?: () => void } = {}) {
  const pathname = usePathname()
  const [spaces, setSpaces] = useState<Space[]>([])
  const [showNewSpace, setShowNewSpace] = useState(false)
  const [newSpaceName, setNewSpaceName] = useState('')
  const [profile, setProfile] = useState<Profile | null>(null)

  const supabase = createClient()

  useEffect(() => {
    loadSpaces()
    loadProfile()

    const channel = supabase
      .channel('spaces')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'spaces' }, () => {
        loadSpaces()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function loadProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    if (data) setProfile(data)
  }

  async function loadSpaces() {
    const { data } = await supabase
      .from('spaces')
      .select('*')
      .order('created_at', { ascending: true })
    if (data) setSpaces(data)
  }

  async function createSpace(e: React.FormEvent) {
    e.preventDefault()
    if (!newSpaceName.trim()) return

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('spaces').insert({
      name: newSpaceName.trim(),
      created_by: user.id,
    })
    setNewSpaceName('')
    setShowNewSpace(false)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  const navItems = [
    { href: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/ideas', icon: Lightbulb, label: 'Ideas' },
    { href: '/graph', icon: Network, label: 'Idea Graph' },
    { href: '/daily', icon: Zap, label: 'Daily Focus' },
    { href: '/settings', icon: Settings, label: 'Profile' },
  ]

  return (
    <aside className="w-64 h-screen bg-[var(--color-surface)] border-r border-[var(--color-border)] flex flex-col fixed left-0 top-0 z-30">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-[var(--color-border)]">
        <Link href="/" className="flex items-center gap-3">
          {/* Hourglass icon */}
          <div className="w-8 h-8 flex items-center justify-center">
            <svg viewBox="0 0 120 180" className="w-5 h-7 text-[var(--color-accent)]" fill="none">
              <path d="M20 10 L100 10 L100 20 Q100 70 60 90 Q20 70 20 20 Z" stroke="currentColor" strokeWidth="4" opacity="0.6" />
              <path d="M20 170 L100 170 L100 160 Q100 110 60 90 Q20 110 20 160 Z" stroke="currentColor" strokeWidth="4" opacity="0.6" />
              <circle cx="60" cy="95" r="2" fill="currentColor" opacity="0.8">
                <animate attributeName="cy" values="95;130;130" dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.8;0.8;0" dur="2s" repeatCount="indefinite" />
              </circle>
            </svg>
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">Akari</span>
            <span className="text-[9px] text-[var(--color-accent)] font-semibold bg-[var(--color-accent-dim)] px-1.5 py-0.5 rounded ml-2 uppercase tracking-wider">HQ</span>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
              pathname === item.href
                ? 'bg-[var(--color-accent-dim)] text-[var(--color-accent)] shadow-[inset_0_0_0_1px_rgba(230,57,70,0.2)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
            )}
          >
            <item.icon size={18} strokeWidth={1.5} />
            {item.label}
          </Link>
        ))}

        {/* Spaces */}
        <div className="pt-6">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em]">Spaces</span>
            <button
              onClick={() => setShowNewSpace(!showNewSpace)}
              className="w-5 h-5 flex items-center justify-center rounded-md text-[var(--color-text-dim)] hover:text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)] transition-all"
            >
              <Plus size={12} strokeWidth={2.5} />
            </button>
          </div>

          {showNewSpace && (
            <form onSubmit={createSpace} className="px-1 mb-2 animate-fade-in">
              <input
                type="text"
                placeholder="Space name..."
                value={newSpaceName}
                onChange={(e) => setNewSpaceName(e.target.value)}
                className="w-full text-sm !py-2 !px-3 !rounded-xl"
                autoFocus
                onKeyDown={(e) => e.key === 'Escape' && setShowNewSpace(false)}
                onBlur={() => {
                  if (!newSpaceName.trim()) setShowNewSpace(false)
                }}
              />
            </form>
          )}

          <div className="space-y-0.5">
            {spaces.map(space => (
              <Link
                key={space.id}
                href={`/spaces/${space.id}`}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                  pathname.startsWith(`/spaces/${space.id}`)
                    ? 'bg-[var(--color-accent-dim)] text-[var(--color-accent)] shadow-[inset_0_0_0_1px_rgba(230,57,70,0.2)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                )}
              >
                <FolderKanban size={16} strokeWidth={1.5} />
                {space.name}
              </Link>
            ))}

            {spaces.length === 0 && !showNewSpace && (
              <p className="px-3 py-2 text-xs text-[var(--color-text-dim)]">No spaces yet</p>
            )}
          </div>
        </div>
      </nav>

      {/* User + Sign out */}
      <div className="p-3 border-t border-[var(--color-border)]">
        {profile && (
          <div className="flex items-center gap-3 px-3 py-2 mb-1">
            <div className="w-7 h-7 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-xs font-bold">
              {getInitials(profile.display_name, profile.email)}
            </div>
            <span className="text-sm text-[var(--color-text-muted)] truncate flex-1">
              {profile.display_name || profile.email}
            </span>
          </div>
        )}
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-[var(--color-text-dim)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] w-full transition-all"
        >
          <LogOut size={16} strokeWidth={1.5} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
