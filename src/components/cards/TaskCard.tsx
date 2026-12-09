import { confettiBurst } from '../ui/confetti'
import { Clock3 } from 'lucide-react'
import type { Project, Task } from '../../types'
import { daysUntil, fmtShort } from '../../utils'

interface TaskCardProps {
  task: Task
  project?: Project | null
  onToggle: (id: string) => void
  onClick?: () => void
  showProject?: boolean
}

export function TaskCard({ task, project, onToggle, onClick, showProject = true }: TaskCardProps) {
  const done = task.status === 'completed'
  const cancelled = task.status === 'cancelled'
  const days = daysUntil(task.dueDate)
  /** 仅「今天截止」显示红色紧急标签（原类型/优先级标签已按要求删除） */
  const urgent = !done && !cancelled && days === 0

  return (
    <div
      className={`task-row group flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
        cancelled
          ? 'border-cream-200 bg-cream-50/60 opacity-60'
          : 'border-cream-200 bg-white hover:border-brand-200 hover:bg-brand-50/30'
      } ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          if (!done) { try { confettiBurst(e.currentTarget) } catch { /* completion remains available */ } }
          if (!done && !matchMedia('(prefers-reduced-motion: reduce)').matches) { try { navigator.vibrate?.(18) } catch { /* haptics are optional */ } }
          onToggle(task.id)
        }}
        disabled={cancelled}
        aria-pressed={done}
        aria-label={done ? '标记为未完成' : '标记为已完成'}
        className={`animated-checkbox relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors after:absolute after:-inset-[3px] after:content-[''] ${
          cancelled
            ? 'cursor-not-allowed border-cream-200 bg-cream-100'
            : done
              ? 'border-brand-600 bg-brand-600 text-white'
              : 'border-ink-300 bg-white hover:border-brand-500'
        }`}
      >
        {done && <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" pathLength="1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {showProject && project && (
            <span className="truncate text-[11px] font-medium text-brand-600">{project.brand}</span>
          )}
          <span
            className={`truncate text-sm font-medium ${done ? 'text-ink-400 line-through' : 'text-ink-800'}`}
          >
            {task.title}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {urgent && (
            <span className="inline-flex shrink-0 items-center rounded-md bg-rose-500 px-1.5 py-0.5 text-[11px] font-semibold leading-4 text-white">
              紧急
            </span>
          )}
          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] ${
                urgent ? 'font-medium text-rose-600' : 'text-ink-400'
              }`}
            >
              <Clock3 size={11} />
              {fmtShort(task.dueDate)}
            </span>
          )}
        </div>
      </div>

      {task.dueDate && !done && !cancelled && (
        <span
          className={`shrink-0 self-center whitespace-nowrap text-[11px] ${
            urgent ? 'font-semibold text-rose-600' : 'text-ink-400'
          }`}
        >
          {days === 0
            ? '今天截止'
            : days === 1
              ? '明天截止'
              : days !== null && days < 0
                ? `逾期 ${Math.abs(days)} 天`
                : `${days} 天后`}
        </span>
      )}
    </div>
  )
}
