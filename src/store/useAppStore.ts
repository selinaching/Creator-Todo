import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createDefaultTemplateTasks, createDemoData } from '../data/mockData'
import { appStorage, STORAGE_KEY } from '../services/storage'
import type {
  DateFormat,
  Priority,
  Project,
  ProjectInput,
  ProjectStatus,
  Settings,
  Task,
  TaskInput,
  TaskStatus,
} from '../types'
import {
  DEFAULT_PLATFORM_PRICES,
  DEFAULT_TEMPLATE_TITLES,
  PLATFORM_OPTIONS,
  PROJECT_COLORS,
} from '../types'
import { uid } from '../utils'

const defaultSettings: Settings = {
  dateFormat: 'yyyy-MM-dd',
  theme: 'light',
  defaultTemplate: true,
  upcomingDays: 7,
  showCompletedToday: true,
  userName: '创作者',
  avatar: '',
  platformPrices: { ...DEFAULT_PLATFORM_PRICES },
  templateTitles: [...DEFAULT_TEMPLATE_TITLES],
}

interface AppState {
  projects: Project[]
  tasks: Task[]
  settings: Settings

  addProject: (input: ProjectInput, useTemplate?: boolean) => Project
  updateProject: (id: string, patch: Partial<Project>) => void
  deleteProject: (id: string) => void

  addTask: (input: TaskInput) => Task
  updateTask: (id: string, patch: Partial<Task>) => void
  toggleTaskComplete: (id: string) => void
  deleteTask: (id: string) => void
  reorderTasks: (ids: string[]) => void

  updateSettings: (patch: Partial<Settings>) => void
  setDateFormat: (format: DateFormat) => void
  resetDemoData: () => void
  exportData: () => string
  importData: (json: string) => boolean
}

function stamp(): string {
  return new Date().toISOString()
}

function isProject(value: unknown): value is Project {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as Project).id === 'string' &&
    typeof (value as Project).brand === 'string' &&
    typeof (value as Project).product === 'string'
  )
}

