import { useEffect, useRef } from 'react'

export interface StepItem {
  /** 步骤标题（显示在圆点下方） */
  label: string
  /** 任务类型等补充信息（可选，显示在标题下方） */
  meta?: string
  /** 日期（可选，显示在标题下方） */
  date?: string
}

interface StepProgressProps {
  steps: StepItem[]
  /** 当前步骤索引（从 0 开始） */
  current: number
  /** 点击某步骤时回调（由父级处理状态改变） */
  onSelect?: (index: number) => void
  /** 无障碍标签 */
  label?: string
  duration?: number
  easing?: string
}

const clamp = (i: number, len: number) => Math.min(len - 1, Math.max(0, Math.round(Number(i) || 0)))

/**
 * 步骤条切换（Animated step progress）。
 * - 进度线用 transform: scaleX 推进（transform-origin:left），不触发重排。
 * - aria-current="step" 标记当前步骤；左右方向键可切换。
 * - prefers-reduced-motion 时关闭过渡，直接显示最终状态。
 * - 所有步骤默认渲染且可见——即使脚本未执行，内容依然可读。
 */
export function StepProgress({
  steps,
  current,
  onSelect,
  label = '制作节点',
  duration = 400,
  easing = 'cubic-bezier(0.22, 1, 0.36, 1)',
}: StepProgressProps) {
  const rootRef = useRef<HTMLOListElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([])
  const count = steps.length
  const active = clamp(current, Math.max(count, 1))

  // 驱动进度线 scaleX + 步骤状态 class + aria-current（点击/数据流变化后执行）
  useEffect(() => {
    const root = rootRef.current
    const fill = fillRef.current
    if (!root || !fill || count < 2) return

    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ratio = active / (count - 1)
    if (reduce) fill.style.transition = 'none'
    fill.style.transform = `scaleX(${ratio})`
    if (reduce) {
      void fill.getBoundingClientRect()
      fill.style.transition = ''
    }
  }, [active, count, duration, easing])

  // 设置 CSS 变量（时长/缓动/内缩），保证 JS 未执行时也有合理默认值
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.style.setProperty('--stp-duration', `${duration}ms`)
    root.style.setProperty('--stp-easing', easing)
    root.style.setProperty('--stp-inset', `${(50 / Math.max(count, 1)).toFixed(2)}%`)
  }, [count, duration, easing])

  const handleKey = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = clamp(idx + 1, count)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = clamp(idx - 1, count)
    if (next === null) return
    e.preventDefault()
    onSelect?.(next)
    btnRefs.current[next]?.focus()
  }

  if (count === 0) return null

  return (
    <ol ref={rootRef} className="stp-bar" aria-label={label}>
      <span className="stp-track" aria-hidden="true" />
      <span ref={fillRef} className="stp-fill" aria-hidden="true" />
      {steps.map((step, idx) => {
        const isDone = idx < active
        const isActive = idx === active
        return (
          <li
            key={`${step.label}-${idx}`}
            className={`stp-step${isDone ? ' is-done' : ''}${isActive ? ' is-active' : ''}`}
          >
            <button
              ref={(el) => {
                btnRefs.current[idx] = el
              }}
              type="button"
              className="stp-btn"
              aria-current={isActive ? 'step' : undefined}
              aria-label={`第 ${idx + 1} 步：${step.label}`}
              onClick={() => onSelect?.(idx)}
              onKeyDown={(e) => handleKey(e, idx)}
            >
              <span className="stp-dot">{idx + 1}</span>
              <span className="stp-label">{step.label}</span>
              {step.meta && <span className="stp-label !opacity-70">{step.meta}</span>}
              {step.date && <span className="stp-label !text-[10px] !opacity-60">{step.date}</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
