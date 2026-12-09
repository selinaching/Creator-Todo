import type { Platform, Priority, Project, ScheduleBlock, Task, TaskStatus, TaskType } from '../types'
import { DEFAULT_TEMPLATE_TITLES, PROJECT_COLORS, TEMPLATE_TASK_TYPES } from '../types'
import { offsetDate, uid } from '../utils'

const now = () => new Date().toISOString()

/** "c:-3" = 已完成、截止日期为今天前 3 天；"p:0" = 进行中、今天截止；"t:2" = 待开始、2 天后截止 */
function parseSpec(spec: string): { status: TaskStatus; dueOffset: number | null } {
  const [code, num] = spec.split(':')
  const status: TaskStatus =
    code === 'c' ? 'completed' : code === 'p' ? 'in_progress' : code === 'x' ? 'cancelled' : 'todo'
  return { status, dueOffset: num === undefined || num === '' ? null : Number(num) }
}

function priorityFor(index: number): Priority {
  if (index === 3) return 'urgent'
  if (index === 1 || index === 2) return 'high'
  return 'normal'
}

export function generateTasks(
  projectId: string,
  titles: readonly string[],
  types: TaskType[],
  specs: string[],
  createdAt: string,
): Task[] {
  return titles.map((title, index) => {
    const { status, dueOffset } = parseSpec(specs[index] ?? 't:')
    const dueDate = dueOffset === null ? null : offsetDate(dueOffset)
    const startDate = dueOffset === null ? null : offsetDate(dueOffset - 2)
    return {
      id: uid(),
      projectId,
      title,
      description: '',
      taskType: types[index] ?? 'other',
      status,
      priority: priorityFor(index),
      startDate,
      dueDate,
      completedAt: status === 'completed' ? (dueDate ? `${dueDate}T18:00:00.000Z` : createdAt) : null,
      createdAt,
      updatedAt: createdAt,
    }
  })
}

/** 新建项目时生成任务模板，日期留空；titles 来自用户在设置里自定义的节点，可增可减 */
export function createDefaultTemplateTasks(projectId: string, titles: readonly string[] = DEFAULT_TEMPLATE_TITLES): Task[] {
  const createdAt = now()
  return titles.map((title, index) => ({
    id: uid(),
    projectId,
    title,
    description: '',
    taskType: TEMPLATE_TASK_TYPES[index] ?? 'other',
    status: 'todo' as TaskStatus,
    priority: priorityFor(index),
    startDate: null,
    dueDate: null,
    completedAt: null,
    createdAt,
    updatedAt: createdAt,
  }))
}

export function createDemoData(): { projects: Project[]; tasks: Task[] } {
  const createdAt = now()
  const color = (index: number) => PROJECT_COLORS[index % PROJECT_COLORS.length].value
  const schedule = (label: string, start: number, end: number, colorIndex: number): ScheduleBlock => ({
    id: uid(),
    label,
    startDate: offsetDate(start),
    endDate: offsetDate(end),
    colorIndex,
  })

  const projects: Project[] = [
    {
      id: 'demo-dji',
      brand: 'DJI',
      product: 'Mini 4 Pro',
      cooperationType: '视频广告',
      cooperationRequirements: '60 秒竖屏短视频，突出轻量化与智能跟随，需包含真实航拍片段。',
      status: 'in_progress',
      notes: '品牌方希望 18 号前看到初版。',
      startDate: offsetDate(-12),
      launchDate: offsetDate(9),
      color: color(0),
      platform: 'douyin',
      customPrice: null,
      schedules: [schedule('竞品A排期', 7, 20, 0)],
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-sony',
      brand: 'Sony',
      product: 'Alpha 7C II',
      cooperationType: '产品测评',
      cooperationRequirements: '8 分钟深度测评，重点对比弱光表现与视频防抖。',
      status: 'in_progress',
      notes: '样机已收到，需在本周内确认脚本。',
      startDate: offsetDate(-8),
      launchDate: offsetDate(5),
      color: color(1),
      platform: 'bilibili',
      customPrice: null,
      schedules: [schedule('自有排期', 9, 13, 2)],
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-anker',
      brand: 'Anker',
      product: '100W 氮化镓充电器',
      cooperationType: '图文广告',
      cooperationRequirements: '小红书图文 9 图，主打多设备同时快充。',
      status: 'review',
      notes: '初版已提交，等待品牌反馈。',
      startDate: offsetDate(-15),
      launchDate: offsetDate(2),
      color: color(2),
      platform: 'xiaohongshu',
      customPrice: null,
      schedules: [schedule('竞品B排期', 7, 20, 1)],
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-logitech',
      brand: 'Logitech',
      product: 'MX Keys S',
      cooperationType: '视频广告',
      cooperationRequirements: '办公室场景短视频，强调静音敲击与多设备切换。',
      status: 'not_started',
      notes: '刚确认合作，等待产品寄达。',
      startDate: offsetDate(-2),
      launchDate: offsetDate(16),
      color: color(3),
      platform: 'douyin',
      customPrice: null,
      schedules: [],
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-insta360',
      brand: 'Insta360',
      product: 'X4',
      cooperationType: '视频广告',
      cooperationRequirements: '全景运动相机体验视频，已上线。',
      status: 'completed',
      notes: '结案完成，尾款已结。',
      startDate: offsetDate(-30),
      launchDate: offsetDate(-3),
      color: color(4),
      platform: 'bilibili',
      customPrice: null,
      schedules: [],
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-ugreen',
      brand: '绿联',
      product: '雷电 4 拓展坞',
      cooperationType: '其他',
      cooperationRequirements: '桌面搭配合集，等待品牌补寄配件。',
      status: 'paused',
      notes: '因样品延迟暂停，预计下周恢复。',
      startDate: offsetDate(-6),
      launchDate: offsetDate(12),
      color: color(0),
      platform: 'xiaohongshu',
      customPrice: null,
      schedules: [schedule('其他排期', 11, 15, 3)],
      createdAt,
      updatedAt: createdAt,
    },
  ]

  const tasks: Task[] = [
    ...generateTasks('demo-dji', DEFAULT_TEMPLATE_TITLES, TEMPLATE_TASK_TYPES, ['c:-3', 'c:-1', 'p:0', 't:2'], createdAt),
    ...generateTasks('demo-sony', DEFAULT_TEMPLATE_TITLES, TEMPLATE_TASK_TYPES, ['c:-2', 'p:0', 't:1', 't:5'], createdAt),
    ...generateTasks('demo-anker', DEFAULT_TEMPLATE_TITLES, TEMPLATE_TASK_TYPES, ['c:-6', 'c:-2', 'p:1', 't:2'], createdAt),
    ...generateTasks('demo-logitech', DEFAULT_TEMPLATE_TITLES, TEMPLATE_TASK_TYPES, ['t:3', 't:5', 't:7', 't:16'], createdAt),
    ...generateTasks('demo-insta360', DEFAULT_TEMPLATE_TITLES, TEMPLATE_TASK_TYPES, ['c:-20', 'c:-18', 'c:-10', 'c:-3'], createdAt),
    ...generateTasks('demo-ugreen', DEFAULT_TEMPLATE_TITLES, TEMPLATE_TASK_TYPES, ['c:-6', 't:1', 't:', 't:12'], createdAt),
  ]

  return { projects, tasks }
}
