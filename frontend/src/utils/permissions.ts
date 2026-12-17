import type { Group, Task } from '../api/types'

/** Creator, or an owner/admin of the task's group — mirrors the server's rule. */
export function canDeleteTask(task: Task, userId: number | undefined, groups: Group[]): boolean {
  if (userId === undefined) return false
  if (task.owner.id === userId) return true
  if (task.group === null) return false
  const role = groups.find((g) => g.id === task.group)?.members.find((m) => m.user.id === userId)?.role
  return role === 'owner' || role === 'admin'
}
