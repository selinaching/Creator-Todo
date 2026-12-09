import { ReorderTasks } from '../../components/tasks/ReorderTasks'
import { Odometer } from '../../components/ui/Odometer'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  eachDayOfInterval,
  endOfWeek,
  format,
  isSameDay,
  isToday,
  isWithinInterval,
  startOfWeek,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { CalendarDays, ChevronRight, CircleCheckBig, ListTodo, RefreshCw, Sparkles } from 'lucide-react'
import { ProjectCard } from '../../components/cards/ProjectCard'
import { TaskCard } from '../../components/cards/TaskCard'
import { TaskListModal } from '../../components/tasks/TaskListModal'
import { EmptyState } from '../../components/ui/EmptyState'
import type { Task } from '../../types'
import { activeProjects, upcomingTasks, overdueTasks } from '../../store/selectors'
import { useAppStore } from '../../store/useAppStore'
import { daysUntil, fmt, toDate, weekdayCN } from '../../utils'

const PRIORITY_ORDER: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 }

function weekTasks(tasks: Task[]): Task[] {
  const now = new Date()
  const start = startOfWeek(now, { weekStartsOn: 1 })
  const end = endOfWeek(now, { weekStartsOn: 1 })
  return tasks
    .filter((task) => {
      if (task.status === 'cancelled' || !task.dueDate) return false
      const due = toDate(task.dueDate)
      return due ? isWithinInterval(due, { start, end }) : false
    })
    .sort((a, b) => {
      if ((a.status === 'completed') !== (b.status === 'completed')) {
        return a.status === 'completed' ? 1 : -1
      }
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      return (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9)
    })
}

/** 突出显示数字的文案片段（big 用于问候语中进一步放大数字） */
function Highlight({ children, big }: { children: ReactNode; big?: boolean }) {
  return (
    <span
      className={`mx-0.5 inline-flex min-w-[1.4em] items-center justify-center rounded-lg bg-white/90 px-1.5 font-black text-slateblue-800 shadow-sm ${
        big ? 'hero-number' : 'py-0.5'
      }`}
    >
      {children}
    </span>
  )
}

