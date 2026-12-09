import {
  addDays,
  differenceInCalendarDays,
  format,
  isSameDay,
  isValid,
  parseISO,
  startOfDay,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'
import type { DateFormat, Project, Task } from '../types'

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const d = typeof value === 'string' ? parseISO(value) : value
  return isValid(d) ? d : null
}

export function toISODate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function fmt(
  value: string | Date | null | undefined,
  pattern: string = 'yyyy-MM-dd',
  fallback = '—',
): string {
  const d = toDate(value)
  if (!d) return fallback
  try {
    return format(d, pattern, { locale: zhCN })
  } catch {
    return format(d, 'yyyy-MM-dd')
  }
}

export function fmtShort(value: string | Date | null | undefined): string {
  const d = toDate(value)
  return d ? format(d, 'M月d日', { locale: zhCN }) : '—'
}

export function weekdayCN(value: string | Date): string {
  const d = toDate(value)
  return d ? format(d, 'EEEE', { locale: zhCN }) : ''
}

export function daysUntil(value: string | Date | null | undefined): number | null {
  const d = toDate(value)
  if (!d) return null
  return differenceInCalendarDays(startOfDay(d), startOfDay(new Date()))
}

export function isTodayValue(value: string | Date | null | undefined): boolean {
  const d = toDate(value)
  return d ? isSameDay(d, new Date()) : false
}

export function isOverdue(value: string | Date | null | undefined): boolean {
  const days = daysUntil(value)
  return days !== null && days < 0
}

export function greeting(): string {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

export function todayTip(): string {
  const tips = [
    '先完成最重要的一件事，其余的会顺理成章。',
    '把大问题拆成小任务，进度会比你想象得快。',
    '记得给审核和返工留出缓冲时间。',
    '每天推进一点点，交付日就不慌张。',
    '专注当下这一条任务，别同时追两只兔子。',
  ]
  return tips[new Date().getDate() % tips.length]
}

export function offsetDate(days: number): string {
  return toISODate(addDays(new Date(), days))
}

export function projectProgress(tasks: Task[], projectId: string): number {
  const list = tasks.filter((t) => t.projectId === projectId && t.status !== 'cancelled')
  if (list.length === 0) return 0
  const done = list.filter((t) => t.status === 'completed').length
  return Math.round((done / list.length) * 100)
}

export function nextDeadline(tasks: Task[], projectId: string): Task | null {
  const candidates = tasks
    .filter(
      (t) =>
        t.projectId === projectId &&
        t.status !== 'completed' &&
        t.status !== 'cancelled' &&
        !!t.dueDate,
    )
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
  return candidates[0] ?? null
}

export function deadlineText(task: Task | null): string {
  if (!task || !task.dueDate) return '暂无截止日期'
  const days = daysUntil(task.dueDate)
  if (days === 0) return '今天截止'
  if (days === 1) return '明天截止'
  if (days === -1) return '已逾期 1 天'
  if (days !== null && days < 0) return `已逾期 ${Math.abs(days)} 天`
  return `${fmtShort(task.dueDate)} 截止`
}

export function projectById(projects: Project[], id: string | undefined): Project | null {
  return projects.find((p) => p.id === id) ?? null
}

export function downloadJSON(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
