import { SyncSettings } from '../../components/ui/SyncSettings'
import { useRef, useState, type ReactNode } from 'react'
import {
  CalendarClock,
  ChevronDown,
  Database,
  Download,
  Info,
  ListChecks,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  UserRound,
  Wallet,
} from 'lucide-react'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { AvatarPicker } from '../../components/ui/AvatarPicker'
import { useToast } from '../../components/ui/Toast'
import { useAppStore } from '../../store/useAppStore'
import {
  STAGE_COLORS,
  DATE_FORMAT_LABELS,
  DEFAULT_TEMPLATE_TITLES,
  PLATFORM_META,
  PLATFORM_OPTIONS,
  type DateFormat,
} from '../../types'
import { downloadJSON } from '../../utils'

export function SettingsPage() {
  const { showToast } = useToast()
  const settings = useAppStore((s) => s.settings)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const exportData = useAppStore((s) => s.exportData)
  const importData = useAppStore((s) => s.importData)
  const resetDemoData = useAppStore((s) => s.resetDemoData)
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)

  const [resetOpen, setResetOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleExport = () => {
    downloadJSON(`creatorflow-backup-${new Date().toISOString().slice(0, 10)}.json`, exportData())
    showToast('数据已导出为 JSON 文件', 'success')
  }

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const ok = importData(text)
      showToast(ok ? '数据导入成功' : '导入失败：文件格式不正确', ok ? 'success' : 'error')
    } catch {
      showToast('导入失败：无法读取文件', 'error')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="space-y-5">
      <section>
        <h2 className="text-2xl font-bold tracking-tight text-ink-900">设置</h2>
      </section>

      <Section title="个人信息" icon={<UserRound size={17} />}>
        <AvatarPicker>
          {({ open, avatar }) => (
            <>
              <div className="flex items-center gap-4 py-3">
                <button
                  type="button"
                  onClick={open}
                  className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-cream-200 bg-cream-100 text-ink-400 transition-colors hover:border-slateblue-300"
                  aria-label="更换头像"
                >
                  {avatar ? (
                    <img src={avatar} alt="头像" className="h-full w-full object-cover" />
                  ) : (
                    <UserRound size={24} />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink-700">昵称</p>
                  <input
                    className="field-input mt-1 !py-2"
                    value={settings.userName}
                    onChange={(e) => updateSettings({ userName: e.target.value })}
                    placeholder="输入你的名字"
                    maxLength={16}
                  />
                </div>
              </div>
            </>
          )}
        </AvatarPicker>
      </Section>

      <Section title="个人工作偏好" icon={<CalendarClock size={17} />}>
        <ToggleRow
          title="新建项目时生成任务节点"
          description="按下方任务节点模板自动生成，创建后仍可自由修改。"
          checked={settings.defaultTemplate}
          onChange={(v) => updateSettings({ defaultTemplate: v })}
        />
        <ToggleRow
          title="今日任务显示已完成项"
          description="关闭后，首页今日任务列表只显示未完成任务。"
          checked={settings.showCompletedToday}
          onChange={(v) => updateSettings({ showCompletedToday: v })}
        />
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <p className="text-sm font-medium text-ink-700">近期任务范围</p>
            <p className="mt-0.5 text-xs text-ink-400">首页「即将到期」显示的未来天数</p>
          </div>
          <select
            className="field-input !w-24 !py-2"
            value={settings.upcomingDays}
            onChange={(e) => updateSettings({ upcomingDays: Number(e.target.value) })}
            aria-label="近期任务范围"
          >
            {[3, 7, 14, 30].map((days) => (
              <option key={days} value={days}>
                {days} 天
              </option>
            ))}
          </select>
        </div>
      </Section>

      <Section title="平台接单费用" icon={<Wallet size={17} />} collapsible defaultOpen={false}>
        <div className="grid gap-3 py-2 sm:grid-cols-3">
          {PLATFORM_OPTIONS.map((p) => {
            const meta = PLATFORM_META[p]
            return (
              <div key={p} className="rounded-xl border border-cream-200 bg-cream-50/60 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold"
                    style={{ backgroundColor: meta.bg, color: meta.text }}
                  >
                    {meta.short}
                  </span>
                  <span className="text-sm font-medium text-ink-700">{meta.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-sm text-ink-400">¥</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    className="field-input !py-2"
                    value={settings.platformPrices[p]}
                    onChange={(e) => {
                      const v = Math.max(0, Number(e.target.value) || 0)
                      updateSettings({
                        platformPrices: { ...settings.platformPrices, [p]: v },
                      })
                    }}
                    aria-label={`${meta.label}单条报价`}
                  />
                </div>
                <p className="mt-1 text-[10px] text-ink-400">元 / 条</p>
              </div>
            )
          })}
        </div>
        <button
          type="button"
          className="btn-secondary !py-2"
          onClick={() => {
            updateSettings({
              platformPrices: { douyin: 20000, xiaohongshu: 25000, bilibili: 2000 },
            })
            showToast('已恢复默认报价', 'success')
          }}
        >
          <RotateCcw size={14} /> 恢复默认报价
        </button>
      </Section>

      <Section title="任务节点模板" icon={<ListChecks size={17} />} collapsible defaultOpen={false}>
        <div className="space-y-2 py-2">
          {settings.templateTitles.map((title, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-[11px] font-semibold text-brand-600">
                {index + 1}
              </span>
              <input
                className="field-input !py-2 !text-sm"
                value={title}
                onChange={(e) => {
                  const next = [...settings.templateTitles]
                  next[index] = e.target.value
                  updateSettings({ templateTitles: next })
                }}
                placeholder={`节点 ${index + 1}`}
                aria-label={`任务节点 ${index + 1}`}
              />
              <button
                type="button"
                className="shrink-0 rounded-lg p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                onClick={() =>
                  updateSettings({
                    templateTitles: settings.templateTitles.filter((_, i) => i !== index),
                  })
                }
                disabled={settings.templateTitles.length <= 1}
                aria-label={`删除节点 ${index + 1}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 py-2">
          <button
            type="button"
            className="btn-secondary !py-2"
            onClick={() =>
              updateSettings({ templateTitles: [...settings.templateTitles, `新节点 ${settings.templateTitles.length + 1}`] })
            }
          >
            <Plus size={15} /> 添加节点
          </button>
          <button
            type="button"
            className="btn-secondary !py-2"
            onClick={() => {
              updateSettings({ templateTitles: [...DEFAULT_TEMPLATE_TITLES] })
              showToast('已恢复默认节点', 'success')
            }}
          >
            <RotateCcw size={14} /> 恢复默认
          </button>
        </div>
      </Section>

      <Section title="日历节点名称与颜色" icon={<Palette size={17} />} collapsible defaultOpen={false}>
        <div className="space-y-4">{STAGE_COLORS.map(base => { const stage = {...base,...settings.stageStyles?.[base.key]}; return <div key={stage.key} className="stage-style-row flex items-center gap-3"><input type="color" aria-label={`${stage.label}颜色`} value={stage.color} onChange={e => updateSettings({stageStyles:{...settings.stageStyles,[stage.key]:{label:stage.label,color:e.target.value}}})}/><input className="field-input" aria-label={`${stage.label}名称`} value={stage.label} onChange={e => updateSettings({stageStyles:{...settings.stageStyles,[stage.key]:{label:e.target.value,color:stage.color}}})}/></div> })}</div>
      </Section>

      <Section title="显示设置" icon={<Palette size={17} />} collapsible defaultOpen={false}>
        <div className="py-3">
          <p className="mb-2 text-sm font-medium text-ink-700">日期显示格式</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(DATE_FORMAT_LABELS) as DateFormat[]).map((format) => (
              <button
                key={format}
                type="button"
                onClick={() => updateSettings({ dateFormat: format })}
                className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  settings.dateFormat === format
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-cream-200 bg-white text-ink-600 hover:border-brand-300'
                }`}
              >
                <span className="block text-xs font-medium">{DATE_FORMAT_LABELS[format]}</span>
                <span className="mt-0.5 block text-[10px] opacity-60">
                  {settings.dateFormat === format ? '当前使用' : '点击切换'}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="py-3">
          <p className="mb-2 text-sm font-medium text-ink-700">主题模式</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center justify-center gap-2 rounded-xl border-2 border-brand-500 bg-brand-50 py-2.5 text-sm font-medium text-brand-700">
              <Sun size={16} /> 浅色模式 · 当前
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-cream-200 bg-cream-50 py-2.5 text-sm text-ink-400">
              <Moon size={16} /> 深色 · 即将支持
            </div>
          </div>
        </div>
      </Section>

      <Section title="云同步（可选）" icon={<Database size={17} />} collapsible defaultOpen={false}><SyncSettings /></Section>

      <Section title="数据管理" icon={<Database size={17} />}>
        <p className="pb-2 pt-1 text-xs text-ink-400">
          当前本机存有 {projects.length} 个项目、{tasks.length} 条任务。数据保存在浏览器 localStorage。
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" className="btn-secondary" onClick={handleExport}>
            <Download size={16} /> 导出数据
          </button>
          <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> 导入数据
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleImport(e.target.files?.[0])}
          />
          <button
            type="button"
            className="btn-secondary !text-rose-600"
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw size={16} /> 恢复演示数据
          </button>
        </div>
      </Section>

      <Section title="关于产品" icon={<Info size={17} />}>
        <div className="space-y-1.5 py-2 text-xs leading-relaxed text-ink-500">
          <p>CreatorFlow · 个人广告合作管理工具 · 前端框架 V1.0</p>
          <p>本版本为纯前端演示：无后端、无账号、无云端同步、无真实 AI 与语音识别。</p>
          <p>所有操作仅在本机浏览器生效，清除浏览器数据会一并清除项目与任务。</p>
        </div>
      </Section>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData()
          showToast('已恢复初始演示数据', 'success')
        }}
        title="恢复演示数据"
        message="这会覆盖当前所有项目和任务，替换回初始演示数据。建议先导出备份。"
        confirmText="确认恢复"
      />
    </div>
  )
}

function Section({
  title,
  icon,
  children,
  collapsible = false,
  defaultOpen = true,
}: {
  title: string
  icon: ReactNode
  children: ReactNode
  collapsible?: boolean
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="card p-5">
      {collapsible ? (
        <button
          type="button"
          className="mb-1 flex w-full items-center justify-between text-brand-600"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <span className="flex items-center gap-2">
            {icon}
            <h3 className="section-title !text-ink-900">{title}</h3>
          </span>
          <ChevronDown
            size={17}
            className={`text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
      ) : (
        <div className="mb-1 flex items-center gap-2 text-brand-600">
          {icon}
          <h3 className="section-title !text-ink-900">{title}</h3>
        </div>
      )}
      {(!collapsible || open) && <div className="divide-y divide-cream-200">{children}</div>}
    </section>
  )
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink-700">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-brand-600' : 'bg-cream-200'
        }`}
        aria-label={title}
      >
        <span
          className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  )
}
