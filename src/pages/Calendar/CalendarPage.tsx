import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { CalendarRange, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { tasksForDate } from '../../store/selectors'
import { useAppStore } from '../../store/useAppStore'
import { SCHEDULE_COLORS, STAGE_COLORS, stageColorOf } from '../../types'
import type { Project, Task } from '../../types'
import { fmt, toDate } from '../../utils'

function colorOf(task: Task): string {
  return stageColorOf(task.taskType, task.title).color
}

/** 全局排期序号 → 颜色索引，保证日历上多个排期用不同颜色 */
function buildColorMap(projects: Project[]): Map<string, number> {
  const map = new Map<string, number>()
  let n = 0
  projects.forEach((p) => p.schedules.forEach((s) => map.set(s.id, n++ % SCHEDULE_COLORS.length)))
  return map
}

function scheduleMeta(colorIndex: number) {
  return SCHEDULE_COLORS[colorIndex] ?? SCHEDULE_COLORS[SCHEDULE_COLORS.length - 1]
}

/** 排期名称：品牌名称 + 产品名称 */
function scheduleText(brand: string, product: string): string {
  return `${brand} · ${product}`
}

interface ScheduleSpan {
  id: string
  label: string
  colorIndex: number
  start: Date
  end: Date
}

/** 某周内的一段排期横条（列区间 0-6 + 上下堆叠层 lane） */
interface WeekBar {
  id: string
  label: string
  colorIndex: number
  startCol: number
  endCol: number
  lane: number
}

/** 计算某一周内所有排期的横条：按日期起止跨列，重叠的排到不同 lane（上下分行） */
function barsForWeek(week: Date[], spans: ScheduleSpan[]): WeekBar[] {
  const weekStart = week[0]
  const weekEnd = week[week.length - 1]
  const bars: WeekBar[] = []

  spans.forEach((s) => {
    if (s.end < weekStart || s.start > weekEnd) return
    const startCol = Math.min(
      6,
      Math.max(0, Math.round((s.start.getTime() - weekStart.getTime()) / 86400000)),
    )
    const endCol = Math.min(
      6,
      Math.max(0, Math.round((s.end.getTime() - weekStart.getTime()) / 86400000)),
    )
    bars.push({ id: s.id, label: s.label, colorIndex: s.colorIndex, startCol, endCol, lane: 0 })
  })

  bars.sort((a, b) => a.startCol - b.startCol || a.endCol - b.endCol)

  // 贪心分配 lane：能放进已有 lane（不与末尾列冲突）就复用，否则新开一行
  const laneEnds: number[] = []
  bars.forEach((bar) => {
    let lane = laneEnds.findIndex((endCol) => endCol < bar.startCol)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(bar.endCol)
    } else {
      laneEnds[lane] = bar.endCol
    }
    bar.lane = lane
  })

  return bars
}

type ViewMode = 'month' | 'week'

/** 月视图布局参数（px）：日期区与横条区上下分离，横条只在自己的行内排布，
 *  既不遮挡日期数字/任务节点，也不会溢出到下一周。行高按当周横条层数动态计算。 */
const DATE_AREA = 38
const BAR_HEIGHT = 15
const BAR_GAP = 2
const BAR_STEP = BAR_HEIGHT + BAR_GAP
const ROW_BOTTOM_PAD = 4

