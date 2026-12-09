import { DateField } from '../ui/DateField'
import { useState } from 'react'
import type { Task, TaskInput, TaskType } from '../../types'
import { TASK_TYPE_LABELS, TASK_TYPE_OPTIONS } from '../../types'

interface TaskFormProps {
  projectId: string
  initial?: Task | null
  onSubmit: (input: TaskInput) => void
  onCancel: () => void
}

export function TaskForm({ projectId, initial, onSubmit, onCancel }: TaskFormProps) {
  const [form, setForm] = useState<TaskInput>(() => ({
    projectId,
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    taskType: initial?.taskType ?? 'other',
    status: initial?.status ?? 'todo',
    priority: initial?.priority ?? 'normal',
    startDate: initial?.startDate ?? null,
    dueDate: initial?.dueDate ?? null,
  }))
  const [errors, setErrors] = useState<{ title?: string; dates?: string }>({})

  const set = <K extends keyof TaskInput>(key: K, value: TaskInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const submit = () => {
    const next: typeof errors = {}
    if (!form.title.trim()) next.title = '请填写任务名称'
    if (form.startDate && form.dueDate && form.startDate > form.dueDate) {
      next.dates = '开始日期不能晚于截止日期'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit(form)
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="field-label">
          任务名称 <span className="text-rose-500">*</span>
        </label>
        <input
          className="field-input"
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="例如：脚本初稿"
          autoFocus
        />
        {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
      </div>

      <div>
        <label className="field-label">任务类型</label>
        <select
          className="field-input"
          value={form.taskType}
          onChange={(e) => set('taskType', e.target.value as TaskType)}
        >
          {TASK_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {TASK_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">开始日期</label>
          <DateField
            className="field-input"
            value={form.startDate ?? ''}
            onChange={(e) => set('startDate', e.target.value || null)}
          />
        </div>
        <div>
          <label className="field-label">截止日期</label>
          <DateField
            className="field-input"
            value={form.dueDate ?? ''}
            onChange={(e) => set('dueDate', e.target.value || null)}
          />
        </div>
      </div>
      {errors.dates && <p className="-mt-2 text-xs text-rose-600">{errors.dates}</p>}

      <div>
        <label className="field-label">备注</label>
        <textarea
          className="field-input min-h-[68px] resize-y"
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="选填，例如交付要求"
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          取消
        </button>
        <button type="button" className="btn-primary" onClick={submit}>
          {initial ? '保存修改' : '添加任务'}
        </button>
      </div>
    </div>
  )
}
