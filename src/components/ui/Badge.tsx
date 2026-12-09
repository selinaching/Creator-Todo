import type { Priority, ProjectStatus, TaskStatus, TaskType } from '../../types'
import {
  PRIORITY_LABELS,
  PROJECT_STATUS_LABELS,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
} from '../../types'

type Tone = 'slate' | 'blue' | 'amber' | 'emerald' | 'rose' | 'violet' | 'cyan' | 'orange'

const toneClass: Record<Tone, string> = {
  slate: 'bg-cream-100 text-ink-600',
  blue: 'bg-brand-50 text-brand-700',
  amber: 'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-600',
  violet: 'bg-violet-50 text-violet-700',
  cyan: 'bg-cyan-50 text-cyan-700',
  orange: 'bg-orange-50 text-orange-700',
}

export function Badge({ children, tone = 'slate' }: { children: React.ReactNode; tone?: Tone }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-4 ${toneClass[tone]}`}
    >
      {children}
    </span>
  )
}

const projectStatusTone: Record<ProjectStatus, Tone> = {
  not_started: 'slate',
  in_progress: 'blue',
  review: 'amber',
  completed: 'emerald',
  paused: 'orange',
  cancelled: 'rose',
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge tone={projectStatusTone[status]}>{PROJECT_STATUS_LABELS[status]}</Badge>
}

const taskStatusTone: Record<TaskStatus, Tone> = {
  todo: 'slate',
  in_progress: 'blue',
  completed: 'emerald',
  cancelled: 'rose',
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={taskStatusTone[status]}>{TASK_STATUS_LABELS[status]}</Badge>
}

const priorityTone: Record<Priority, Tone> = {
  low: 'slate',
  normal: 'slate',
  high: 'amber',
  urgent: 'rose',
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === 'normal' || priority === 'low') {
    return <span className="text-[11px] text-ink-400">{PRIORITY_LABELS[priority]}</span>
  }
  return <Badge tone={priorityTone[priority]}>{PRIORITY_LABELS[priority]}</Badge>
}

const taskTypeTone: Record<TaskType, Tone> = {
  outline: 'violet',
  script: 'cyan',
  shooting: 'orange',
  editing: 'blue',
  first_draft: 'amber',
  final_delivery: 'rose',
  launch: 'emerald',
  other: 'slate',
}

export function TaskTypeBadge({ type }: { type: TaskType }) {
  return <Badge tone={taskTypeTone[type]}>{TASK_TYPE_LABELS[type]}</Badge>
}

export const taskTypeDotColor: Record<TaskType, string> = {
  outline: '#8b5cf6',
  script: '#06b6d4',
  shooting: '#f97316',
  editing: '#3b82f6',
  first_draft: '#f59e0b',
  final_delivery: '#f43f5e',
  launch: '#10b981',
  other: '#94a3b8',
}