export function CalendarPage() {
  const settings = useAppStore(s => s.settings)
  const templateTitles = settings.templateTitles
  const taskColor=(task:Task)=>{const index=templateTitles.indexOf(task.title);return settings.stageStyles?.['title:'+task.title]?.color ?? (index>=0?STAGE_COLORS[index % STAGE_COLORS.length].color:settings.stageStyles?.[stageColorOf(task.taskType,task.title).key]?.color ?? colorOf(task))}
  const stages = STAGE_COLORS.map(stage => ({...stage,...settings.stageStyles?.[stage.key]}))
  const navigate = useNavigate()
  const { showToast } = useToast()
  const tasks = useAppStore((s) => s.tasks)
  const projects = useAppStore((s) => s.projects)
  const toggleTaskComplete = useAppStore((s) => s.toggleTaskComplete)

  const [view, setView] = useState<ViewMode>('month')
  const [anchor, setAnchor] = useState(() => new Date())
  const [selected, setSelected] = useState(() => new Date())

  const scheduleColorMap = useMemo(() => buildColorMap(projects), [projects])

  /** 所有排期的连续时间跨度（跨周横条据此按周切段） */
  const spans = useMemo<ScheduleSpan[]>(
    () =>
      projects.flatMap((p) =>
        p.schedules.flatMap((s) => {
          const start = toDate(s.startDate)
          const end = toDate(s.endDate)
          if (!start || !end) return []
          return [
            {
              id: s.id,
              label: scheduleText(p.brand, p.product),
              colorIndex: scheduleColorMap.get(s.id) ?? 0,
              start,
              end,
            },
          ]
        }),
      ),
    [projects, scheduleColorMap],
  )

  const days = useMemo(() => {
    if (view === 'month') {
      const start = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 })
      const end = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 })
      return eachDayOfInterval({ start, end })
    }
    const start = startOfWeek(anchor, { weekStartsOn: 1 })
    const end = endOfWeek(anchor, { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [view, anchor])

  /** 按 7 天切分成周，月视图每周一行渲染横条 */
  const weeks = useMemo(() => {
    const result: Date[][] = []
    for (let i = 0; i < days.length; i += 7) result.push(days.slice(i, i + 7))
    return result
  }, [days])

  const selectedTasks = tasksForDate(tasks, selected)

  const shift = (direction: 1 | -1) => {
    setAnchor((prev) =>
      view === 'month'
        ? direction === 1
          ? addMonths(prev, 1)
          : subMonths(prev, 1)
        : direction === 1
          ? addWeeks(prev, 1)
          : subWeeks(prev, 1),
    )
  }

  const goToday = () => {
    const today = new Date()
    setAnchor(today)
    setSelected(today)
  }

  const title =
    view === 'month'
      ? format(anchor, 'yyyy年 M月', { locale: zhCN })
      : `${fmt(startOfWeek(anchor, { weekStartsOn: 1 }), 'M月d日')} - ${fmt(
          endOfWeek(anchor, { weekStartsOn: 1 }),
          'M月d日',
        )}`

  const toggle = (id: string) => {
    toggleTaskComplete(id)
    showToast('任务状态已更新', 'success')
  }

  /** 左时间点 + 右卡片的日程条目 */
  const renderAgendaItem = (task: Task, index: number) => {
    const base = stageColorOf(task.taskType, task.title)
    const stage = {...base,...settings.stageStyles?.[base.key],...settings.stageStyles?.['title:'+task.title],color:taskColor(task)}
    const project = projects.find((p) => p.id === task.projectId)
    const time = task.dueDate ? fmt(task.dueDate, 'HH:mm') : ''
    const displayTime = time && time !== '00:00' ? time : `${String(9 + index).padStart(2, '0')}:00`
    return (
      <button
        type="button"
        key={task.id}
        onClick={() => navigate(`/projects/${task.projectId}`)}
        className="flex w-full gap-3 text-left"
      >
        <div className="w-11 shrink-0 pt-3 text-right">
          <span className="text-[10px] font-semibold text-ink-500">{displayTime}</span>
        </div>
        <div className="relative flex-1 border-l-2 border-cream-200 pl-3">
          <span
            className="absolute -left-[5px] top-4 h-2 w-2 rounded-full ring-2 ring-white"
            style={{ backgroundColor: stage.color }}
          />
          <div className="mb-1.5 rounded-xl bg-white p-3 shadow-card transition-colors hover:bg-cream-50">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">{task.title}</p>
                <p className="mt-0.5 truncate text-[11px] text-ink-400">
                  {project ? `${project.brand} · ${project.product}` : '未知项目'}
                </p>
              </div>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{ backgroundColor: `${stage.color}22`, color: stage.color }}
              >
                {stage.label}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                  task.status === 'completed'
                    ? 'bg-emerald-50 text-emerald-600'
                    : task.status === 'in_progress'
                      ? 'bg-violet-50 text-violet-600'
                      : 'bg-cream-100 text-ink-500'
                }`}
              >
                {task.status === 'completed'
                  ? '已完成'
                  : task.status === 'in_progress'
                    ? '进行中'
                    : '待开始'}
              </span>
              <span className="flex items-center gap-1 text-[10px] text-ink-400">
                <Clock3 size={11} /> {displayTime}
              </span>
            </div>
          </div>
        </div>
      </button>
    )
  }

  return (
    <div className="calendar-page space-y-5">

      <section className="flex items-start justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-ink-900">日历</h2>
        <div className="flex rounded-xl border border-cream-200 bg-white p-1">
          {(['month', 'week'] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                view === mode ? 'bg-ink-800 text-white' : 'text-ink-500 hover:text-ink-800'
              }`}
            >
              {mode === 'month' ? '月' : '周'}
            </button>
          ))}
        </div>
      </section>

      {/* 周视图：横向日期条 */}
      {view === 'week' && (
        <section className="card p-3.5">
          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            {days.map((day) => {
              const active = isSameDay(day, selected)
              const today = isToday(day)
              const count = tasksForDate(tasks, day).length
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => setSelected(day)}
                  className={`flex min-w-0 flex-1 flex-col items-center rounded-2xl px-1 py-2.5 transition-colors ${
                    active
                      ? 'bg-brand-500 text-white shadow-sm'
                      : today
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-cream-50 text-ink-500 hover:bg-cream-100'
                  }`}
                >
                  <span className={`text-[10px] ${active ? 'text-white/80' : 'text-ink-400'}`}>
                    {format(day, 'EEE', { locale: zhCN })}
                  </span>
                  <span className="mt-0.5 text-lg font-bold leading-6">{format(day, 'd')}</span>
                  <span
                    className={`mt-1 h-1.5 w-1.5 rounded-full ${
                      count > 0 ? (active ? 'bg-white' : 'bg-brand-500') : 'bg-transparent'
                    }`}
                  />
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* 月视图：月份网格 + 跨日期连续排期横条 */}
      {view === 'month' && (
        <section className="card p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-200 text-ink-500 hover:bg-cream-50"
                onClick={() => shift(-1)}
                aria-label="上一月"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-200 text-ink-500 hover:bg-cream-50"
                onClick={() => shift(1)}
                aria-label="下一月"
              >
                <ChevronRight size={17} />
              </button>
              <span className="ml-1 text-sm font-semibold text-ink-800">{title}</span>
            </div>
            <button type="button" className="btn-ghost !px-2 !py-1.5 !text-xs" onClick={goToday}>
              今天
            </button>
          </div>

          {/* 图例上移：先节点图例，再排期图例 */}
          <div className="calendar-legend mb-3 rounded-2xl px-3 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-600">
                <Clock3 size={13} className="text-slateblue-600" /> 节点
              </span>
              {templateTitles.map((title,index)=>({key:title,label:title,description:title,color:settings.stageStyles?.['title:'+title]?.color ?? STAGE_COLORS[index % STAGE_COLORS.length].color})).map((stage) => (
                <span
                  key={stage.key}
                  className="calendar-legend-item inline-flex items-center gap-1.5 text-xs text-ink-600"
                  title={stage.description}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stage.color }} />
                  {stage.label}
                </span>
              ))}
            </div>

          </div>

          <div className="grid grid-cols-7 border-b border-cream-200 pb-2 text-center text-[11px] font-medium text-ink-400">
            {['一', '二', '三', '四', '五', '六', '日'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div>
            {weeks.map((week, wi) => {
              const bars = barsForWeek(week, spans)
              const laneCount = bars.reduce((max, b) => Math.max(max, b.lane + 1), 0)
              const rowHeight = DATE_AREA + laneCount * BAR_STEP + ROW_BOTTOM_PAD
              return (
                <div
                  key={wi}
                  className="relative border-b border-ink-50 last:border-b-0"
                  style={{ height: rowHeight }}
                >
                  {/* 日期格子（顶部日期区，高度固定，横条在下方独立区域） */}
                  <div className="grid grid-cols-7" style={{ height: DATE_AREA }}>
                    {week.map((day) => {
                      const dayTasks = tasksForDate(tasks, day)
                      const active = isSameDay(day, selected)
                      const today = isToday(day)
                      const outside = !isSameMonth(day, anchor)
                      return (
                        <button
                          type="button"
                          key={day.toISOString()}
                          onClick={() => setSelected(day)}
                          className={`relative flex flex-col items-center pt-1 transition-colors ${
                            active ? 'bg-brand-50/60' : 'hover:bg-cream-50'
                          } ${outside ? 'opacity-35' : ''}`}
                        >
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                              today
                                ? 'bg-brand-500 font-semibold text-white'
                                : active
                                  ? 'font-semibold text-brand-700'
                                  : 'text-ink-600'
                            }`}
                          >
                            {format(day, 'd')}
                          </span>
                          <span className="mt-0.5 flex max-w-full flex-wrap justify-center gap-0.5">
                            {dayTasks.slice(0, 4).map((task) => (
                              <span
                                key={task.id}
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: taskColor(task) }}
                                title={`${task.title} · ${settings.stageStyles?.[stageColorOf(task.taskType, task.title).key]?.label ?? stageColorOf(task.taskType, task.title).label}`}
                              />
                            ))}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* 排期横条层：在日期区下方的独立区域内跨日期连续，重叠排期上下分行，不遮挡任何内容 */}
                  {bars.map((bar) => {
                    const meta = scheduleMeta(bar.colorIndex)
                    return (
                      <div
                        key={bar.id}
                        className="pointer-events-none absolute left-0 right-0 flex items-center overflow-hidden rounded-md px-1.5"
                        title={bar.label}
                        style={{
                          top: DATE_AREA + bar.lane * BAR_STEP,
                          left: `calc(${(bar.startCol / 7) * 100}% + 2px)`,
                          width: `calc(${((bar.endCol - bar.startCol + 1) / 7) * 100}% - 4px)`,
                          height: BAR_HEIGHT,
                          backgroundColor: meta.color,
                          color: meta.text,
                        }}
                      >
                        <span className="truncate text-[9px] font-semibold leading-none">
                          {bar.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* 当日任务时间轴 */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarRange size={17} className="text-brand-600" />
            <h3 className="section-title">{fmt(selected, 'M月d日')} 的任务</h3>
            <span className="rounded-md bg-cream-200 px-1.5 py-0.5 text-[11px] font-medium text-ink-600">
              {selectedTasks.length}
            </span>
          </div>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-800 text-white shadow-sm"
            onClick={goToday}
            aria-label="回到今天"
          >
            <ChevronRight size={16} className="-rotate-90" />
          </button>
        </div>

        {selectedTasks.length === 0 ? (
          <EmptyState title="这一天没有任务" description="点击其他日期查看安排，或修改任务截止日期。" />
        ) : (
          <div className="space-y-2.5">
            {selectedTasks.map((task, index) => renderAgendaItem(task, index))}
          </div>
        )}
      </section>
    </div>
  )
}
