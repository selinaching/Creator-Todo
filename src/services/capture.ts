import type { Project, Task } from '../types'
import { toISODate } from '../utils'

/** 语音/文字录入为交互演示：本阶段不接入真实语音识别与 AI 解析。 */
export const CAPTURE_NOTICE = '语音识别为交互演示，尚未接入真实引擎。下面是可以修改的识别文本，请确认后录入。'

export interface CaptureTarget {
  project: Project
  /** 同一天有任务排期 */
  sameDayTask: boolean
  /** 今天新建的项目 */
  createdToday: boolean
}

/**
 * 从录入文本中匹配「同一天、同一个广告」的已有项目。
 * 命中条件：文本包含项目品牌名或产品名（不区分大小写）。
 * 若该项目今天有任务或今天创建，则视为“同一天的更新”，优先级更高。
 */
export function findCaptureTarget(
  text: string,
  projects: Project[],
  tasks: Task[],
): CaptureTarget | null {
  const value = text.trim().toLowerCase()
  if (!value) return null
  const today = toISODate(new Date())

  const mentioned = projects.filter((project) => {
    const brand = project.brand.trim().toLowerCase()
    const product = project.product.trim().toLowerCase()
    return (brand.length > 0 && value.includes(brand)) || (product.length > 0 && value.includes(product))
  })
  if (mentioned.length === 0) return null

  const scored = mentioned.map((project) => {
    const sameDayTask = tasks.some(
      (task) =>
        task.projectId === project.id &&
        ((task.dueDate ?? '').slice(0, 10) === today || (task.startDate ?? '').slice(0, 10) === today),
    )
    const createdToday = project.createdAt.slice(0, 10) === today
    return { project, sameDayTask, createdToday }
  })

  return (
    scored.find((item) => item.sameDayTask) ??
    scored.find((item) => item.createdToday) ??
    scored[0]
  )
}

/** 合并提示文案（用户口径优化版）。 */
export function mergeHint(target: CaptureTarget): string {
  const name = `${target.project.brand} · ${target.project.product}`
  if (target.sameDayTask || target.createdToday) {
    return `检测到这是《${name}》今天的更新，是否补充到该项目？`
  }
  return `疑似是《${name}》广告，是否补充到该项目？`
}

/**
 * 生成一段「模拟识别文本」。为了让合并提示可被演示，优先取今天有排期的项目；
 * 这不是真实语音识别结果，弹窗中会明确标注为可修改的模拟文本。
 */
export function voiceSampleText(projects: Project[], tasks: Task[]): string {
  const today = toISODate(new Date())
  const candidate =
    projects.find((project) =>
      tasks.some(
        (task) =>
          task.projectId === project.id &&
          (task.dueDate ?? '').slice(0, 10) === today,
      ),
    ) ?? projects.find((project) => project.status === 'in_progress') ?? projects[0]

  if (!candidate) return '和品牌确认合作细节，准备开始脚本'
  return `${candidate.brand} ${candidate.product} 今天要交初稿`
}

/** 从录入文本生成一条简短的任务标题。 */
export function captureTitle(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ')
  if (clean.length <= 32) return clean
  return `${clean.slice(0, 32)}…`
}

export function parseCapture(text: string, now = new Date()) {
  const brandMatch = text.match(/(?:是|品牌[是为：:]?)[\s]*([\u4e00-\u9fa5A-Za-z0-9]+?)的([^，。！,\s]+)/)
  const known = text.match(/安克|Anker|DJI|大疆|索尼|Sony|绿联|UGREEN/i)
  const brand = brandMatch?.[1] ?? known?.[0] ?? ''
  const product = brandMatch?.[2] ?? ''
  const nodes: { title: string; dueDate: string; taskType: import('../types').TaskType }[] = []
  const warnings: string[] = []
  for (const match of text.matchAll(/(?:(\d{4})年)?(\d{1,2})[月\/-](\d{1,2})(?:日|号)?([^，。,；;]*)/g)) {
    const year = Number(match[1] ?? now.getFullYear()), month = Number(match[2]), day = Number(match[3])
    const date = new Date(year, month - 1, day)
    if (date.getMonth() !== month - 1 || date.getDate() !== day) { warnings.push(`日期无效：${match[0]}`); continue }
    const content = match[4]
    const taskType = /发布|上线/.test(content) ? 'launch' : /初稿|初版/.test(content) ? 'first_draft' : /脚本|大纲/.test(content) ? 'script' : /修改|剪辑/.test(content) ? 'editing' : 'other'
    const title = { launch: '发布视频', first_draft: '提交初稿', script: '完成脚本', editing: '修改初稿', other: content.trim() || '合作任务' }[taskType]
    nodes.push({ title, taskType, dueDate: toISODate(date) })
  }
  const launchDate = nodes.find(n => n.taskType === 'launch')?.dueDate ?? null
  const exclusion = text.match(/排竞(?:期)?[：:\s]*前\s*(\d+)\s*(?:天)?[，,、\s]*后\s*(\d+)/)
  const schedules = []
  if (exclusion && launchDate) {
    const start = new Date(`${launchDate}T12:00:00`), end = new Date(start)
    start.setDate(start.getDate() - Number(exclusion[1])); end.setDate(end.getDate() + Number(exclusion[2]))
    schedules.push({ id: `schedule-${Date.now()}`, label: '排竞期', startDate: toISODate(start), endDate: toISODate(end), colorIndex: 0 })
  } else if (exclusion) warnings.push('排竞期需要先确认发布日期')
  return { brand, product, nodes, launchDate, schedules, warnings }
}
