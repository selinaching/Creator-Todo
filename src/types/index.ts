export type ProjectStatus =
  | 'not_started'
  | 'in_progress'
  | 'review'
  | 'completed'
  | 'paused'
  | 'cancelled'

export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'cancelled'

export type Priority = 'low' | 'normal' | 'high' | 'urgent'

/** 广告投放平台 */
export type Platform = 'douyin' | 'xiaohongshu' | 'bilibili'

/** 排期/排竞期：一个时间区间，用于日历高亮标注 */
export interface ScheduleBlock {
  id: string
  label: string
  startDate: string
  endDate: string
  /** 颜色在 SCHEDULE_COLORS 中的索引 */
  colorIndex: number
}

export type TaskType =
  | 'outline'
  | 'script'
  | 'shooting'
  | 'editing'
  | 'first_draft'
  | 'final_delivery'
  | 'launch'
  | 'other'

export interface Project {
  id: string
  brand: string
  product: string
  cooperationType: string
  cooperationRequirements: string
  status: ProjectStatus
  notes: string
  /** 合作确认日期 */
  startDate: string | null
  /** 内容上线日期 */
  launchDate: string | null
  /** 日历与项目卡片标记色 */
  color: string
  /** 投放平台 */
  platform: Platform
  /** 本条广告单独设置的实际报价（每条广告单价都可能不同）；为空则用平台默认价兜底 */
  customPrice: number | null
  /** 排期/排竞期区间 */
  schedules: ScheduleBlock[]
  createdAt: string
  updatedAt: string
}

export interface Task {
  sortOrder?: number
  id: string
  projectId: string
  title: string
  description: string
  taskType: TaskType
  status: TaskStatus
  priority: Priority
  startDate: string | null
  dueDate: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type DateFormat = 'yyyy-MM-dd' | 'MM/dd/yyyy' | 'dd MMM yyyy'

export interface Settings {
  stageStyles?: Record<string, {label: string; color: string}>
  dateFormat: DateFormat
  theme: 'light' | 'dark'
  defaultTemplate: boolean
  upcomingDays: number
  showCompletedToday: boolean
  /** 用户昵称（用于问候语） */
  userName: string
  /** 用户头像（data URL；为空时用默认头像） */
  avatar: string
  /** 各平台单条报价（可在设置里编辑） */
  platformPrices: Record<Platform, number>
  /** 自定义任务节点模板（新建项目时按此同步生成任务） */
  templateTitles: string[]
}

export interface ProjectInput {
  brand: string
  product: string
  cooperationType: string
  cooperationRequirements: string
  status: ProjectStatus
  notes: string
  startDate: string | null
  launchDate: string | null
  color: string
  platform: Platform
  customPrice: number | null
  schedules: ScheduleBlock[]
}

export interface TaskInput {
  projectId: string
  title: string
  description: string
  taskType: TaskType
  status: TaskStatus
  priority: Priority
  startDate: string | null
  dueDate: string | null
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  not_started: '待开始',
  in_progress: '进行中',
  review: '待审核',
  completed: '已完成',
  paused: '已暂停',
  cancelled: '已取消',
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: '待开始',
  in_progress: '进行中',
  completed: '已完成',
  cancelled: '已取消',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: '低',
  normal: '普通',
  high: '高',
  urgent: '紧急',
}

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  outline: '大纲',
  script: '脚本',
  shooting: '拍摄',
  editing: '剪辑',
  first_draft: '初版交付',
  final_delivery: '最终交付',
  launch: '内容上线',
  other: '其他',
}

export const TASK_TYPE_OPTIONS = Object.keys(TASK_TYPE_LABELS) as TaskType[]

export const COOPERATION_TYPES = ['视频广告', '图文广告', '产品测评', '其他'] as const

export const PROJECT_STATUS_OPTIONS = Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]
export const TASK_STATUS_OPTIONS = Object.keys(TASK_STATUS_LABELS) as TaskStatus[]
export const PRIORITY_OPTIONS = Object.keys(PRIORITY_LABELS) as Priority[]

/** 5 个原始项目颜色，用于日历与卡片标记 */
export const PROJECT_COLORS = [
  { name: '品牌蓝', value: '#3b82f6' },
  { name: '青绿', value: '#10b981' },
  { name: '琥珀橙', value: '#f59e0b' },
  { name: '紫罗兰', value: '#8b5cf6' },
  { name: '珊瑚红', value: '#f43f5e' },
] as const

/** 日历颜色按制作节点（进度）分类，复用 5 个原始色板。 */
export interface StageColor {
  key: string
  label: string
  description: string
  color: string
  /** 命中该节点时，任务标题中包含的关键词 */
  keywords: string[]
}

