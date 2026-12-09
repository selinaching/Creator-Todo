import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import type { Project, ProjectStatus } from '../../types'
import { PLATFORM_META } from '../../types'
import { useAppStore } from '../../store/useAppStore'
import { ProjectStatusBadge } from '../ui/Badge'
import { EmptyState } from '../ui/EmptyState'
import { Modal } from '../ui/Modal'
import { fmt } from '../../utils'

interface SearchModalProps {
  open: boolean
  onClose: () => void
}

/** 排序权重：进行中的项目优先 */
const STATUS_ORDER: Record<ProjectStatus, number> = {
  in_progress: 0,
  not_started: 1,
  review: 2,
  paused: 3,
  completed: 4,
  cancelled: 5,
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const navigate = useNavigate()
  const projects = useAppStore((s) => s.projects)
  const [query, setQuery] = useState('')

  /** 只搜索广告项目：按品牌 / 产品 / 平台名模糊匹配 */
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return projects
      .filter((project) => {
        const meta = PLATFORM_META[project.platform]
        const haystack = [project.brand, project.product, meta?.label]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(q)
      })
      .sort((a, b) => {
        const sa = STATUS_ORDER[a.status] ?? 9
        const sb = STATUS_ORDER[b.status] ?? 9
        if (sa !== sb) return sa - sb
        return (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
      })
  }, [query, projects])

  return (
    <Modal open={open} onClose={onClose} title="搜索项目">
      <div className="relative">
        <Search
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
        />
        <input
          autoFocus
          className="field-input !pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="输入品牌或产品关键词"
          aria-label="搜索项目关键词"
        />
      </div>

      <div className="mt-4">
        {!query.trim() ? (
          <p className="py-8 text-center text-sm text-ink-400">输入关键词，模糊检索广告项目</p>
        ) : results.length === 0 ? (
          <EmptyState title="没有找到相关项目" description="换个品牌或产品关键词试试。" />
        ) : (
          <>
            <p className="mb-2 text-[11px] text-ink-400">找到 {results.length} 个相关项目</p>
            <div className="space-y-2">
              {results.map((project) => (
                <ProjectResult
                  key={project.id}
                  project={project}
                  onClick={() => {
                    onClose()
                    navigate(`/projects/${project.id}`)
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

function ProjectResult({ project, onClick }: { project: Project; onClick: () => void }) {
  const meta = PLATFORM_META[project.platform] ?? PLATFORM_META.douyin
  return (
    <div
      className="cursor-pointer rounded-xl border border-cream-200 bg-white p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onClick()
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
            style={{ backgroundColor: meta.bg, color: meta.text }}
          >
            {meta.short}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink-900">
              {project.brand} · {project.product}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-ink-400">
              {meta.label} · {fmt(project.startDate)}
            </p>
          </div>
        </div>
        <ProjectStatusBadge status={project.status} />
      </div>
    </div>
  )
}
