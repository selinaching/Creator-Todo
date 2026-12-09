import { CalendarDays, ListTodo, Settings, UserRound } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: typeof ListTodo
  end?: boolean
}

/** 底部主导航：TODO、日历（➕ 录入在两者之间，单独渲染）。 */
export const primaryNavItems: NavItem[] = [
  { to: '/', label: 'TODO', icon: ListTodo, end: true },
  { to: '/calendar', label: '日历', icon: CalendarDays },
]

/** 「我的」已移到顶部右上角图标。 */
export const settingsNavItem: NavItem = { to: '/settings', label: '设置', icon: Settings }
export const profileNavItem: NavItem = { to: '/profile', label: '我的', icon: UserRound }

export const allNavItems: NavItem[] = [
  ...primaryNavItems,
  profileNavItem,
  settingsNavItem,
]
