'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Idea, IdeaConnection, IdeaRelationship } from '@/types/database'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  MarkerType,
  Handle,
  Position,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { Network, X, Plus, AlertTriangle, Zap, Link as LinkIcon, ArrowRight, Shield } from 'lucide-react'
import { timeAgo } from '@/lib/utils'

const REL_CONFIG: Record<IdeaRelationship, { label: string; color: string; icon: React.ComponentType<{ size?: number }> }> = {
  related: { label: 'Related', color: '#888', icon: LinkIcon },
  supports: { label: 'Supports', color: '#22c55e', icon: ArrowRight },
  conflicts: { label: 'Conflicts', color: '#ef4444', icon: AlertTriangle },
  blocks: { label: 'Blocks', color: '#f59e0b', icon: Shield },
  enables: { label: 'Enables', color: '#3b82f6', icon: Zap },
}

function IdeaNode({ data }: { data: { label: string; tags: string[]; selected: boolean } }) {
  return (
    <div
      className={`px-4 py-3 rounded-xl border-2 transition-all ${
        data.selected
          ? 'bg-[var(--color-accent-dim)] border-[var(--color-accent)] shadow-[0_0_30px_rgba(230,57,70,0.4)]'
          : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-border-hover)]'
      }`}
      style={{ minWidth: 180, maxWidth: 240 }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#555' }} />
      <div className="text-xs font-semibold text-[var(--color-text)] leading-tight">{data.label}</div>
      {data.tags && data.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {data.tags.slice(0, 3).map((t: string) => (
            <span key={t} className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--color-bg)] text-[var(--color-text-dim)]">
              {t}
            </span>
          ))}
        </div>
      )}
      <Handle type="source" position={Position.Bottom} style={{ background: '#555' }} />
    </div>
  )
}

const nodeTypes = { idea: IdeaNode }

