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

export function parseCapture(input: string, now = new Date(), existingLaunchDate: string | null = null, templateTitles: string[] = []) {
  const text = input.replace(/([前后])\s*([零〇一二两三四五六七八九十百]+)(?=\s*(?:天|后|和|、|，|,|$))/g, (_,side,number) => {const digits:Record<string,number>={零:0,〇:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};let value=0;if(number.includes('百'))return side+number;if(number.includes('十')){const [a,b]=number.split('十');value=(a?digits[a]:1)*10+(b?digits[b]:0)}else value=digits[number];return side+value}).replace(/安客/g, '安克').replace(/排进|排竟/g, '排竞')
  const known = text.match(/安克|Anker|DJI|大疆|索尼|Sony|绿联|UGREEN/i)
  const brandMatch = text.match(/(?:品牌(?:是|为|：|:)?|然后是|是)([\u4e00-\u9fa5A-Za-z0-9]+?)的/)
  const brand = known?.[0] ?? brandMatch?.[1] ?? ''
  const afterBrand = brand ? text.slice(text.toLowerCase().indexOf(brand.toLowerCase()) + brand.length).replace(/^的/, '') : ''
  const product = afterBrand.split(/是|他|它|需要|要求|广告|然后|[，。,；;]|\d{1,2}月/)[0].trim()
  const platform: import('../types').Platform | null = /B站|哔哩哔哩|bilibili/i.test(text) ? 'bilibili' : /小红书/.test(text) ? 'xiaohongshu' : /抖音/.test(text) ? 'douyin' : null
  const nodes: { title: string; dueDate: string; taskType: import('../types').TaskType }[] = []
  const warnings: string[] = []
  const dates = [...text.matchAll(/(?:(\d{4})[年\/-])?(\d{1,2})[月\/-](\d{1,2})(?:日|号)?/g)]
  for (let i=0;i<dates.length;i++) {
    const match=dates[i], year=Number(match[1] ?? now.getFullYear()), month=Number(match[2]), day=Number(match[3])
    const date=new Date(year,month-1,day)
    if(date.getMonth()!==month-1||date.getDate()!==day){warnings.push(`日期无效：${match[0]}`);continue}
    const after=text.slice(match.index!+match[0].length, dates[i+1]?.index ?? text.length)
    const before=text.slice(i?dates[i-1].index!+dates[i-1][0].length:0,match.index)
    const names=[...templateTitles].sort((a,b)=>b.length-a.length)
    const candidates=names.map(title=>({title,alias:title.replace(/^(?:完成|提交|上传|写|制作)/,'').replace(/(?:成功|任务)$/,'')})).filter(x=>x.alias.length>=2)
    const customBefore=candidates.find(x=>before.endsWith(x.title)||new RegExp(x.alias+'(?:这个任务|任务)?(?:是|我|打算|需要|要|在|于|必须|\\s)+$').test(before))
    const prior=[...before.matchAll(/修改(?:初稿)?|剪辑|初稿|初版|终稿|脚本|大纲|发布|上线/g)].pop()
    const prefix=customBefore?customBefore.title:prior&&/^(?:是|我|打算|需要|要|在|于|必须|\s)+$/.test(before.slice(prior.index!+prior[0].length))?prior[0]:''
    const content=prefix || after.split(/所以|然后|[，,。；;]/)[0]
    const custom=customBefore??candidates.find(x=>content.includes(x.title)||content.includes(x.alias))
    if(custom){
      const taskType:import('../types').TaskType=/发布|上线/.test(custom.title)?'launch':/初稿|初版/.test(custom.title)?'first_draft':/脚本/.test(custom.title)?'script':'other'
      nodes.push({title:custom.title,taskType,dueDate:toISODate(date)});continue
    }
    const keyword=content.match(/修改(?:初稿)?|剪辑|初稿|初版|终稿|脚本|大纲|发布|上线|发了/)
    if(!keyword){
      const title=content.split(/排竞/)[0].replace(/^[\s，,。:：]*(?:我|我们)?(?:需要|要|必须|记得|安排|去)?(?:做)?\s*/, '').replace(/(?:然后还有就是|然后还有|然后|还有就是|还有|以及|并且)[\s，,。]*$/, '').replace(/[，,。；;\s]+$/, '').trim()
      if(title)nodes.push({title,taskType:'other',dueDate:toISODate(date)})
      else warnings.push(`${match[0]}后面请补充要做的事情`)
      continue
    }
    const word=keyword[0],taskType=/修改|剪辑/.test(word)?'editing':/初稿|初版|终稿/.test(word)?'first_draft':/脚本|大纲/.test(word)?'script':'launch'
    const title={editing:'修改初稿',first_draft:'提交初稿',script:'完成脚本',launch:'发布视频'}[taskType]
    nodes.push({title,taskType,dueDate:toISODate(date)})
  }
  const launchDate=nodes.find(n=>n.taskType==='launch')?.dueDate ?? existingLaunchDate
  const exclusion=/排竞/.test(text)?text.match(/前\s*(\d+)\s*(?:天)?[，,、和及与\s]*后\s*(\d+)\s*(?:天)?/):null
  const schedules: import('../types').ScheduleBlock[]=[]
  if(exclusion&&launchDate){const start=new Date(`${launchDate}T12:00:00`),end=new Date(start);start.setDate(start.getDate()-Number(exclusion[1]));end.setDate(end.getDate()+Number(exclusion[2]));schedules.push({id:`schedule-${Date.now()}`,label:'排竞期',startDate:toISODate(start),endDate:toISODate(end),colorIndex:0})}
  else if(/排竞/.test(text))warnings.push(exclusion?'排竞期需要先确认发布日期':'排竞天数未识别，请改为“排竞前7后7”，不会猜测“前期后期”')
  return {brand,product,platform,nodes,launchDate,schedules,warnings}
}
