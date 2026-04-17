'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Search, ChevronRight, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Space } from '@/types/database'

function isMac() {
  if (typeof navigator === 'undefined') return false
  return /Mac|iPhone|iPad/.test(navigator.platform)
}

export default function TopBar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = usePathname()
  const [spaceName, setSpaceName] = useState<string | null>(null)
  const [modifier, setModifier] = useState('⌘')

  useEffect(() => { setModifier(isMac() ? '⌘' : 'Ctrl') }, [])

  useEffect(() => {
    const match = pathname.match(/^\/spaces\/([^/]+)/)
    if (!match) { setSpaceName(null); return }
    const id = match[1]
    const supabase = createClient()
    supabase.from('spaces').select('name').eq('id', id).single().then(({ data }) => {
      if (data) setSpaceName((data as Space).name)
    })
  }, [pathname])

  const crumbs = buildCrumbs(pathname, spaceName)

  return (
    <div className="sticky top-0 z-20 bg-[var(--color-bg)]/80 backdrop-blur-xl border-b border-[var(--color-border)] px-10 h-14 flex items-center justify-between gap-4">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] min-w-0">
        {crumbs.map((c, i) => (
          <div key={c.href + i} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <ChevronRight size={12} className="text-[var(--color-text-dim)] shrink-0" />}
            {i === crumbs.length - 1 ? (
              <span className="text-[var(--color-text)] font-medium truncate">{c.label}</span>
            ) : (
              <Link href={c.href} className="hover:text-[var(--color-text)] transition-colors truncate">{c.label}</Link>
            )}
          </div>
        ))}
      </div>

      {/* Global search trigger */}
      <button
        onClick={onOpenPalette}
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-hover)] text-sm text-[var(--color-text-muted)] transition-all min-w-[260px]"
      >
        <Search size={14} />
        <span className="flex-1 text-left">Search or jump...</span>
        <kbd className="text-[10px] px-1.5 py-0.5 bg-[var(--color-bg)] rounded border border-[var(--color-border)] font-mono">
          {modifier}K
        </kbd>
      </button>
    </div>
  )
}

function buildCrumbs(pathname: string, spaceName: string | null): { label: string; href: string }[] {
  if (pathname === '/') return [{ label: 'Dashboard', href: '/' }]
  if (pathname === '/ideas') return [{ label: 'Dashboard', href: '/' }, { label: 'Ideas', href: '/ideas' }]
  if (pathname === '/graph') return [{ label: 'Dashboard', href: '/' }, { label: 'Idea Graph', href: '/graph' }]
  if (pathname === '/daily') return [{ label: 'Dashboard', href: '/' }, { label: 'Daily Focus', href: '/daily' }]
  if (pathname === '/settings') return [{ label: 'Dashboard', href: '/' }, { label: 'Profile', href: '/settings' }]
  if (pathname.startsWith('/spaces/')) {
    return [
      { label: 'Dashboard', href: '/' },
      { label: 'Spaces', href: '/' },
      { label: spaceName || 'Loading...', href: pathname },
    ]
  }
  return [{ label: 'Dashboard', href: '/' }]
}