export default function GraphPage() {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [connections, setConnections] = useState<IdeaConnection[]>([])
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null)
  const [showConnect, setShowConnect] = useState(false)
  const [connectForm, setConnectForm] = useState({ source: '', target: '', relationship: 'related' as IdeaRelationship, note: '' })

  const supabase = createClient()

  useEffect(() => {
    load()
    const ideaChannel = supabase.channel('graph-ideas').on('postgres_changes', { event: '*', schema: 'public', table: 'ideas' }, load).subscribe()
    const connChannel = supabase.channel('graph-connections').on('postgres_changes', { event: '*', schema: 'public', table: 'idea_connections' }, load).subscribe()
    return () => {
      supabase.removeChannel(ideaChannel)
      supabase.removeChannel(connChannel)
    }
  }, [])

  async function load() {
    const [ideaRes, connRes] = await Promise.all([
      supabase.from('ideas').select('*'),
      supabase.from('idea_connections').select('*'),
    ])
    if (ideaRes.data) setIdeas(ideaRes.data)
    if (connRes.data) setConnections(connRes.data)
  }

  // Auto-detect tag correlations as implicit connections
  const implicitConnections = useMemo(() => {
    const results: { source: string; target: string; sharedTags: string[] }[] = []
    for (let i = 0; i < ideas.length; i++) {
      for (let j = i + 1; j < ideas.length; j++) {
        const a = ideas[i]
        const b = ideas[j]
        const shared = (a.tags || []).filter(t => (b.tags || []).includes(t))
        if (shared.length > 0) {
          const explicit = connections.find(c =>
            (c.source_idea_id === a.id && c.target_idea_id === b.id) ||
            (c.source_idea_id === b.id && c.target_idea_id === a.id)
          )
          if (!explicit) {
            results.push({ source: a.id, target: b.id, sharedTags: shared })
          }
        }
      }
    }
    return results
  }, [ideas, connections])

  // Build graph
  const initialNodes: Node[] = useMemo(() => {
    if (ideas.length === 0) return []
    // Circular layout
    const cx = 500, cy = 300
    const radius = Math.max(200, ideas.length * 35)
    return ideas.map((idea, i) => {
      const angle = (i / ideas.length) * 2 * Math.PI
      return {
        id: idea.id,
        type: 'idea',
        position: { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) },
        data: { label: idea.title, tags: idea.tags || [], selected: selectedIdea?.id === idea.id },
      }
    })
  }, [ideas, selectedIdea])

  const initialEdges: Edge[] = useMemo(() => {
    const explicit: Edge[] = connections.map(c => {
      const cfg = REL_CONFIG[c.relationship]
      return {
        id: c.id,
        source: c.source_idea_id,
        target: c.target_idea_id,
        animated: c.relationship === 'blocks' || c.relationship === 'conflicts',
        label: cfg.label,
        labelStyle: { fill: cfg.color, fontSize: 10, fontWeight: 600 },
        labelBgStyle: { fill: '#0a0a0a', fillOpacity: 0.9 },
        style: { stroke: cfg.color, strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: cfg.color },
        data: { connection: c },
      }
    })

    const implicit: Edge[] = implicitConnections.map(ic => ({
      id: `implicit-${ic.source}-${ic.target}`,
      source: ic.source,
      target: ic.target,
      style: { stroke: '#333', strokeWidth: 1, strokeDasharray: '4 4' },
      label: ic.sharedTags.join(', '),
      labelStyle: { fill: '#555', fontSize: 9 },
      labelBgStyle: { fill: '#0a0a0a', fillOpacity: 0.8 },
    }))

    return [...explicit, ...implicit]
  }, [connections, implicitConnections])

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  useEffect(() => { setNodes(initialNodes) }, [initialNodes, setNodes])
  useEffect(() => { setEdges(initialEdges) }, [initialEdges, setEdges])

  const onNodeClick = useCallback((_: unknown, node: Node) => {
    const idea = ideas.find(i => i.id === node.id)
    if (idea) setSelectedIdea(idea)
  }, [ideas])

  const onEdgeClick = useCallback((_: unknown, edge: Edge) => {
    if (edge.data?.connection) {
      const conn = edge.data.connection as IdeaConnection
      const src = ideas.find(i => i.id === conn.source_idea_id)
      const tgt = ideas.find(i => i.id === conn.target_idea_id)
      if (src && tgt) {
        alert(`${REL_CONFIG[conn.relationship].label}: "${src.title}" → "${tgt.title}"${conn.note ? `\n\nNote: ${conn.note}` : ''}`)
      }
    }
  }, [ideas])

  async function createConnection(e: React.FormEvent) {
    e.preventDefault()
    if (!connectForm.source || !connectForm.target || connectForm.source === connectForm.target) return

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('idea_connections').insert({
      source_idea_id: connectForm.source,
      target_idea_id: connectForm.target,
      relationship: connectForm.relationship,
      note: connectForm.note.trim() || null,
      created_by: user.id,
    })

    setConnectForm({ source: '', target: '', relationship: 'related', note: '' })
    setShowConnect(false)
  }

  const selectedConnections = selectedIdea
    ? connections.filter(c => c.source_idea_id === selectedIdea.id || c.target_idea_id === selectedIdea.id)
    : []

  return (
    <div className="animate-fade-in -m-10 h-screen flex flex-col">
      <div className="px-10 py-6 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-bg)] relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--color-accent-dim)] flex items-center justify-center">
            <Network size={20} className="text-[var(--color-accent)]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight gradient-text">Idea Graph</h1>
            <p className="text-xs text-[var(--color-text-muted)]">
              {ideas.length} ideas &middot; {connections.length} explicit connections &middot; {implicitConnections.length} implicit (shared tags)
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowConnect(!showConnect)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white rounded-xl transition-all"
        >
          <Plus size={16} />
          Connect ideas
        </button>
      </div>

      <div className="flex-1 relative">
        {ideas.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <Network size={40} className="text-[var(--color-text-dim)] mx-auto mb-3" />
              <p className="text-[var(--color-text-muted)]">Add ideas on the Ideas page to see them graphed here.</p>
            </div>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            onEdgeClick={onEdgeClick}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.2}
            maxZoom={2}
            style={{ background: '#0a0a0a' }}
          >
            <Background color="#1f1f1f" gap={20} />
            <Controls style={{ background: '#141414', border: '1px solid #1f1f1f' }} />
            <MiniMap
              style={{ background: '#141414', border: '1px solid #1f1f1f' }}
              nodeColor="#e63946"
              maskColor="rgba(0,0,0,0.7)"
            />
          </ReactFlow>
        )}

        {/* Legend */}
        <div className="absolute top-4 left-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3 space-y-1.5 z-10">
          <p className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-wider mb-1">Legend</p>
          {Object.entries(REL_CONFIG).map(([key, cfg]) => (
            <div key={key} className="flex items-center gap-2 text-[10px] text-[var(--color-text-muted)]">
              <div className="w-6 h-0.5" style={{ background: cfg.color }} />
              {cfg.label}
            </div>
          ))}
          <div className="flex items-center gap-2 text-[10px] text-[var(--color-text-muted)] pt-1 border-t border-[var(--color-border)] mt-1">
            <div className="w-6 h-0.5 border-t border-dashed" style={{ borderColor: '#555' }} />
            Shared tags
          </div>
        </div>

        {/* Selected idea detail */}
        {selectedIdea && (
          <div className="absolute top-4 right-4 bottom-4 w-80 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 overflow-y-auto z-10 shadow-2xl shadow-black/50">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-base font-bold">{selectedIdea.title}</h3>
              <button onClick={() => setSelectedIdea(null)} className="text-[var(--color-text-dim)] hover:text-[var(--color-text)]">
                <X size={16} />
              </button>
            </div>

            {selectedIdea.body && <p className="text-sm text-[var(--color-text-muted)] mb-4 whitespace-pre-wrap">{selectedIdea.body}</p>}

            {selectedIdea.tags && selectedIdea.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {selectedIdea.tags.map(t => (
                  <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)]">{t}</span>
                ))}
              </div>
            )}

            <p className="text-[10px] text-[var(--color-text-dim)] mb-4">{timeAgo(selectedIdea.created_at)}</p>

            <div className="border-t border-[var(--color-border)] pt-4">
              <h4 className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-wider mb-3">Connections</h4>
              {selectedConnections.length === 0 ? (
                <p className="text-xs text-[var(--color-text-dim)]">No explicit connections yet</p>
              ) : (
                <div className="space-y-2">
                  {selectedConnections.map(c => {
                    const isSource = c.source_idea_id === selectedIdea.id
                    const otherId = isSource ? c.target_idea_id : c.source_idea_id
                    const other = ideas.find(i => i.id === otherId)
                    const cfg = REL_CONFIG[c.relationship]
                    if (!other) return null
                    return (
                      <div key={c.id} className="p-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                        <div className="flex items-center gap-2 mb-1">
                          <cfg.icon size={12} />
                          <span className="text-[10px] font-semibold" style={{ color: cfg.color }}>{cfg.label}</span>
                          <span className="text-[10px] text-[var(--color-text-dim)]">{isSource ? '→' : '←'}</span>
                        </div>
                        <button onClick={() => setSelectedIdea(other)} className="text-xs font-medium text-left hover:text-[var(--color-accent)]">
                          {other.title}
                        </button>
                        {c.note && <p className="text-[10px] text-[var(--color-text-dim)] mt-1 italic">&ldquo;{c.note}&rdquo;</p>}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Connect modal */}
        {showConnect && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-20 animate-fade-in" onClick={() => setShowConnect(false)}>
            <form onSubmit={createConnection} onClick={e => e.stopPropagation()} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 w-full max-w-md mx-4 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Connect two ideas</h3>
                <button type="button" onClick={() => setShowConnect(false)}><X size={16} /></button>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">From</label>
                <select value={connectForm.source} onChange={e => setConnectForm(f => ({ ...f, source: e.target.value }))} className="w-full !rounded-xl" required>
                  <option value="">Pick an idea...</option>
                  {ideas.map(i => <option key={i.id} value={i.id}>{i.title}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Relationship</label>
                <select value={connectForm.relationship} onChange={e => setConnectForm(f => ({ ...f, relationship: e.target.value as IdeaRelationship }))} className="w-full !rounded-xl">
                  {Object.entries(REL_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">To</label>
                <select value={connectForm.target} onChange={e => setConnectForm(f => ({ ...f, target: e.target.value }))} className="w-full !rounded-xl" required>
                  <option value="">Pick an idea...</option>
                  {ideas.filter(i => i.id !== connectForm.source).map(i => <option key={i.id} value={i.id}>{i.title}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[var(--color-text-dim)] uppercase tracking-[0.15em] mb-1.5 block">Note (optional)</label>
                <textarea value={connectForm.note} onChange={e => setConnectForm(f => ({ ...f, note: e.target.value }))} placeholder="Why are these connected?" className="w-full min-h-[60px] !rounded-xl resize-y" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowConnect(false)} className="px-4 py-2 text-sm text-[var(--color-text-muted)]">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold bg-[var(--color-accent)] text-white rounded-xl">Connect</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
