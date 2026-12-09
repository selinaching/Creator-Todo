import { isSameDay, isWithinInterval, startOfDay, addDays } from 'date-fns'
import type { Project, Task } from '../types'
import { toDate } from '../utils'

const PRIORITY_ORDER: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 }

function active(t: Task): boolean {
  return t.status !== 'cancelled' && t.status !== 'completed'
}

export function todayTasks(tasks: Task[]): Task[] {
  const today = new Date()
  return tasks
    .filter((t) => t.status !== 'cancelled' && !!t.dueDate && isSameDay(toDate(t.dueDate)!, today))
    .sort((a, b) => {
      if ((a.status === 'completed') !== (b.status === 'completed')) {
        return a.status === 'completed' ? 1 : -1
      }
      return (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9)
    })
}

export function upcomingTasks(tasks: Task[], days = 7): Task[] {
  const start = startOfDay(new Date())
  const end = addDays(start, days)
  return tasks
    .filter((t) => {
      if (!active(t) || !t.dueDate) return false
      const d = toDate(t.dueDate)
      return !!d && isWithinInterval(d, { start: addDays(start, 1), end })
    })
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
}

export function overdueTasks(tasks: Task[]): Task[] {
  const today = startOfDay(new Date())
  return tasks
    .filter((t) => {
      if (!active(t) || !t.dueDate) return false
      const d = toDate(t.dueDate)
      return !!d && d < today
    })
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
}

export function tasksForDate(tasks: Task[], date: Date): Task[] {
  return tasks
    .filter((t) => !!t.dueDate && isSameDay(toDate(t.dueDate)!, date))
    .sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9))
}

export function activeProjects(projects: Project[]): Project[] {
  return projects.filter((p) => p.status === 'in_progress')
}

export function tasksForProject(tasks: Task[], projectId: string): Task[] {
  return tasks
    .filter((t) => t.projectId === projectId)
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      if (a.dueDate) return -1
      if (b.dueDate) return 1
      return a.title.localeCompare(b.title)
    })
}
