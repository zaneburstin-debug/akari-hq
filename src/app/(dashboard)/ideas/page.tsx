'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Idea } from '@/types/database'
import { getInitials, timeAgo } from '@/lib/utils'
import CommentThread from '@/components/comment-thread'
import { Plus, X, MessageSquare } from 'lucide-react'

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
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Ideas</h1>
        <button
          onClick={() => setShowNew(!showNew)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white rounded-lg"
        >
          <Plus size={16} />
          New idea
        </button>
      </div>

      {showNew && (
        <form onSubmit={createIdea} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-4 mb-6 space-y-3">
          <input
            type="text"
            placeholder="Idea title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full"
            autoFocus
          />
          <textarea
            placeholder="Describe the idea..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full min-h-[80px] resize-y"
          />
          <input
            type="text"
            placeholder="Tags (comma separated)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="w-full"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="px-3 py-1.5 text-sm text-[var(--color-text-muted)]">
              Cancel
            </button>
            <button type="submit" className="px-3 py-1.5 text-sm bg-[var(--color-accent)] text-white rounded-lg">
              Save idea
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ideas.map(idea => (
          <div key={idea.id} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-4">
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-sm font-semibold">{idea.title}</h3>
              <button onClick={() => deleteIdea(idea.id)} className="text-[var(--color-text-dim)] hover:text-[var(--color-accent)]">
                <X size={14} />
              </button>
            </div>

            {idea.body && (
              <p className="text-sm text-[var(--color-text-muted)] mb-3 whitespace-pre-wrap">{idea.body}</p>
            )}

            {idea.tags && idea.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {idea.tags.map(tag => (
                  <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)]">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-[var(--color-text-dim)]">
              <span>{idea.author?.display_name || idea.author?.email} &middot; {timeAgo(idea.created_at)}</span>
              <button
                onClick={() => setExpandedId(expandedId === idea.id ? null : idea.id)}
                className="flex items-center gap-1 hover:text-[var(--color-text-muted)]"
              >
                <MessageSquare size={12} />
              </button>
            </div>

            {expandedId === idea.id && (
              <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
                <CommentThread ideaId={idea.id} />
              </div>
            )}
          </div>
        ))}
      </div>

      {ideas.length === 0 && !showNew && (
        <div className="text-center text-[var(--color-text-dim)] py-16">
          No ideas yet. Drop your first one.
        </div>
      )}
    </div>
  )
}
