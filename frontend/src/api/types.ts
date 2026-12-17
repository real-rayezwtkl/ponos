export interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  avatar_url: string
  theme_mode: 'light' | 'dark' | 'system'
  accent_color: string
}

export interface Membership {
  id: number
  group: number
  user: User
  role: 'owner' | 'admin' | 'member'
  joined_at: string
}

export interface Group {
  id: number
  name: string
  description: string
  color: string
  created_by: number
  created_at: string
  members: Membership[]
  member_count: number
  task_count: number
}

export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'
export type AssignmentStatus = 'none' | 'pending' | 'accepted' | 'declined'

export interface Tag {
  id: number
  name: string
  color: string
  task_count?: number
}

export interface Task {
  id: number
  title: string
  description: string
  owner: User
  assignee: User | null
  suggested_by: User | null
  group: number | null
  status: TaskStatus
  priority: TaskPriority
  assignment_status: AssignmentStatus
  due_date: string | null
  estimated_minutes: number
  tags: Tag[]
  is_hidden: boolean
  created_at: string
  updated_at: string
}

export type BuddyStatus = 'pending' | 'accepted' | 'declined'

export interface BuddyRequest {
  id: number
  from_user: User
  to_user: User
  status: BuddyStatus
  created_at: string
  responded_at: string | null
}

export type NotificationVerb =
  | 'task_assigned'
  | 'task_accepted'
  | 'task_declined'
  | 'task_due_soon'
  | 'buddy_request'
  | 'buddy_accepted'
  | 'note_shared'

export interface Notification {
  id: number
  verb: NotificationVerb
  message: string
  related_task: number | null
  related_buddy_request: number | null
  related_group: number | null
  is_read: boolean
  created_at: string
}

export interface AvailabilityWindow {
  id: number
  weekday: number // 0=Monday .. 6=Sunday
  start_time: string // "HH:MM:SS"
  end_time: string
}

export interface ScheduleSuggestion {
  task_id: number
  title: string
  start_time: string
  end_time: string
}

export interface UnscheduledTask {
  task_id: number
  title: string
  due_date: string | null
}

export interface TaskAttachment {
  id: number
  task: number
  uploaded_by: User
  file: string
  original_name: string
  size_bytes: number
  content_type: string
  created_at: string
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