export const STAGE_COLORS: StageColor[] = [
  {
    key: 'script',
    label: '完成脚本日',
    description: '脚本撰写/确认节点',
    color: '#839E7E',
    keywords: ['脚本', '大纲', '文案'],
  },
  {
    key: 'first_draft',
    label: '要交初稿日',
    description: '初版交付/提交节点',
    color: '#C49B70',
    keywords: ['初稿', '初版', '提交'],
  },
  {
    key: 'editing',
    label: '修改初稿日',
    description: '修改/剪辑节点',
    color: '#E2928E',
    keywords: ['修改', '剪辑', '返工'],
  },
  {
    key: 'launch',
    label: '发布视频日',
    description: '上线/发布节点',
    color: '#628A7C',
    keywords: ['发布', '上线', '视频'],
  },
  {
    key: 'other',
    label: '其他节点',
    description: '拍摄及其他进度',
    color: '#A69A90',
    keywords: [],
  },
]

/** 根据任务类型与标题推断所属制作节点颜色（供日历着色）。 */
export function stageColorOf(taskType: TaskType, title: string): StageColor {
  const direct: Partial<Record<TaskType, string>> = {
    outline: 'script',
    script: 'script',
    first_draft: 'first_draft',
    final_delivery: 'first_draft',
    editing: 'editing',
    shooting: 'other',
    launch: 'launch',
  }
  const key = direct[taskType]
  if (key) return STAGE_COLORS.find((s) => s.key === key) ?? STAGE_COLORS[4]
  const matched = STAGE_COLORS.find((s) => s.keywords.some((word) => title.includes(word)))
  return matched ?? STAGE_COLORS[4]
}

/** 4 个标准制作节点（同时作为默认任务模板） */
export const DEFAULT_TEMPLATE_TITLES = ['完成脚本', '提交初稿', '修改初稿', '发布视频'] as const

/** 模板任务对应的类型标记 */
export const TEMPLATE_TASK_TYPES: TaskType[] = ['script', 'first_draft', 'editing', 'launch']

export const DATE_FORMAT_LABELS: Record<DateFormat, string> = {
  'yyyy-MM-dd': '2026-12-08',
  'MM/dd/yyyy': '12/08/2026',
  'dd MMM yyyy': '08 12月 2026',
}

/** 平台定义、单条报价与卡片配色 */
export const PLATFORM_META: Record<
  Platform,
  { label: string; short: string; price: number; bg: string; text: string; border: string }
> = {
  douyin: {
    label: '抖音',
    short: '抖',
    price: 20000,
    bg: '#E8EDF4',
    text: '#5E7892',
    border: '#A7B7C6',
  },
  xiaohongshu: {
    label: '小红书',
    short: '红',
    price: 25000,
    bg: '#EFE9E2',
    text: '#8E7A5E',
    border: '#C9B49B',
  },
  bilibili: {
    label: 'B站',
    short: 'B',
    price: 2000,
    bg: '#E7EEE3',
    text: '#6E8A5E',
    border: '#BDCFAA',
  },
}

export const PLATFORM_OPTIONS = Object.keys(PLATFORM_META) as Platform[]

/** 排期高亮色板（同一时间段的不同排期区分用，按序号循环分配） */
export const SCHEDULE_COLORS = [
  { name: '鼠尾草', color: '#D8E3D3', text: '#465E40' },
  { name: '粉陶', color: '#F2D3D0', text: '#844C48' },
  { name: '暖沙', color: '#E8DDCF', text: '#705A40' },
  { name: '雾绿', color: '#CCDFD7', text: '#3C6255' },
  { name: '燕麦', color: '#EAE3D6', text: '#6B6149' },
  { name: '玫瑰米', color: '#E6D6D2', text: '#755B55' },
]

/** 平台默认报价表（可被设置覆盖） */
export const DEFAULT_PLATFORM_PRICES: Record<Platform, number> = {
  douyin: 20000,
  xiaohongshu: 25000,
  bilibili: 2000,
}

/** 单个项目的预估收入：优先用项目自定义报价，否则用平台报价 */
export function projectRevenue(
  project: Pick<Project, 'platform' | 'customPrice'>,
  prices?: Record<Platform, number>,
): number {
  if (project.customPrice != null && project.customPrice >= 0) return project.customPrice
  return prices?.[project.platform] ?? DEFAULT_PLATFORM_PRICES[project.platform] ?? 0
}

/** 全部项目累计「已赚米」 */
export function totalRevenue(
  projects: Project[],
  prices?: Record<Platform, number>,
): number {
  return projects.reduce((sum, p) => sum + projectRevenue(p, prices), 0)
}
