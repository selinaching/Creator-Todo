import { Odometer } from '../../components/ui/Odometer'
import { useState } from 'react'
import { ChevronRight, Info, Settings2, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Modal } from '../../components/ui/Modal'
import { useAppStore } from '../../store/useAppStore'
import {
  PLATFORM_META,
  PROJECT_STATUS_LABELS,
  projectRevenue,
  totalRevenue,
  type Project,
} from '../../types'
import { fmt } from '../../utils'

type DetailKind = 'projects' | 'revenue' | null

const money = (n: number) => `¥${n.toLocaleString('zh-CN')}`

export function ProfilePage() {
  const navigate = useNavigate()
  const projects = useAppStore((s) => s.projects)
  const settings = useAppStore((s) => s.settings)

  const [detail, setDetail] = useState<DetailKind>(null)

  const name = settings.userName.trim() || '创作者'
  const revenue = totalRevenue(projects, settings.platformPrices)

  return (
    <div className="space-y-5">
      <section>
        <h2 className="text-2xl font-bold tracking-tight text-ink-900">我的</h2>
      </section>

      <section className="card p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slateblue-600 text-white shadow-lg shadow-slateblue-100">
            {settings.avatar ? (
              <img src={settings.avatar} alt="头像" className="h-full w-full object-cover" />
            ) : (
              <UserRound size={28} />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-ink-900">{name}</p>
          </div>
        </div>

        {/* 已合作 / 已赚米：点击看明细 */}
        <div className="mt-5 grid grid-cols-2 divide-x divide-cream-200 rounded-xl bg-cream-50 py-4 text-center">
          <button
            type="button"
            onClick={() => setDetail('projects')}
            className="group px-2 transition-colors hover:bg-cream-100"
            aria-label="查看已合作明细"
          >
            <p className="text-2xl font-black tracking-tight text-slateblue-800">{<Odometer value={projects.length} />}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-ink-400">
              已合作 <ChevronRight size={11} className="transition-transform group-hover:translate-x-0.5" />
            </p>
          </button>
          <button
            type="button"
            onClick={() => setDetail('revenue')}
            className="group px-2 transition-colors hover:bg-cream-100"
            aria-label="查看已赚米明细"
          >
            <p className="text-2xl font-black tracking-tight text-sage-700">{<Odometer value={money(revenue)} />}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-ink-400">
              已赚米 <ChevronRight size={11} className="transition-transform group-hover:translate-x-0.5" />
            </p>
          </button>
        </div>
      </section>

      <section className="card divide-y divide-cream-200 px-4">
        <Row
          icon={<Settings2 size={18} />}
          tint="bg-slateblue-50 text-slateblue-600"
          title="设置"
          description="昵称、头像、平台接单费用、日期格式"
          onClick={() => navigate('/settings')}
        />
        <Row
          icon={<Info size={18} />}
          tint="bg-cream-100 text-ink-500"
          title="关于产品"
          description="CreatorFlow · 纯前端本地演示"
          onClick={() => navigate('/settings')}
        />
      </section>

      {/* 已合作明细 */}
      <Modal
        open={detail === 'projects'}
        onClose={() => setDetail(null)}
        title="已合作明细"
        subtitle={`共 ${projects.length} 个广告项目`}
      >
        {projects.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">还没有添加合作项目。</p>
        ) : (
          <div className="divide-y divide-cream-200 overflow-hidden rounded-xl border border-cream-200">
            {projects.map((p) => {
              const meta = PLATFORM_META[p.platform] ?? PLATFORM_META.douyin
              return (
                <div key={p.id} className="flex items-center gap-3 bg-white px-3 py-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{ backgroundColor: meta.bg, color: meta.text }}
                  >
                    {meta.short}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-800">
                      {p.brand} · {p.product}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-400">
                      {meta.label} · {PROJECT_STATUS_LABELS[p.status]} · {fmt(p.startDate)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Modal>

      {/* 已赚米明细 */}
      <Modal
        open={detail === 'revenue'}
        onClose={() => setDetail(null)}
        title="已赚米明细"
        subtitle="按平台单条报价累计"
      >
        {projects.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">还没有可统计的项目。</p>
        ) : (
          <div className="space-y-3">
            <div className="divide-y divide-cream-200 overflow-hidden rounded-xl border border-cream-200">
              {projects.map((p) => (
                <RevenueRow
                  key={p.id}
                  project={p}
                  price={projectRevenue(p, settings.platformPrices)}
                  custom={p.customPrice != null}
                />
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slateblue-600 px-4 py-3 text-white">
              <span className="text-sm font-medium">合计</span>
              <span className="text-lg font-black">{money(revenue)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function RevenueRow({ project, price, custom }: { project: Project; price: number; custom?: boolean }) {
  const meta = PLATFORM_META[project.platform] ?? PLATFORM_META.douyin
  return (
    <div className="flex items-center gap-3 bg-white px-3 py-2.5">
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
        style={{ backgroundColor: meta.bg, color: meta.text }}
      >
        {meta.short}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink-800">
          {project.brand} · {project.product}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-400">
          {meta.label} · 单价 {money(price)}
          {custom && <span className="ml-1 rounded bg-sage-100 px-1 py-0.5 text-sage-700">自定义</span>}
        </p>
      </div>
      <span className="shrink-0 text-sm font-semibold text-sage-700">{money(price)}</span>
    </div>
  )
}

function Row({
  icon,
  tint,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode
  tint: string
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 py-3.5 text-left transition-colors hover:bg-cream-50/60"
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-ink-800">{title}</span>
        <span className="mt-0.5 block truncate text-[11px] text-ink-400">{description}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-ink-300" />
    </button>
  )
}
