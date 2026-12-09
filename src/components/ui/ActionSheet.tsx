import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface ActionSheetItem {
  label: string
  onClick: () => void
  icon?: ReactNode
  danger?: boolean
}

interface ActionSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  actions: ActionSheetItem[]
  cancelLabel?: string
}

/** iOS 风格底部动作面板：扁平按钮成组，取消独立一行。 */
export function ActionSheet({
  open,
  onClose,
  title,
  actions,
  cancelLabel = '取消',
}: ActionSheetProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  // 渲染到 body：避免被带 backdrop-filter / transform 的祖先（如 sticky header）限制 fixed 定位
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="presentation">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className="safe-bottom relative w-full max-w-md px-3 pb-3 pt-2 sm:max-w-sm"
        role="dialog"
        aria-modal="true"
        aria-label={title ?? '操作菜单'}
      >
        {title && <p className="mb-2 px-3 text-center text-xs text-ink-400">{title}</p>}
        <div className="overflow-hidden rounded-2xl bg-white shadow-float">
          {actions.map((action, i) => (
            <button
              key={action.label}
              type="button"
              onClick={() => {
                action.onClick()
                onClose()
              }}
              className={`flex w-full items-center justify-center gap-2 px-4 py-3.5 text-base font-medium transition-colors active:bg-cream-100 ${
                i > 0 ? 'border-t border-cream-200' : ''
              } ${action.danger ? 'text-rose-600' : 'text-ink-800'}`}
            >
              {action.icon}
              {action.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 w-full rounded-2xl bg-white px-4 py-3.5 text-base font-semibold text-ink-700 shadow-float transition-colors active:bg-cream-100"
        >
          {cancelLabel}
        </button>
      </div>
    </div>,
    document.body,
  )
}
