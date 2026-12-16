import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { apiClient, asList } from './client'
import type {
  AvailabilityWindow,
  BuddyRequest,
  Group,
  Notification,
  Paginated,
  ScheduleSuggestion,
  Task,
  TaskAttachment,
  TaskPriority,
  TaskStatus,
  UnscheduledTask,
} from './types'

/** The signed-in user's profile (shared via AuthContext). */
export function useCurrentUser() {
  const { user, loading } = useAuth()
  return { user, loading }
}

/** Groups the current user belongs to. */
export function useGroups() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(() => {
    setLoading(true)
    return apiClient
      .get<Paginated<Group>>('/api/groups/')
      .then((res) => setGroups(asList(res.data)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    refetch().catch(() => {})
  }, [refetch])

  return { groups, loading, refetch }
}

export type TaskScope = 'self' | number // 'self' or a group id

interface NewTaskInput {
  title: string
  description?: string
  group?: number | null
  assignee_id?: number | null
  priority?: TaskPriority
  due_date?: string | null
}

/** Tasks for a given scope ("self" or a specific group id), with mutation helpers. */
export function useTasks(scope: TaskScope) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(() => {
    setLoading(true)
    setError(null)
    const params = scope === 'self' ? { scope: 'self' } : { group: scope }
    return apiClient
      .get<Paginated<Task>>('/api/tasks/', { params })
      .then((res) => setTasks(asList(res.data)))
      .catch((err) => {
        if ([401, 403].includes(err?.response?.status)) {
          setError('not_authenticated')
        } else {
          setError('unknown')
        }
      })
      .finally(() => setLoading(false))
  }, [scope])

  useEffect(() => {
    refetch().catch(() => {})
  }, [refetch])

  const createTask = useCallback(
    async (input: NewTaskInput) => {
      await apiClient.post('/api/tasks/', {
        group: scope === 'self' ? null : scope,
        ...input,
      })
      await refetch()
    },
    [scope, refetch],
  )

  const updateTask = useCallback(
    async (id: number, patch: Partial<Pick<Task, 'status' | 'priority' | 'due_date' | 'title'>>) => {
      await apiClient.patch(`/api/tasks/${id}/`, patch)
      await refetch()
    },
    [refetch],
  )

  const setHidden = useCallback(
    async (id: number, hidden: boolean) => {
      await apiClient.post(`/api/tasks/${id}/${hidden ? 'hide' : 'unhide'}/`)
      await refetch()
    },
    [refetch],
  )

  const respondToAssignment = useCallback(
    async (id: number, decision: 'accept' | 'decline') => {
      await apiClient.post(`/api/tasks/${id}/${decision}/`)
      await refetch()
    },
    [refetch],
  )

  const toggleDone = useCallback(
    (task: Task) => updateTask(task.id, { status: task.status === 'done' ? 'todo' : 'done' } as { status: TaskStatus }),
    [updateTask],
  )

  return { tasks, loading, error, refetch, createTask, updateTask, setHidden, toggleDone, respondToAssignment }
}

/** Buddy connections: accepted buddies, incoming requests, and requests you've sent. */
export function useBuddies() {
  const [buddies, setBuddies] = useState<BuddyRequest[]>([])
  const [incoming, setIncoming] = useState<BuddyRequest[]>([])
  const [sent, setSent] = useState<BuddyRequest[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const [acceptedRes, incomingRes, sentRes] = await Promise.all([
        apiClient.get<Paginated<BuddyRequest>>('/api/buddies/requests/', { params: { status: 'accepted' } }),
        apiClient.get<Paginated<BuddyRequest>>('/api/buddies/requests/', {
          params: { status: 'pending', direction: 'received' },
        }),
        apiClient.get<Paginated<BuddyRequest>>('/api/buddies/requests/', {
          params: { status: 'pending', direction: 'sent' },
        }),
      ])
      setBuddies(asList(acceptedRes.data))
      setIncoming(asList(incomingRes.data))
      setSent(asList(sentRes.data))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch().catch(() => {})
  }, [refetch])

  const sendRequest = useCallback(
    async (toUsername: string) => {
      await apiClient.post('/api/buddies/requests/', { to_username: toUsername })
      await refetch()
    },
    [refetch],
  )

  const respond = useCallback(
    async (id: number, decision: 'accept' | 'decline') => {
      await apiClient.post(`/api/buddies/requests/${id}/${decision}/`)
      await refetch()
    },
    [refetch],
  )

  const cancelRequest = useCallback(
    async (id: number) => {
      await apiClient.delete(`/api/buddies/requests/${id}/`)
      await refetch()
    },
    [refetch],
  )

  return { buddies, incoming, sent, loading, sendRequest, respond, cancelRequest }
}