function isTask(value: unknown): value is Task {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as Task).id === 'string' &&
    typeof (value as Task).projectId === 'string' &&
    typeof (value as Task).title === 'string'
  )
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      projects: [],
      tasks: [],
      settings: defaultSettings,

      addProject: (input, useTemplate = true) => {
        const ts = stamp()
        const project: Project = {
          id: uid(),
          brand: input.brand.trim(),
          product: input.product.trim(),
          cooperationType: input.cooperationType,
          cooperationRequirements: input.cooperationRequirements,
          status: input.status ?? 'not_started',
          notes: input.notes,
          startDate: input.startDate,
          launchDate: input.launchDate,
          color: input.color || PROJECT_COLORS[0].value,
          platform: input.platform ?? PLATFORM_OPTIONS[0],
          customPrice: input.customPrice ?? null,
          schedules: input.schedules ?? [],
          createdAt: ts,
          updatedAt: ts,
        }
        const titles = get().settings.templateTitles?.length
          ? get().settings.templateTitles
          : [...DEFAULT_TEMPLATE_TITLES]
        const template = useTemplate ? createDefaultTemplateTasks(project.id, titles) : []
        set((state) => ({
          projects: [project, ...state.projects],
          tasks: [...state.tasks, ...template],
        }))
        return project
      },

      updateProject: (id, patch) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  id: p.id,
                  createdAt: p.createdAt,
                  brand: patch.brand !== undefined ? patch.brand.trim() : p.brand,
                  product: patch.product !== undefined ? patch.product.trim() : p.product,
                  updatedAt: stamp(),
                }
              : p,
          ),
        })),

      deleteProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          tasks: state.tasks.filter((t) => t.projectId !== id),
        })),

      addTask: (input) => {
        const ts = stamp()
        const task: Task = {
          id: uid(),
          projectId: input.projectId,
          title: input.title.trim(),
          description: input.description,
          taskType: input.taskType,
          status: input.status,
          priority: input.priority,
          startDate: input.startDate,
          dueDate: input.dueDate,
          completedAt: input.status === 'completed' ? ts : null,
          createdAt: ts,
          updatedAt: ts,
        }
        set((state) => ({ tasks: [...state.tasks, task] }))
        return task
      },

      updateTask: (id, patch) =>
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id !== id) return t
            const nextStatus: TaskStatus = patch.status ?? t.status
            let completedAt = t.completedAt
            if (patch.status !== undefined && patch.status !== t.status) {
              completedAt = nextStatus === 'completed' ? stamp() : null
            }
            return {
              ...t,
              ...patch,
              id: t.id,
              projectId: t.projectId,
              createdAt: t.createdAt,
              title: patch.title !== undefined ? patch.title.trim() : t.title,
              status: nextStatus,
              completedAt,
              updatedAt: stamp(),
            }
          }),
        })),

      toggleTaskComplete: (id) => {
        const task = get().tasks.find((t) => t.id === id)
        if (!task) return
        get().updateTask(id, { status: task.status === 'completed' ? 'todo' : 'completed' })
        const project = get().projects.find(p => p.id === task.projectId)
        if (project && project.status !== 'cancelled' && project.status !== 'paused') {
          const active = get().tasks.filter(t => t.projectId === task.projectId && t.status !== 'cancelled')
          get().updateProject(project.id, { status: active.length > 0 && active.every(t => t.status === 'completed') ? 'completed' : 'in_progress' })
        }
      },

      reorderTasks: (ids) => {const order=new Map(ids.map((id,index)=>[id,index]));const ts=stamp();set(state=>({tasks:state.tasks.map(task=>order.has(task.id)?{...task,sortOrder:order.get(task.id),updatedAt:ts}:task)}))},
      deleteTask: (id) =>
        set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),

      updateSettings: (patch) =>
        set((state) => ({ settings: { ...state.settings, ...patch } })),

      setDateFormat: (format) =>
        set((state) => ({ settings: { ...state.settings, dateFormat: format } })),

      resetDemoData: () => set({ ...createDemoData() }),

      exportData: () => {
        const { projects, tasks, settings } = get()
        return JSON.stringify({ projects, tasks, settings, exportedAt: stamp() }, null, 2)
      },

      importData: (json) => {
        try {
          const parsed = JSON.parse(json) as Record<string, unknown>
          if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) return false
          const projects = parsed.projects.filter(isProject)
          const tasks = parsed.tasks.filter(isTask)
          if (projects.length === 0 && tasks.length === 0 && parsed.projects.length > 0) return false
          const settings =
            parsed.settings && typeof parsed.settings === 'object'
              ? { ...defaultSettings, ...(parsed.settings as Partial<Settings>) }
              : defaultSettings
          set({ projects, tasks, settings })
          return true
        } catch {
          return false
        }
      },
    }),
    {
      name: STORAGE_KEY,
      storage: appStorage,
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<AppState>
        return {
          ...current,
          ...saved,
          projects: (saved.projects ?? current.projects).map((project, index) => ({
            ...project,
            color: project.color || PROJECT_COLORS[index % PROJECT_COLORS.length].value,
            platform: project.platform ?? PLATFORM_OPTIONS[index % PLATFORM_OPTIONS.length],
            customPrice: project.customPrice ?? null,
            schedules: project.schedules ?? [],
          })),
          settings: {
            ...defaultSettings,
            ...(saved.settings ?? {}),
            platformPrices: {
              ...DEFAULT_PLATFORM_PRICES,
              ...(saved.settings?.platformPrices ?? {}),
            },
            templateTitles: saved.settings?.templateTitles?.length
              ? saved.settings.templateTitles
              : [...DEFAULT_TEMPLATE_TITLES],
          },
        }
      },
      partialize: (state) => ({
        projects: state.projects,
        tasks: state.tasks,
        settings: state.settings,
      }),
    },
  ),
)

// 便于类型推导的占位导出（保证上述联合类型在编译期被引用）
export type { Priority, ProjectStatus }