export function TodayPage() {
  const navigate = useNavigate()
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const settings = useAppStore((s) => s.settings)
  const toggleTaskComplete = useAppStore((s) => s.toggleTaskComplete)

  const [listModal, setListModal] = useState<'week' | 'upcoming' | null>(null)
  const [selectedDay, setSelectedDay] = useState(() => new Date())
  /** 问候语一次只显示一句，点击切换 */
  const [greetingIndex, setGreetingIndex] = useState(0)

  const weekly = weekTasks(tasks)
  const visibleWeekly = settings.showCompletedToday
    ? weekly
    : weekly.filter((t) => t.status !== 'completed')
  const pendingWeekly = weekly.filter((t) => t.status !== 'completed')
  const doneCount = weekly.filter((t) => t.status === 'completed').length
  const progress = weekly.length ? Math.round((doneCount / weekly.length) * 100) : 0
  const upcoming = upcomingTasks(tasks, settings.upcomingDays)
  const inProgress = activeProjects(projects)

  const todayPending = pendingWeekly.filter((t) => {
    const due = toDate(t.dueDate)
    return due && isSameDay(due, new Date())
  })

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 })
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd })
  const weekRange = `${fmt(weekStart, 'M/d')} - ${fmt(weekEnd, 'M/d')}`

  const dayTasks = visibleWeekly.filter((task) => {
    const due = toDate(task.dueDate)
    return task.status !== 'completed' && due && isSameDay(due, selectedDay)
  })

  const openProject = (projectId: string) => navigate(`/projects/${projectId}`)

  /** 动态状态文案（数字突出） */
  const statusLine: ReactNode =
    todayPending.length === 0 ? (
      <>今日无事，安心睡大觉～</>
    ) : (
      <>
        今天有<Highlight big>{<Odometer value={todayPending.length} />}</Highlight>项 ddl，
        <br />
        抓紧时间啦！
      </>
    )
  const weekLine: ReactNode =
    pendingWeekly.length === 0 ? (
      <>本周任务已完成，开始放假！</>
    ) : (
      <>
        本周还有<Highlight big>{<Odometer value={pendingWeekly.length} />}</Highlight>项任务要完成，
        <br />
        同志仍需努力～
      </>
    )

  return (
    <div className="today-page space-y-5">
      {/* 顶部桃橙渐变 Hero：动态问候 + 日历条 */}
      <section className="hero-glass relative overflow-hidden rounded-[28px] px-5 pb-5 pt-4 shadow-card">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-700/70">
          {fmt(new Date(), settings.dateFormat)} · {weekdayCN(new Date())}
        </p>
        <button
          type="button"
          onClick={() => setGreetingIndex((i) => (i + 1) % 2)}
          className="mt-2 flex w-full items-start justify-between gap-2 text-left"
          aria-label="点击切换问候语"
        >
          <h2 className="text-[17px] font-bold leading-relaxed tracking-tight text-ink-900">
            {greetingIndex === 0 ? statusLine : weekLine}
          </h2>
          <span className="mt-0.5 flex shrink-0 items-center rounded-full bg-white/70 p-1.5 text-slateblue-700 shadow-sm">
            <RefreshCw size={12} />
          </span>
        </button>

        {/* 本周日历条（替换原搜索栏与菜单） */}
        <div className="no-scrollbar mt-4 flex gap-1 overflow-x-auto">
          {weekDays.map((day) => {
            const active = isSameDay(day, selectedDay)
            const today = isToday(day)
            const count = weekly.filter((task) => {
              const due = toDate(task.dueDate)
              return due && isSameDay(due, day)
            }).length
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`flex min-w-0 flex-1 flex-col items-center rounded-2xl px-1 py-2.5 transition-colors ${
                  active
                    ? 'bg-slateblue-800 text-white shadow-sm'
                    : today
                      ? 'bg-slateblue-100 text-slateblue-700'
                      : 'bg-white/60 text-ink-500 hover:bg-white'
                }`}
              >
                <span className={`text-[10px] ${active ? 'text-white/70' : 'text-ink-400'}`}>
                  {format(day, 'EEE', { locale: zhCN })}
                </span>
                <span className="mt-0.5 text-lg font-bold leading-6">{format(day, 'd')}</span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    count > 0 ? (active ? 'bg-sage-300' : 'bg-slateblue-500') : 'bg-transparent'
                  }`}
                />
              </button>
            )
          })}
        </div>
      </section>

      {overdueTasks(tasks).length > 0 && <section>
        <h3 className="section-title mb-2.5 text-amber-800">逾期未完成 · {overdueTasks(tasks).length}</h3>
        <div className="space-y-2">{overdueTasks(tasks).map(task => <TaskCard key={task.id} task={task} project={projects.find(p => p.id === task.projectId)} onToggle={toggleTaskComplete} onClick={() => openProject(task.projectId)} />)}</div>
      </section>}

      {/* 选中日期的任务 */}
      <section className={`today-tasks-section ${dayTasks.length ? 'has-tasks' : 'is-empty'}`}>
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListTodo size={17} className="text-slateblue-600" />
            <h3 className="section-title">{isToday(selectedDay) ? '今天要做' : `${fmt(selectedDay, 'M月d日')} 的任务`}</h3>
            <span className="rounded-md bg-cream-100 px-1.5 py-0.5 text-[11px] font-medium text-ink-500">
              {dayTasks.length}
            </span>
          </div>
          <button type="button" className="link-more" onClick={() => setListModal('week')}>
            本周全部 <ChevronRight size={13} />
          </button>
        </div>
        {dayTasks.length === 0 ? (
          <div className="quiet-day" role="status"><span className="quiet-day-icon" aria-hidden="true">🎉</span><p>今日无事<br /><span>看两个，不要圆子</span></p></div>
        ) : (
          <ReorderTasks tasks={dayTasks} projects={projects} onToggle={toggleTaskComplete} onOpen={openProject} />
        )}
      </section>

      {/* 接下来几天 */}
      <section className="upcoming-section">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays size={17} className="text-slateblue-600" />
            <h3 className="section-title">接下来几天</h3>
            <span className="text-[11px] text-ink-400">未来 {settings.upcomingDays} 天</span>
          </div>
          <button type="button" className="link-more" onClick={() => setListModal('upcoming')}>
            展开全部 <ChevronRight size={13} />
          </button>
        </div>
        {upcoming.length === 0 ? (
          <EmptyState title="近期没有到期任务" description="任务安排会出现在这里。" />
        ) : (
          <div className="card divide-y divide-cream-200 px-4">
            {upcoming.slice(0, 3).map((task) => {
              const project = projects.find((p) => p.id === task.projectId)
              const days = daysUntil(task.dueDate) ?? 0
              return (
                <button
                  type="button"
                  key={task.id}
                  onClick={() => openProject(task.projectId)}
                  className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-cream-50"
                >
                  <span className="upcoming-date flex w-11 shrink-0 flex-col items-center rounded-lg py-1">
                    <span className="text-[10px] leading-3">{days === 1 ? '明天' : `${days}天后`}</span>
                    <span className="text-[10px] leading-3">{fmt(task.dueDate, 'M/d')}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink-800">{task.title}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-ink-400">
                      {project ? `${project.brand} · ${project.product}` : '未知项目'}
                    </span>
                  </span>
                  <ChevronRight size={15} className="shrink-0 text-ink-300" />
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* 本周进度：进度条卡片 */}
      <section className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slateblue-100 text-slateblue-700">
              <CircleCheckBig size={19} />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink-900">本周进度</p>
              <p className="weekly-completed mt-0.5 text-sm text-ink-500">
                已完成 <Highlight>{doneCount}</Highlight> / {weekly.length} 项
              </p>
            </div>
          </div>
          <span className="text-2xl font-black tracking-tight text-slateblue-800">{progress}%</span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-cream-100">
          <div
            className="h-full rounded-full bg-slateblue-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      {/* 进行中的项目 */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={17} className="text-slateblue-600" />
            <h3 className="section-title">进行中的项目</h3>
          </div>
          <button type="button" className="link-more" onClick={() => navigate('/projects')}>
            全部 <ChevronRight size={13} />
          </button>
        </div>
        {inProgress.length === 0 ? (
          <EmptyState
            title="暂无进行中的项目"
            description="点击底部「录入」，用文字或语音新建项目后即可在这里查看。"
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {inProgress.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                tasks={tasks}
                onClick={() => openProject(project.id)}
              />
            ))}
          </div>
        )}
      </section>

      <TaskListModal
        open={listModal !== null}
        onClose={() => setListModal(null)}
        title={listModal === 'week' ? '本周任务' : '即将到期'}
        subtitle={
          listModal === 'week' ? `${weekRange} 的全部任务` : `未来 ${settings.upcomingDays} 天的全部任务`
        }
        tasks={listModal === 'week' ? visibleWeekly : upcoming}
        projects={projects}
        onToggle={toggleTaskComplete}
      />
    </div>
  )
}
