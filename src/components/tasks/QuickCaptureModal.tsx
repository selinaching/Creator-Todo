import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, FilePlus2, Link2, Sparkles } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'
import { useAppStore } from '../../store/useAppStore'
import { parseCapture, findCaptureTarget, mergeHint } from '../../services/capture'
import { toISODate } from '../../utils'

interface QuickCaptureModalProps {
  open: boolean
  mode: 'text' | 'voice'
  initialText: string
  onClose: () => void
  /** 作为新项目录入：交给上层打开新建项目表单并带入文本 */
  onCreateProject: (text: string) => void
}

export function QuickCaptureModal({
  open,
  mode,
  initialText,
  onClose,
  onCreateProject,
}: QuickCaptureModalProps) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const addTask = useAppStore((s) => s.addTask)
  const addProject = useAppStore(s => s.addProject)
  const [text, setText] = useState(initialText)

  useEffect(() => {
    if (open) { setText(initialText); setReview(false) }
  }, [open, initialText])

  const target = useMemo(
    () => findCaptureTarget(text, projects, tasks),
    [text, projects, tasks],
  )
  const templateTitles=useAppStore(s=>s.settings.templateTitles)
  const draft = useMemo(() => parseCapture(text, new Date(), target?.project.launchDate ?? tasks.find(t=>t.projectId===target?.project.id&&t.taskType==='launch')?.dueDate ?? null, templateTitles), [text,target,tasks,templateTitles])
  const updateProject = useAppStore(s=>s.updateProject)
  const updateTask = useAppStore(s=>s.updateTask)
  const [platform,setPlatform] = useState<import('../../types').Platform | ''>('')
  const [review, setReview] = useState(false)
  const [brand, setBrand] = useState('')
  const [product, setProduct] = useState('')
  const saveParsed = () => {
    if (!review) { setBrand(draft.brand); setProduct(draft.product); setPlatform(draft.platform ?? ''); setReview(true); return }
    if (!brand.trim() || !product.trim() || !platform || draft.warnings.length) { showToast('请补充品牌、产品并检查日期', 'info'); return }
    const project = addProject({ brand, product, platform: platform || 'douyin', customPrice: null, status: 'in_progress', cooperationType: '视频广告', cooperationRequirements: '', notes: '', startDate: toISODate(new Date()), launchDate: draft.launchDate, color: '#5E7892', schedules: draft.schedules }, false)
    draft.nodes.forEach(node => addTask({ ...node, projectId: project.id, description: '', status: 'todo', priority: 'normal', startDate: null }))
    onClose(); setReview(false); showToast('合作与节点已保存', 'success'); navigate(`/projects/${project.id}`)
  }



  const appendToProject = () => {
    if (!target || !text.trim()) return
    if((!draft.nodes.length && !draft.schedules.length && !draft.platform) || draft.warnings.length){showToast(draft.warnings[0] || '请填写需要更新的事项或排竞期', 'info');return}
    draft.nodes.forEach(node=>{
      const existing=tasks.find(t=>t.projectId===target.project.id&&t.title===node.title&&t.status!=='completed'&&t.status!=='cancelled')
      if(existing)updateTask(existing.id,{dueDate:node.dueDate,title:node.title})
      else addTask({...node,projectId:target.project.id,description:'',status:'todo',priority:'normal',startDate:null})
    })
    updateProject(target.project.id,{...(draft.platform?{platform:draft.platform}:{}),...(draft.launchDate?{launchDate:draft.launchDate}:{}),...(draft.schedules.length?{schedules:draft.schedules}:{})})
    showToast(`已补充到《${target.project.brand} · ${target.project.product}》`, 'success')
    onClose()
    navigate(`/projects/${target.project.id}`)
  }

  const saveTodo = () => {
    if(!draft.nodes.length||draft.warnings.length){showToast('请检查日期与事项', 'info');return}
    let project=projects.find(p=>p.brand==='个人待办'&&p.product==='日常事项')
    if(!project)project=addProject({brand:'个人待办',product:'日常事项',platform:'douyin',customPrice:0,status:'in_progress',cooperationType:'个人事项',cooperationRequirements:'',notes:'',startDate:null,launchDate:null,color:'#839E7E',schedules:[]},false)
    draft.nodes.forEach(node=>addTask({...node,projectId:project!.id,description:'',status:'todo',priority:'normal',startDate:null}))
    onClose();showToast(`已添加 ${draft.nodes.length} 条待办`, 'success')
  }

  const createNew = () => {
    if (!text.trim()) {
      showToast('请先输入一条合作记录', 'info')
      return
    }
    onCreateProject(text.trim())
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'voice' ? '语音录入' : '文字录入'}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            取消
          </button>
          <button type="button" className="btn-primary" onClick={draft.nodes.length ? saveParsed : createNew}>
            <FilePlus2 size={15} /> {draft.nodes.length ? (review ? '确认保存合作与节点' : '识别合作与节点') : '作为新项目录入'}
          </button>
        </>
      }
    >
      <div className="space-y-4">


        <div>
          <label className="field-label">
            {mode === 'voice' ? '合作记录' : '合作记录'}
          </label>
          <textarea
            className="field-input min-h-[88px] resize-y"
            value={text}
            onChange={(e) => { setText(e.target.value); setReview(false) }}
            autoFocus
            placeholder="例如：DJI Mini 4 Pro 今天要交初稿"
          />

        </div>

        {review && <div className="space-y-3 rounded-xl bg-slateblue-50 p-3">
          <p className="text-sm font-semibold">确认识别结果</p>
          <label className="field-label">品牌<input className="field-input" value={brand} onChange={e => setBrand(e.target.value)} /></label>
          <label className="field-label">产品<input className="field-input" value={product} onChange={e => setProduct(e.target.value)} /></label>
          <p className="text-xs text-ink-500">未写年份按今年识别。修改上方原文可重新识别日期。</p>
          <label className="field-label">平台<select className="field-input" value={platform} onChange={e=>setPlatform(e.target.value as typeof platform)}><option value="">请选择平台</option><option value="douyin">抖音</option><option value="xiaohongshu">小红书</option><option value="bilibili">B站</option></select></label>
          {draft.nodes.map((n, i) => <p key={i} className="text-sm">{n.title} · {n.dueDate}</p>)}
          {draft.schedules.map(s => <p key={s.id} className="text-sm">排竞期：{s.startDate} 至 {s.endDate}</p>)}
          {draft.warnings.map(w => <p key={w} className="text-sm text-red-700">{w}</p>)}
        </div>}
        {!review && (draft.nodes.length>0 || draft.schedules.length>0 || draft.warnings.length>0) && <div className="space-y-1 text-sm">{draft.nodes.map((n,i)=><p key={i}>{n.title} · {n.dueDate}</p>)}{draft.schedules.map(s=><p key={s.id}>排竞期：{s.startDate} 至 {s.endDate}</p>)}<p>平台：{draft.platform==='bilibili'?'B站':draft.platform==='xiaohongshu'?'小红书':draft.platform==='douyin'?'抖音':'待确认'}</p>{draft.warnings.map(w=><p key={w} className="text-amber-800">{w}</p>)}</div>}
        {!target && !draft.brand && draft.nodes.length>0 && <button type="button" className="btn-primary w-full" onClick={saveTodo}>添加 {draft.nodes.length} 条待办</button>}
        {target && !review && (
          <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-3.5">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Sparkles size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-brand-800">发现匹配的广告</p>
                <p className="mt-1 text-xs leading-relaxed text-brand-700">{mergeHint(target)}</p>
              </div>
            </div>
            <button type="button" className="btn-primary mt-3 w-full" onClick={appendToProject}>
              <Link2 size={15} /> 补充到《{target.project.brand} · {target.project.product}》
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={createNew}
          className="flex w-full items-center justify-center gap-1.5 text-xs font-medium text-ink-500 hover:text-brand-600"
        >
          识别有误？作为新项目录入 <ArrowRight size={14} />
        </button>
      </div>
    </Modal>
  )
}
