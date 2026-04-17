'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/sidebar'
import CommandPalette from '@/components/command-palette'
import TopBar from '@/components/top-bar'

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setPaletteOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="flex min-h-screen">
      <Sidebar onOpenPalette={() => setPaletteOpen(true)} />
      <main className="flex-1 ml-64">
        <TopBar onOpenPalette={() => setPaletteOpen(true)} />
        <div className="p-10">
          {children}
        </div>
      </main>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