/** Unread-aware notification feed with mark-read helpers. */
export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(() => {
    setLoading(true)
    return apiClient
      .get<Paginated<Notification>>('/api/notifications/')
      .then((res) => setNotifications(asList(res.data)))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    refetch()
    // Light polling keeps the bell reasonably fresh without a websocket layer.
    const interval = setInterval(refetch, 30000)
    return () => clearInterval(interval)
  }, [refetch])

  const markRead = useCallback(
    async (id: number) => {
      await apiClient.post(`/api/notifications/${id}/read/`)
      await refetch()
    },
    [refetch],
  )

  const markAllRead = useCallback(async () => {
    await apiClient.post('/api/notifications/read-all/')
    await refetch()
  }, [refetch])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return { notifications, unreadCount, loading, markRead, markAllRead, refetch }
}

/** Weekly availability windows used by the Timeline planner. */
export function useAvailability() {
  const [windows, setWindows] = useState<AvailabilityWindow[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(() => {
    setLoading(true)
    return apiClient
      .get<Paginated<AvailabilityWindow>>('/api/timeline/availability/')
      .then((res) => setWindows(asList(res.data)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    refetch().catch(() => {})
  }, [refetch])

  const addWindow = useCallback(
    async (input: { weekday: number; start_time: string; end_time: string }) => {
      await apiClient.post('/api/timeline/availability/', input)
      await refetch()
    },
    [refetch],
  )

  const removeWindow = useCallback(
    async (id: number) => {
      await apiClient.delete(`/api/timeline/availability/${id}/`)
      await refetch()
    },
    [refetch],
  )

  return { windows, loading, addWindow, removeWindow }
}

/** Runs the greedy scheduler; returns suggestions the user can review before applying. */
export function useScheduleSuggestions() {
  const [suggestions, setSuggestions] = useState<ScheduleSuggestion[]>([])
  const [unscheduled, setUnscheduled] = useState<UnscheduledTask[]>([])
  const [loading, setLoading] = useState(false)
  const [applied, setApplied] = useState(false)

  const preview = useCallback(async () => {
    setLoading(true)
    setApplied(false)
    try {
      const res = await apiClient.post('/api/timeline/suggest/')
      setSuggestions(res.data.suggestions)
      setUnscheduled(res.data.unscheduled)
    } finally {
      setLoading(false)
    }
  }, [])

  const apply = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiClient.post('/api/timeline/suggest/?apply=true')
      setSuggestions(res.data.suggestions)
      setUnscheduled(res.data.unscheduled)
      setApplied(true)
    } finally {
      setLoading(false)
    }
  }, [])

  return { suggestions, unscheduled, loading, applied, preview, apply }
}

/** Attachments (≤5MB, enforced server-side) for a single task. */
export function useTaskAttachments(taskId: number) {
  const [attachments, setAttachments] = useState<TaskAttachment[]>([])
  const [loading, setLoading] = useState(true)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const refetch = useCallback(() => {
    setLoading(true)
    return apiClient
      .get<Paginated<TaskAttachment>>('/api/attachments/', { params: { task: taskId } })
      .then((res) => setAttachments(asList(res.data)))
      .finally(() => setLoading(false))
  }, [taskId])

  useEffect(() => {
    refetch().catch(() => {})
  }, [refetch])

  const upload = useCallback(
    async (file: File) => {
      setUploadError(null)
      const MAX_BYTES = 5 * 1024 * 1024
      if (file.size > MAX_BYTES) {
        setUploadError('Files must be 5 MB or smaller.')
        return
      }
      const form = new FormData()
      form.append('task', String(taskId))
      form.append('file', file)
      try {
        await apiClient.post('/api/attachments/', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        await refetch()
      } catch {
        setUploadError("Couldn't upload that file.")
      }
    },
    [taskId, refetch],
  )

  const remove = useCallback(
    async (id: number) => {
      await apiClient.delete(`/api/attachments/${id}/`)
      await refetch()
    },
    [refetch],
  )

  return { attachments, loading, uploadError, upload, remove }
}
