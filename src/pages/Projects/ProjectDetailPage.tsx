import { useState, useRef } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Clock3, Pencil, Plus, Trash2 } from 'lucide-react'
import { TaskForm } from '../../components/forms/TaskForm'
import { ProjectForm } from '../../components/forms/ProjectForm'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ProjectStatusBadge } from '../../components/ui/Badge'
import { useToast } from '../../components/ui/Toast'
import { useAppStore } from '../../store/useAppStore'
import { tasksForProject } from '../../store/selectors'
import type { ProjectInput, Task, TaskInput } from '../../types'
import { DEFAULT_TEMPLATE_TITLES, PROJECT_STATUS_LABELS } from '../../types'
import { deadlineText, fmt, nextDeadline, projectProgress } from '../../utils'

type TaskModal = { mode: 'create' } | { mode: 'edit'; task: Task } | null

function templateIndex(title: string): number {
  return (DEFAULT_TEMPLATE_TITLES as readonly string[]).indexOf(title)
}

function orderedTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if(a.sortOrder!==undefined||b.sortOrder!==undefined)return (a.sortOrder??9999)-(b.sortOrder??9999)
    const ia = templateIndex(a.title)
    const ib = templateIndex(b.title)
    if (ia >= 0 && ib >= 0) return ia - ib
    if (ia >= 0) return -1
    if (ib >= 0) return 1
    return (a.dueDate ?? '').localeCompare(b.dueDate ?? '')
  })
}

