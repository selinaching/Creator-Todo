import { createJSONStorage, type StateStorage } from 'zustand/middleware'

/**
 * 存储适配层：UI 与数据层解耦。
 * 后续如需切换到 IndexedDB 或云端，只需替换 browserStorage 实现。
 */
export const browserStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      // 隐私模式或存储配额不足时静默降级为内存态
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      // noop
    }
  },
}

export const appStorage = createJSONStorage(() => browserStorage)

export const STORAGE_KEY = 'creatorflow-app-v1'
