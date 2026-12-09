import { useNavigate } from 'react-router-dom'
import type { Project, Task } from '../../types'
import { TaskCard } from '../cards/TaskCard'
import { EmptyState } from '../ui/EmptyState'
import { Modal } from '../ui/Modal'

interface TaskListModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  tasks: Task[]
  projects: Project[]
  onToggle: (id: string) => void
}

export function TaskListModal({
  open,
  onClose,
  title,
  subtitle,
  tasks,
  projects,
  onToggle,
}: TaskListModalProps) {
  const navigate = useNavigate()

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle}>
      {tasks.length === 0 ? (
        <EmptyState title="这里还没有任务" description="新增任务或修改任务日期后会出现在这里。" />
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              project={projects.find((p) => p.id === task.projectId)}
              onToggle={onToggle}
              onClick={() => {
                onClose()
                navigate(`/projects/${task.projectId}`)
              }}
            />
          ))}
        </div>
      )}
    </Modal>
  )
}