export function ProjectDetailPage() {
  const dragId=useRef<string|null>(null)
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { showToast } = useToast()

  /** 返回来源页：从 TODO / 日历进入就回到那里；直接打开详情页则回首页。 */
  const goBack = () => {
    if (location.key && location.key !== 'default') navigate(-1)
    else navigate('/')
  }
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const defaultTemplate = useAppStore((s) => s.settings.defaultTemplate)
  const toggleTaskComplete = useAppStore((s) => s.toggleTaskComplete)
  const updateTask = useAppStore((s) => s.updateTask)
  const addTask = useAppStore((s) => s.addTask)
  const deleteTask = useAppStore((s) => s.deleteTask)
  const updateProject = useAppStore((s) => s.updateProject)
  const deleteProject = useAppStore((s) => s.deleteProject)

  const moveTask=(from:string|null,to:string)=>{
    const list=orderedTasks(tasks.filter(t=>t.projectId===id)),a=list.findIndex(t=>t.id===from),b=list.findIndex(t=>t.id===to)
    if(a<0||b<0||a===b)return
    const positions=new Map(Array.from(document.querySelectorAll<HTMLElement>('[data-sort-id]'),el=>[el.dataset.sortId!,el.getBoundingClientRect().top]))
    list.splice(b,0,list.splice(a,1)[0]);list.forEach((t,i)=>updateTask(t.id,{sortOrder:i}))
    requestAnimationFrame(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;document.querySelectorAll<HTMLElement>('[data-sort-id]').forEach(el=>{const old=positions.get(el.dataset.sortId!);if(old!==undefined)el.animate([{transform:`translateY(${old-el.getBoundingClientRect().top}px)`},{transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'})})})
  }
  const [taskModal, setTaskModal] = useState<TaskModal>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [editProjectOpen, setEditProjectOpen] = useState(false)
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false)

  const project = projects.find((p) => p.id === id)

  if (!project) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="项目不存在或已被删除"
          description="可能链接已失效，请返回项目列表查看。"
          action={
            <button type="button" className="btn-primary" onClick={goBack}>
              返回上一页
            </button>
          }
        />
      </div>
    )
  }

  const projectTasks = orderedTasks(tasksForProject(tasks, project.id))
  const counted = projectTasks.filter((t) => t.status !== 'cancelled')
  const done = counted.filter((t) => t.status === 'completed').length
  const progress = projectProgress(tasks, project.id)
  const next = nextDeadline(tasks, project.id)

  const submitTask = (input: TaskInput) => {
    if (taskModal?.mode === 'edit') {
      updateTask(taskModal.task.id, input)
      showToast('任务已更新', 'success')
    } else {
      addTask(input)
      showToast('任务已添加', 'success')
    }
    setTaskModal(null)
  }

  const saveProject = (input: ProjectInput) => {
    updateProject(project.id, input)
    setEditProjectOpen(false)
    showToast('项目信息已更新', 'success')
  }

  return (
    <div className="space-y-5">
      <button type="button" className="btn-ghost -ml-2" onClick={goBack}>
        <ArrowLeft size={16} /> 返回
      </button>

      <section className="card p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-bold tracking-tight text-ink-900">{project.brand}</h2>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="mt-1 text-sm text-ink-500">{project.product}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              className="rounded-lg p-2 text-ink-400 hover:bg-brand-50 hover:text-brand-600"
              onClick={() => setEditProjectOpen(true)}
              aria-label="编辑项目"
            >
              <Pencil size={17} />
            </button>
            <button
              type="button"
              className="rounded-lg p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
              onClick={() => setDeleteProjectOpen(true)}
              aria-label="删除项目"
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-cream-50 p-3.5 text-center">
          <Stat label="整体进度" value={`${progress}%`} accent />
          <Stat label="已完成任务" value={`${done}/${counted.length}`} />
          <Stat label="下一个节点" value={next ? deadlineText(next).replace(' 截止', '') : '—'} small />
        </div>
        <ProgressBar value={progress} className="mt-3.5" />
      </section>

      <section className="card p-5">
        <h3 className="section-title mb-3">项目信息</h3>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Info label="合作类型" value={project.cooperationType || '—'} />
          <Info label="当前状态" value={PROJECT_STATUS_LABELS[project.status]} />
          <Info label="合作确认日期" value={fmt(project.startDate)} />
          <Info label="内容上线日期" value={fmt(project.launchDate)} />
          <Info label="合作需求" value={project.cooperationRequirements || '—'} wide />
          <Info label="项目备注" value={project.notes || '—'} wide />
        </dl>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="section-title">任务列表</h3>
          <button
            type="button"
            className="btn-secondary !py-2"
            onClick={() => setTaskModal({ mode: 'create' })}
          >
            <Plus size={15} /> 新增任务
          </button>
        </div>

        {projectTasks.length === 0 ? (
          <EmptyState title="还没有任务" description="可以手动添加任务，或在新建项目时生成标准模板。" />
        ) : (
          <div className="card divide-y divide-cream-200">
            {projectTasks.map((task) => (
              <div key={task.id} data-sort-id={task.id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();moveTask(dragId.current,task.id)}} className="flex items-center gap-3 px-3.5 py-3">
                <button
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
                  disabled={task.status === 'cancelled'}
                  className={`relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 after:absolute after:-inset-[3px] after:content-[''] ${
                    task.status === 'completed'
                      ? 'border-slateblue-600 bg-slateblue-600 text-white'
                      : task.status === 'cancelled'
                        ? 'border-cream-200 bg-cream-100'
                        : 'border-ink-300 hover:border-slateblue-500'
                  }`}
                  aria-label="切换完成状态"
                >
                  {task.status === 'completed' && <Check size={12} strokeWidth={3} />}
                </button>
                <p
                  className={`min-w-0 flex-1 truncate text-sm font-medium ${
                    task.status === 'completed' || task.status === 'cancelled'
                      ? 'text-ink-400 line-through'
                      : 'text-ink-800'
                  }`}
                >
                  {task.title}
                </p>
                {task.dueDate && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-ink-400">
                    <Clock3 size={11} /> {fmt(task.dueDate, 'M月d日')}
                  </span>
                )}
                <div className="flex shrink-0 gap-0.5">
                  <button type="button" draggable className="project-drag-handle" aria-label={`拖动排序${task.title}`} onDragStart={()=>{dragId.current=task.id}} onPointerDown={e=>{if(e.pointerType==='mouse')return;dragId.current=task.id;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{if(e.pointerType==='mouse')return;const hit=document.elementsFromPoint(e.clientX,e.clientY).map(el=>el.closest<HTMLElement>('[data-sort-id]')).find(Boolean);if(hit)moveTask(dragId.current,hit.dataset.sortId!)}} onKeyDown={e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();const i=projectTasks.findIndex(t=>t.id===task.id),other=projectTasks[i+(e.key==='ArrowUp'?-1:1)];if(other)moveTask(task.id,other.id)}}>⠿</button>
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-brand-50 hover:text-brand-600"
                    onClick={() => setTaskModal({ mode: 'edit', task })}
                    aria-label="编辑任务"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                    onClick={() => setDeletingTask(task)}
                    aria-label="删除任务"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {taskModal && (
        <Modal
          open
          onClose={() => setTaskModal(null)}
          title={taskModal.mode === 'create' ? '新增任务' : '编辑任务'}
          subtitle={project.brand}
        >
          <TaskForm
            projectId={project.id}
            initial={taskModal.mode === 'edit' ? taskModal.task : null}
            onSubmit={submitTask}
            onCancel={() => setTaskModal(null)}
          />
        </Modal>
      )}

      {editProjectOpen && (
        <Modal open onClose={() => setEditProjectOpen(false)} title="编辑项目">
          <ProjectForm
            initial={project}
            defaultUseTemplate={defaultTemplate}
            onSubmit={saveProject}
            onCancel={() => setEditProjectOpen(false)}
          />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => {
          if (deletingTask) {
            deleteTask(deletingTask.id)
            showToast('任务已删除', 'success')
          }
        }}
        title="删除任务"
        message={`确定删除任务「${deletingTask?.title ?? ''}」吗？`}
      />

      <ConfirmDialog
        open={deleteProjectOpen}
        onClose={() => setDeleteProjectOpen(false)}
        onConfirm={() => {
          deleteProject(project.id)
          showToast('项目已删除', 'success')
          goBack()
        }}
        title="删除项目"
        message={`确定删除「${project.brand} · ${project.product}」吗？该项目的全部任务也会一并删除。`}
      />
    </div>
  )
}

function Stat({
  label,
  value,
  accent,
  small,
}: {
  label: string
  value: string
  accent?: boolean
  small?: boolean
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] text-ink-400">{label}</p>
      <p
        className={`mt-1 truncate font-semibold ${small ? 'text-xs' : 'text-lg'} ${
          accent ? 'text-brand-600' : 'text-ink-800'
        }`}
        title={value}
      >
        {value}
      </p>
    </div>
  )
}

function Info({
  label,
  value,
  wide,
}: {
  label: string
  value: string
  wide?: boolean
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-[11px] text-ink-400">{label}</dt>
      <dd className="mt-0.5 text-sm leading-relaxed text-ink-700">{value}</dd>
    </div>
  )
}
