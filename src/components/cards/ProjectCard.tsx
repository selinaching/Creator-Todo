import { ArrowUpRight, CalendarDays, Pencil, Trash2 } from 'lucide-react'
import type { Project, Task } from '../../types'
import { PLATFORM_META } from '../../types'
import { deadlineText, fmtShort, nextDeadline, projectProgress } from '../../utils'
import { ProgressBar } from '../ui/ProgressBar'
import { ProjectStatusBadge } from '../ui/Badge'

interface ProjectCardProps {
  project: Project
  tasks: Task[]
  onClick: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function ProjectCard({ project, tasks, onClick, onEdit, onDelete }: ProjectCardProps) {
  const progress = projectProgress(tasks, project.id)
  const next = nextDeadline(tasks, project.id)
  const platform = PLATFORM_META[project.platform] ?? PLATFORM_META.douyin

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
      data-platform={project.platform}
      className="project-card card cursor-pointer p-4 transition-all hover:-translate-y-0.5 hover:shadow-float"
      style={{ backgroundColor: platform.bg, borderColor: platform.border }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[15px] font-semibold text-ink-900">{project.brand}</h3>
            <span
              className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
              style={{ backgroundColor: { douyin: '#161823', xiaohongshu: '#FF2442', bilibili: '#FB7299' }[project.platform], color: '#fff' }}
            >
              {platform.label}
            </span>
            <ArrowUpRight size={14} className="shrink-0 text-ink-300" />
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-500">{project.product}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ProjectStatusBadge status={project.status} />
          {onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              className="rounded-lg p-1 text-ink-400 hover:bg-brand-50 hover:text-brand-600"
              aria-label="编辑项目"
            >
              <Pencil size={14} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="rounded-lg p-1 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
              aria-label="删除项目"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-[11px] text-ink-500">
        <span>{project.cooperationType || '未指定类型'}</span>
        <span className="font-semibold text-brand-600">{progress}%</span>
      </div>
      <ProgressBar value={progress} className="mt-1.5" />

      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-cream-200 pt-3 text-[11px] text-ink-400">
        <span className="inline-flex items-center gap-1">
          <CalendarDays size={12} />
          {next ? deadlineText(next) : '暂无临近截止'}
        </span>
        {project.launchDate && <span>上线 {fmtShort(project.launchDate)}</span>}
      </div>
    </div>
  )
}
