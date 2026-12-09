import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderPlus, Search } from 'lucide-react'
import { ProjectCard } from '../../components/cards/ProjectCard'
import { ProjectForm } from '../../components/forms/ProjectForm'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../components/ui/Toast'
import { useAppStore } from '../../store/useAppStore'
import type { Project, ProjectInput, ProjectStatus } from '../../types'
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_OPTIONS } from '../../types'

type SortKey = 'updated' | 'launch' | 'brand'

export function ProjectsPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const defaultTemplate = useAppStore((s) => s.settings.defaultTemplate)
  const addProject = useAppStore((s) => s.addProject)
  const updateProject = useAppStore((s) => s.updateProject)
  const deleteProject = useAppStore((s) => s.deleteProject)

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ProjectStatus | 'all'>('all')
  const [sort, setSort] = useState<SortKey>('updated')
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = projects.filter((p) => {
      const matchQuery =
        !q ||
        p.brand.toLowerCase().includes(q) ||
        p.product.toLowerCase().includes(q) ||
        p.cooperationType.toLowerCase().includes(q)
      return matchQuery && (status === 'all' || p.status === status)
    })
    return [...list].sort((a, b) => {
      if (sort === 'brand') return a.brand.localeCompare(b.brand)
      if (sort === 'launch') return (b.launchDate ?? '').localeCompare(a.launchDate ?? '')
      return b.updatedAt.localeCompare(a.updatedAt)
    })
  }, [projects, query, status, sort])

  const create = (input: ProjectInput, useTemplate: boolean) => {
    const project = addProject(input, useTemplate)
    setCreateOpen(false)
    showToast(`「${project.brand}」项目已创建`, 'success')
    navigate(`/projects/${project.id}`)
  }

  const saveEdit = (input: ProjectInput) => {
    if (!editing) return
    updateProject(editing.id, input)
    setEditing(null)
    showToast('项目信息已更新', 'success')
  }

  return (
    <div className="space-y-5">
      <section>
        <h2 className="text-2xl font-bold tracking-tight text-ink-900">广告</h2>
        <p className="mt-1 text-sm text-ink-500">共 {projects.length} 个广告合作项目</p>
      </section>

      <section className="space-y-3">
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            className="field-input pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索品牌、产品或合作类型"
          />
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <FilterChip active={status === 'all'} onClick={() => setStatus('all')}>
            全部
          </FilterChip>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <FilterChip key={s} active={status === s} onClick={() => setStatus(s)}>
              {PROJECT_STATUS_LABELS[s]}
            </FilterChip>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-ink-400">
            显示 {filtered.length} / {projects.length} 个项目
          </span>
          <select
            className="rounded-lg border border-cream-200 bg-white px-2.5 py-1.5 text-xs text-ink-600 outline-none focus:border-brand-500"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="排序方式"
          >
            <option value="updated">最近更新</option>
            <option value="launch">上线日期</option>
            <option value="brand">品牌名称</option>
          </select>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderPlus size={22} />}
          title={projects.length === 0 ? '还没有项目' : '没有匹配的项目'}
          description={
            projects.length === 0
              ? '创建第一个广告合作项目，自动生成标准任务清单。'
              : '试试调整搜索关键词或状态筛选。'
          }
          action={
            projects.length === 0 ? (
              <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
                新建项目
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              tasks={tasks}
              onClick={() => navigate(`/projects/${project.id}`)}
              onEdit={() => setEditing(project)}
              onDelete={() => setDeleting(project)}
            />
          ))}
        </div>
      )}

      {createOpen && (
        <Modal
          open
          onClose={() => setCreateOpen(false)}
          title="新建项目"
          subtitle="填写基础信息，可选择生成标准任务模板"
        >
          <ProjectForm
            defaultUseTemplate={defaultTemplate}
            onSubmit={create}
            onCancel={() => setCreateOpen(false)}
          />
        </Modal>
      )}

      {editing && (
        <Modal open onClose={() => setEditing(null)} title="编辑项目" subtitle={editing.brand}>
          <ProjectForm
            initial={editing}
            defaultUseTemplate={defaultTemplate}
            onSubmit={(input) => saveEdit(input)}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            deleteProject(deleting.id)
            showToast(`「${deleting.brand}」项目已删除`, 'success')
          }
        }}
        title="删除项目"
        message={`确定删除「${deleting?.brand ?? ''} · ${deleting?.product ?? ''}」吗？该项目的全部任务也会一并删除。`}
      />
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active
          ? 'border-brand-600 bg-brand-600 text-white'
          : 'border-cream-200 bg-white text-ink-600 hover:border-brand-300'
      }`}
    >
      {children}
    </button>
  )
}
