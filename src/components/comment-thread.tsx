'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Comment } from '@/types/database'
import { getInitials, timeAgo } from '@/lib/utils'
import { Send } from 'lucide-react'

export default function CommentThread({
  taskId,
  ideaId,
}: {
  taskId?: string
  ideaId?: string
}) {
  const [comments, setComments] = useState<Comment[]>([])
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    loadComments()

    const filter = taskId
      ? `task_id=eq.${taskId}`
      : `idea_id=eq.${ideaId}`

    const channel = supabase
      .channel(`comments-${taskId || ideaId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments', filter }, () => {
        loadComments()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [taskId, ideaId])

  async function loadComments() {
    let query = supabase
      .from('comments')
      .select('*, author:profiles!comments_author_id_fkey(*)')
      .order('created_at', { ascending: true })

    if (taskId) query = query.eq('task_id', taskId)
    if (ideaId) query = query.eq('idea_id', ideaId)

    const { data } = await query
    if (data) setComments(data)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!body.trim()) return
    setSending(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('comments').insert({
      task_id: taskId || null,
      idea_id: ideaId || null,
      body: body.trim(),
      author_id: user.id,
    })

    setBody('')
    setSending(false)
  }

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-medium text-[var(--color-text-muted)]">
        Comments ({comments.length})
      </h4>

      {comments.length === 0 && (
        <p className="text-xs text-[var(--color-text-dim)]">No comments yet</p>
      )}

      {comments.map(comment => (
        <div key={comment.id} className="flex gap-3">
          <div className="w-7 h-7 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] flex items-center justify-center text-[10px] font-medium shrink-0 mt-0.5">
            {getInitials(comment.author?.display_name || null, comment.author?.email || '?')}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{comment.author?.display_name || comment.author?.email}</span>
              <span className="text-xs text-[var(--color-text-dim)]">{timeAgo(comment.created_at)}</span>
            </div>
            <p className="text-sm text-[var(--color-text-muted)] mt-0.5 whitespace-pre-wrap">{comment.body}</p>
          </div>
        </div>
      ))}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          placeholder="Write a comment..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="flex-1 text-sm"
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="px-3 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white rounded-lg disabled:opacity-50"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  )
}
