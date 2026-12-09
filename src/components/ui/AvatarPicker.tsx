import { useRef, useState, type ReactNode } from 'react'
import { Camera, Image as ImageIcon, UserRound } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { useToast } from './Toast'
import { ActionSheet } from './ActionSheet'

interface AvatarPickerProps {
  /** 触发按钮（头像）的渲染；点击时由本组件接管打开 ActionSheet */
  children: (args: { open: () => void; avatar: string }) => ReactNode
  size?: number
}

/** 头像点击 → 底部 ActionSheet（拍照 / 从相册选择 / 取消），结果保存到 settings.avatar。 */
export function AvatarPicker({ children }: AvatarPickerProps) {
  const avatar = useAppStore((s) => s.settings.avatar)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const { showToast } = useToast()
  const [sheetOpen, setSheetOpen] = useState(false)
  const cameraRef = useRef<HTMLInputElement>(null)
  const libraryRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File | undefined) => {
    if (!file) return
    try {
      const reader = new FileReader()
      reader.onload = () => {
        updateSettings({ avatar: String(reader.result || '') })
        showToast('头像已更新', 'success')
      }
      reader.readAsDataURL(file)
    } catch {
      showToast('头像读取失败', 'error')
    }
  }

  return (
    <>
      {children({ open: () => setSheetOpen(true), avatar })}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <ActionSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="更换头像"
        actions={[
          {
            label: '拍照',
            icon: <Camera size={18} />,
            onClick: () => cameraRef.current?.click(),
          },
          {
            label: '从相册选择',
            icon: <ImageIcon size={18} />,
            onClick: () => libraryRef.current?.click(),
          },
        ]}
      />
    </>
  )
}

/** 默认头像占位图标的便捷导出 */
export { UserRound }
