import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Sidebar } from '../navigation/Sidebar'
import { BottomNav } from '../navigation/BottomNav'
import { Header } from './Header'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'
import { ProjectForm } from '../forms/ProjectForm'
import { QuickCaptureModal } from '../tasks/QuickCaptureModal'
import { useAppStore } from '../../store/useAppStore'
import type { ProjectInput } from '../../types'

export function AppLayout() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const addProject = useAppStore((s) => s.addProject)
  const defaultTemplate = useAppStore((s) => s.settings.defaultTemplate)

  const [createOpen, setCreateOpen] = useState(false)
  const [createPrefill, setCreatePrefill] = useState('')
  const [capture, setCapture] = useState<{ mode: 'text' | 'voice'; initialText: string } | null>(null)

  const create = (input: ProjectInput, useTemplate: boolean) => {
    const project = addProject(input, useTemplate)
    setCreateOpen(false)
    setCapture(null)
    setCreatePrefill('')
    showToast('项目已创建，任务清单已生成', 'success')
    navigate(`/projects/${project.id}`)
  }

  const openCreateWithPrefill = (text: string) => {
    setCreatePrefill(text)
    setCapture(null)
    setCreateOpen(true)
  }

  const handleQuickEntry = () => {
    setCapture({ mode: 'text', initialText: '' })
  }

  const handleVoiceComplete = (durationSeconds: number, cancelled: boolean) => {
    if (cancelled) {
      showToast('已取消录音，未记录任何内容', 'info')
      return
    }
    if (durationSeconds < 1) {
      showToast('录音时间太短，请长按后说话', 'info')
      return
    }
    showToast('语音转文字尚未接通，请输入合作记录', 'info')
    setCapture({ mode: 'voice', initialText: '' })
  }

  return (
    <div className="min-h-screen bg-paper">
      <Sidebar onNewProject={() => { setCreatePrefill(''); setCreateOpen(true) }} />
      <div className="lg:pl-60">
        <Header />
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-14 lg:pt-7">
          <Outlet />
        </main>
      </div>
      <BottomNav onQuickEntry={handleQuickEntry} onVoiceComplete={handleVoiceComplete} />

      <QuickCaptureModal
        open={capture !== null}
        mode={capture?.mode ?? 'text'}
        initialText={capture?.initialText ?? ''}
        onClose={() => setCapture(null)}
        onCreateProject={openCreateWithPrefill}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="新建项目"
        subtitle="填写基础信息，可选择生成标准任务模板"
      >
        <ProjectForm
          defaultUseTemplate={defaultTemplate}
          prefillRequirement={createPrefill}
          onSubmit={create}
          onCancel={() => setCreateOpen(false)}
        />
      </Modal>
    </div>
  )
}
