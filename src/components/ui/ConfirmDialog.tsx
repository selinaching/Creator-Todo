import { AlertTriangle } from 'lucide-react'
import { Modal } from './Modal'
import { useToast } from './Toast'

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  danger?: boolean
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = '确认删除',
  danger = true,
}: ConfirmDialogProps) {
  const { showToast } = useToast()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className={danger ? 'btn-danger' : 'btn-primary'}
            onClick={() => {
              onConfirm()
              onClose()
              showToast(danger ? '已删除' : '操作已完成', 'success')
            }}
          >
            {confirmText}
          </button>
        </>
      }
    >
      <div className="flex gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            danger ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-600'
          }`}
        >
          <AlertTriangle size={20} />
        </div>
        <div>
          <p className="text-sm leading-relaxed text-ink-700">{message}</p>
          <p className="mt-2 text-xs text-ink-400">此操作无法撤销，请确认后再继续。</p>
        </div>
      </div>
    </Modal>
  )
}
