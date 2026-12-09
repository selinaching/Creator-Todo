import { DateRangeField } from '../ui/DateRangeField'
import { DateField } from '../ui/DateField'
import { useState } from 'react'
import type { Platform, Project, ProjectInput, ScheduleBlock } from '../../types'
import {
  PLATFORM_META,
  PLATFORM_OPTIONS,
  PROJECT_COLORS,
  SCHEDULE_COLORS,
} from '../../types'
import { uid } from '../../utils'

interface ProjectFormProps {
  initial?: Project | null
  defaultUseTemplate: boolean
  prefillRequirement?: string
  onSubmit: (input: ProjectInput, useTemplate: boolean) => void
  onCancel: () => void
}

const empty: ProjectInput = {
  brand: '',
  product: '',
  cooperationType: '视频广告',
  cooperationRequirements: '',
  status: 'not_started',
  notes: '',
  startDate: null,
  launchDate: null,
  color: PROJECT_COLORS[0].value,
  platform: 'douyin',
  customPrice: null,
  schedules: [],
}

/** 排期的默认日期：今天起 7 天内；颜色按新增序号自动分配，保证同一项目多个排期颜色不同 */
function blankSchedule(colorIndex = 0): ScheduleBlock {
  const today = new Date()
  const end = new Date(today)
  end.setDate(end.getDate() + 7)
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  return {
    id: uid(),
    label: '',
    startDate: iso(today),
    endDate: iso(end),
    colorIndex,
  }
}

export function ProjectForm({
  initial,
  defaultUseTemplate,
  prefillRequirement = '',
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const [form, setForm] = useState<ProjectInput>(() =>
    initial
      ? {
          brand: initial.brand,
          product: initial.product,
          cooperationType: initial.cooperationType,
          cooperationRequirements: initial.cooperationRequirements,
          status: initial.status,
          notes: initial.notes,
          startDate: initial.startDate,
          launchDate: initial.launchDate,
          color: initial.color || PROJECT_COLORS[0].value,
          platform: initial.platform ?? 'douyin',
          customPrice: initial.customPrice ?? null,
          schedules: initial.schedules ?? [],
        }
      : { ...empty, cooperationRequirements: prefillRequirement },
  )
  const [useTemplate, setUseTemplate] = useState(defaultUseTemplate)
  const [errors, setErrors] = useState<{ brand?: string; product?: string; dates?: string }>({})

  const set = <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const submit = () => {
    const next: typeof errors = {}
    if (!form.brand.trim()) next.brand = '请填写品牌名称'
    if (!form.product.trim()) next.product = '请填写产品名称'
    if (form.startDate && form.launchDate && form.startDate > form.launchDate) {
      next.dates = '合作确认日期不能晚于内容上线日期'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit(form, useTemplate)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">
            品牌名称 <span className="text-rose-500">*</span>
          </label>
          <input
            className="field-input"
            value={form.brand}
            onChange={(e) => set('brand', e.target.value)}
            placeholder="例如：DJI"
            autoFocus
          />
          {errors.brand && <p className="mt-1 text-xs text-rose-600">{errors.brand}</p>}
        </div>
        <div>
          <label className="field-label">
            产品名称 <span className="text-rose-500">*</span>
          </label>
          <input
            className="field-input"
            value={form.product}
            onChange={(e) => set('product', e.target.value)}
            placeholder="例如：Mini 4 Pro"
          />
          {errors.product && <p className="mt-1 text-xs text-rose-600">{errors.product}</p>}
        </div>
      </div>

      <div>
        <label className="field-label">投放平台</label>
        <div className="grid grid-cols-3 gap-2">
          {PLATFORM_OPTIONS.map((p) => {
            const meta = PLATFORM_META[p]
            const active = form.platform === p
            return (
              <button
                key={p}
                type="button"
                onClick={() => {
                  set('platform', p as Platform)
                }}
                className="flex items-center justify-center rounded-xl border px-2 py-2.5 text-sm transition-colors"
                style={{
                  borderColor: active ? meta.border : '#e5e7eb',
                  backgroundColor: active ? meta.bg : '#fff',
                  color: active ? meta.text : '#64748b',
                  fontWeight: active ? 600 : 400,
                }}
                aria-pressed={active}
              >
                {meta.label}
              </button>
            )
          })}
        </div>
        {/* 报价按「每条广告」单独设置：不同广告单价可能不同，设置里的平台价仅作留空时的兜底默认。 */}
        <div className="mt-2.5 rounded-xl border border-sage-300 bg-sage-50 p-3">
          <label className="field-label !mb-1">本条广告报价</label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-ink-500">¥</span>
            <input
              type="number"
              min="0"
              step="100"
              className="field-input !py-2"
              value={form.customPrice ?? ''}
              onChange={(e) => {
                const v = e.target.value
                set('customPrice', v === '' ? null : Math.max(0, Number(v)))
              }}
              placeholder={`留空则用${PLATFORM_META[form.platform].label}默认价`}
            />
          </div>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="field-label !mb-0">排竞期</label>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
            onClick={() =>
              set('schedules', [
                ...form.schedules,
                blankSchedule(form.schedules.length % SCHEDULE_COLORS.length),
              ])
            }
          >
            + 添加排期
          </button>
        </div>
        {form.schedules.length === 0 ? (
          <button
            type="button"
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-cream-300 bg-cream-50/60 px-3 py-2.5 text-xs text-ink-400"
            onClick={() =>
              set('schedules', [
                ...form.schedules,
                blankSchedule(form.schedules.length % SCHEDULE_COLORS.length),
              ])
            }
          >
            + 添加排期
          </button>
        ) : (
          <div className="space-y-2">
            {form.schedules.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <DateRangeField start={s.startDate} end={s.endDate} onChange={(startDate,endDate) => set('schedules',form.schedules.map((item,j) => j===i ? {...item,startDate,endDate} : item))} />
                <button
                  type="button"
                  className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                  onClick={() => set('schedules', form.schedules.filter((_, j) => j !== i))}
                  aria-label="删除排期"
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className="field-label">合作需求</label>
        <textarea
          className="field-input min-h-[84px] resize-y"
          value={form.cooperationRequirements}
          onChange={(e) => set('cooperationRequirements', e.target.value)}
          placeholder="视频时长、核心卖点、品牌要求等"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">合作确认日期</label>
          <DateField
            className="field-input"
            value={form.startDate ?? ''}
            onChange={(e) => set('startDate', e.target.value || null)}
          />
        </div>
        <div>
          <label className="field-label">内容上线日期</label>
          <DateField
            className="field-input"
            value={form.launchDate ?? ''}
            onChange={(e) => set('launchDate', e.target.value || null)}
          />
        </div>
      </div>
      {errors.dates && <p className="-mt-2 text-xs text-rose-600">{errors.dates}</p>}

      <div>
        <label className="field-label">项目备注</label>
        <textarea
          className="field-input min-h-[64px] resize-y"
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="选填，例如沟通注意事项"
        />
      </div>

      {!initial && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-cream-200 bg-cream-50/60 p-3.5">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-brand-600"
            checked={useTemplate}
            onChange={(e) => setUseTemplate(e.target.checked)}
          />
          <span>
            <span className="block text-sm font-medium text-ink-700">生成任务节点</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-ink-400">
              按「设置 → 任务节点模板」中的节点同步生成任务，日期留空，可自行修改。
            </span>
          </span>
        </label>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          取消
        </button>
        <button type="button" className="btn-primary" onClick={submit}>
          {initial ? '保存修改' : '创建项目'}
        </button>
      </div>
    </div>
  )
}
