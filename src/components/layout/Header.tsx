import { ExpandingSearch } from '../ui/ExpandingSearch'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import { allNavItems } from '../navigation/navItems'
import { fmt } from '../../utils'
import { useAppStore } from '../../store/useAppStore'

export function Header() {
  const [stuck, setStuck] = useState(false)
  useEffect(() => { const sync = () => setStuck(window.scrollY > 0); sync(); window.addEventListener('scroll', sync, { passive: true }); return () => window.removeEventListener('scroll', sync) }, [])
  const location = useLocation()
  const settings = useAppStore((s) => s.settings)
  const current = allNavItems.find(
    (item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to),
  )
  const name = settings.userName.trim() || '创作者'

  return (
    <header className={`safe-top sticky top-0 z-30 ${stuck ? 'is-stuck' : ''}`}>
      <div className="header-surface mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* 手机端：Hi {name} + tagline */}
        <Link to="/profile" className="flex items-center gap-2 lg:hidden">
          <div>
            <p className="text-[17px] font-bold leading-5 tracking-tight text-ink-900">Hi {name}!</p>
            <p className="text-[10px] text-ink-400">Move Better Every Day</p>
          </div>
        </Link>

        {/* 桌面端：当前页标题 */}
        <div className="hidden lg:block">
          <h1 className="text-lg font-semibold text-ink-900">{current?.label ?? 'CreatorFlow'}</h1>
          <p className="text-[11px] text-ink-400">{fmt(new Date(), settings.dateFormat)}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExpandingSearch />
          <Link
            to="/profile"
            className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 shadow-sm transition-colors ${
              settings.avatar ? 'border-sage-300' : 'border-cream-200 bg-white text-ink-600'
            }`}
            aria-label="进入我的"
          >
            {settings.avatar ? (
              <img src={settings.avatar} alt="头像" className="h-full w-full object-cover" />
            ) : (
              <UserRound size={18} />
            )}
          </Link>
        </div>
      </div>
    </header>
  )
}
