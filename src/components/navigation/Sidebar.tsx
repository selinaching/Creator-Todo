import { NavLink } from 'react-router-dom'
import { Clapperboard, Plus } from 'lucide-react'
import { allNavItems } from './navItems'

interface SidebarProps {
  onNewProject: () => void
}

export function Sidebar({ onNewProject }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-cream-200 bg-white lg:flex">
      <div className="flex h-16 items-center gap-2.5 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
          <Clapperboard size={19} />
        </div>
        <div>
          <p className="text-[15px] font-bold leading-5 tracking-tight text-ink-900">CreatorFlow</p>
          <p className="text-[10px] leading-3 text-ink-400">广告合作管理</p>
        </div>
      </div>

      <div className="px-4 pb-1">
        <button type="button" className="btn-primary w-full" onClick={onNewProject}>
          <Plus size={16} /> 新建项目
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {allNavItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-ink-500 hover:bg-cream-50 hover:text-ink-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={19} strokeWidth={isActive ? 2.3 : 1.9} />
                  {item.label}
                  {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-600" />}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="mx-3 mb-4 rounded-xl bg-cream-50 p-3.5">
        <p className="text-[11px] font-semibold text-ink-600">前端演示版 V1.0</p>
        <p className="mt-1 text-[10px] leading-relaxed text-ink-400">
          数据保存在本机浏览器，刷新不会丢失。
        </p>
      </div>
    </aside>
  )
}
