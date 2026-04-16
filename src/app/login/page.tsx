'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

function HourglassLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 180" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M20 10 L100 10 L100 20 Q100 70 60 90 Q20 70 20 20 Z"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.3"
      />
      <path
        d="M20 170 L100 170 L100 160 Q100 110 60 90 Q20 110 20 160 Z"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.3"
      />
      {/* Sand particles falling */}
      <circle cx="60" cy="95" r="1.5" fill="#e63946" opacity="0.8">
        <animate attributeName="cy" values="95;130;130" dur="2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.8;0.8;0" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx="57" cy="95" r="1" fill="#e63946" opacity="0.6">
        <animate attributeName="cy" values="95;125;125" dur="2.3s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.6;0.6;0" dur="2.3s" repeatCount="indefinite" />
      </circle>
      <circle cx="63" cy="95" r="1" fill="#e63946" opacity="0.6">
        <animate attributeName="cy" values="95;128;128" dur="1.8s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.6;0.6;0" dur="1.8s" repeatCount="indefinite" />
      </circle>
    </svg>
  )
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setError(error.message)
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(230,57,70,0.06)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,rgba(230,57,70,0.03)_0%,transparent_50%)] pointer-events-none" />

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <HourglassLogo className="w-16 h-24 text-[var(--color-text-dim)]" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-[var(--color-text)]">
            Akari
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2 tracking-widest uppercase">
            Intelligence, simplified
          </p>
        </div>

        {sent ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 text-center backdrop-blur-sm">
            <div className="w-14 h-14 rounded-full bg-[var(--color-accent-dim)] flex items-center justify-center mx-auto mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e63946" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
            <p className="text-[var(--color-text)] font-semibold text-lg">Check your email</p>
            <p className="text-sm text-[var(--color-text-muted)] mt-2">
              We sent a magic link to<br />
              <span className="text-[var(--color-accent)] font-medium">{email}</span>
            </p>
            <button
              onClick={() => { setSent(false); setEmail('') }}
              className="mt-6 text-sm text-[var(--color-text-dim)] hover:text-[var(--color-text)] transition-colors"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <div className="bg-[var(--color-surface)]/50 border border-[var(--color-border)] rounded-2xl p-8 backdrop-blur-sm">
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="text-xs font-medium text-[var(--color-text-muted)] mb-2 block tracking-wide uppercase">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full !rounded-xl !py-3 !px-4 !bg-[var(--color-bg)] !border-[var(--color-border)] focus:!border-[var(--color-accent)] transition-all text-base"
                  autoFocus
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-sm text-[var(--color-accent)] bg-[var(--color-accent-dim)] px-3 py-2 rounded-lg">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-semibold py-3 px-4 rounded-xl disabled:opacity-50 transition-all hover:shadow-[0_0_30px_rgba(230,57,70,0.3)] active:scale-[0.98]"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </span>
                ) : 'Continue with email'}
              </button>
            </form>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-[10px] text-[var(--color-text-dim)] mt-8 tracking-wider uppercase">
          Akari HQ &middot; Invite only
        </p>
      </div>
    </div>
  )
}
