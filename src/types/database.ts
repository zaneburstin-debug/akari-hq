export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low'

export interface Profile {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  role: string | null
  strengths: string[]
  created_at: string
}

export type AttachmentKind = 'link' | 'file' | 'google_doc' | 'notion' | 'figma' | 'youtube'

export interface Attachment {
  id: string
  task_id: string | null
  idea_id: string | null
  space_id: string | null
  title: string
  url: string
  kind: AttachmentKind
  file_path: string | null
  mime_type: string | null
  size_bytes: number | null
  uploaded_by: string
  created_at: string
  uploader?: Profile
}

export type IdeaRelationship = 'related' | 'supports' | 'conflicts' | 'blocks' | 'enables'

export interface IdeaConnection {
  id: string
  source_idea_id: string
  target_idea_id: string
  relationship: IdeaRelationship
  note: string | null
  created_by: string
  created_at: string
}

export interface Space {
  id: string
  name: string
  description: string | null
  icon: string | null
  color: string | null
  created_by: string
  created_at: string
}

export interface Task {
  id: string
  space_id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  assignee_id: string | null
  due_date: string | null
  position: number
  created_by: string
  created_at: string
  updated_at: string
  // joined
  assignee?: Profile
  labels?: Label[]
  comment_count?: number
}

export interface Label {
  id: string
  name: string
  color: string
}

export interface TaskLabel {
  task_id: string
  label_id: string
}

export interface Idea {
  id: string
  title: string
  body: string | null
  tags: string[]
  created_by: string
  created_at: string
  updated_at: string
  // joined
  author?: Profile
  comment_count?: number
}

export interface Comment {
  id: string
  task_id: string | null
  idea_id: string | null
  body: string
  author_id: string
  created_at: string
  // joined
  author?: Profile
}

export interface Activity {
  id: string
  entity_type: 'task' | 'idea' | 'space' | 'comment'
  entity_id: string
  action: string
  actor_id: string
  metadata: Record<string, unknown> | null
  created_at: string
  // joined
  actor?: Profile
}
