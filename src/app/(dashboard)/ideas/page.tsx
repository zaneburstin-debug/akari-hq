'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Idea } from '@/types/database'
import { getInitials, timeAgo } from '@/lib/utils'
import CommentThread from '@/components/comment-thread'
import Attachments from '@/components/attachments'
import { Plus, X, MessageSquare, Sparkles } from 'lucide-react'

export default function IdeasPage() {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [showNew, setShowNew] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tags, setTags] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    loadIdeas()

    const channel = supabase
      .channel('ideas')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ideas' }, () => {
        loadIdeas()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function loadIdeas() {
    const { data } = await supabase
      .from('ideas')
      .select('*, author:profiles!ideas_created_by_fkey(*)')
      .order('created_at', { ascending: false })

    if (data) setIdeas(data)
  }

  async function createIdea(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('ideas').insert({
      title: title.trim(),
      body: body.trim() || null,
      tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      created_by: user.id,
    })

    setTitle('')
    setBody('')
    setTags('')
    setShowNew(false)
  }

  async function deleteIdea(id: string) {
    if (!confirm('Delete this idea?')) return
    await supabase.from('comments').delete().eq('idea_id', id)
    await supabase.from('ideas').delete().eq('id', id)
    loadIdeas()
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight gradient-text">Ideas</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">Drop ideas, tag them, discuss. Nothing gets lost.</p>
        </div>
        <button
          onClick={() => setShowNew(!showNew)}
          className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white rounded-xl hover:shadow-[0_0_20px_rgba(230,57,70,0.3)] transition-all"
        >
          <Plus size={16} />
          New idea
        </button>
      </div>

      {showNew && (
        <form onSubmit={createIdea} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 mb-8 space-y-4 animate-fade-in shadow-lg shadow-black/20">
          <div>
            <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Title</label>
            <input
              type="text"
              placeholder="What's the idea?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full !rounded-xl !py-3"
              autoFocus
            />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Details</label>
            <textarea
              placeholder="Flesh it out..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full min-h-[100px] resize-y !rounded-xl"
            />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Tags</label>
            <input
              type="text"
              placeholder="marketing, product, revenue (comma separated)"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full !rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowNew(false)} className="px-4 py-2 text-sm text-[var(--color-text-muted)] rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={!title.trim()} className="px-5 py-2 text-sm font-semibold bg-[var(--color-accent)] text-white rounded-xl disabled:opacity-50 hover:shadow-[0_0_20px_rgba(230,57,70,0.3)] transition-all">
              Save idea
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {ideas.map(idea => (
          <div key={idea.id} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 card-hover group">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-sm font-bold group-hover:text-white transition-colors">{idea.title}</h3>
              <button onClick={() => deleteIdea(idea.id)} className="opacity-0 group-hover:opacity-100 text-[var(--color-text-dim)] hover:text-[var(--color-accent)] transition-all">
                <X size={14} />
              </button>
            </div>

            {idea.body && (
              <p className="text-sm text-[var(--color-text-muted)] mb-3 whitespace-pre-wrap line-clamp-4">{idea.body}</p>
            )}

            {idea.tags && idea.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {idea.tags.map(tag => (
                  <span key={tag} className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] border border-[rgba(230,57,70,0.15)]">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-[var(--color-text-dim)] pt-3 border-t border-[var(--color-border)]">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-[9px] font-bold">
                  {getInitials(idea.author?.display_name || null, idea.author?.email || '?')}
                </div>
                <span>{timeAgo(idea.created_at)}</span>
              </div>
              <button
                onClick={() => setExpandedId(expandedId === idea.id ? null : idea.id)}
                className="flex items-center gap-1 hover:text-[var(--color-text-muted)] transition-colors"
              >
                <MessageSquare size={12} />
              </button>
            </div>

            {expandedId === idea.id && (
              <div className="mt-4 pt-4 border-t border-[var(--color-border)] animate-fade-in space-y-4">
                <Attachments ideaId={idea.id} />
                <div className="pt-3 border-t border-[var(--color-border)]">
                  <CommentThread ideaId={idea.id} />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {ideas.length === 0 && !showNew && (
        <div className="text-center py-20">
          <Sparkles size={32} className="text-[var(--color-text-dim)] mx-auto mb-3" />
          <p className="text-[var(--color-text-muted)] text-sm">No ideas yet. Drop your first one.</p>
        </div>
      )}
    </div>
  )
}
