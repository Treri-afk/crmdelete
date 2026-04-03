'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { dealStatusMeta, taskStatusMeta, taskPriorityMeta, projectPriorityMeta, fmt } from '@/lib/utils'
import { DealStatus, Task, Project } from '@/lib/types'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'

interface Stats {
  clients: number
  monthlyRevenue: number
  totalRevenue: number
  unpaidCount: number
  unpaidAmount: number
  mrr: number
  activeSubscriptions: number
  pipeline: { status: DealStatus; count: number; value: number }[]
  recentPayments: any[]
}

export default function DashboardPage() {
  const [stats, setStats]       = useState<Stats | null>(null)
  const [tasks, setTasks]       = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  useEffect(() => {
    apiFetch<Stats>('/api/dashboard/stats').then(setStats)
    apiFetch<Task[]>('/api/tasks').then(t => setTasks(t.filter(x => x.status !== 'DONE').slice(0, 5)))
    apiFetch<Project[]>('/api/projects').then(list => {
      const today = new Date().toISOString().slice(0, 10)
      const urgent = list.filter(p =>
        p.status === 'ACTIVE' && p.deadline && p.deadline.slice(0, 10) <= new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
      )
      setProjects(urgent.slice(0, 4))
    })
  }, [])

  if (!stats) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const topStats = [
    { label: 'Revenus ce mois',  value: fmt.currency(stats.monthlyRevenue), sub: 'encaissé',                   accent: 'text-success' },
    { label: 'MRR',              value: fmt.currency(stats.mrr),            sub: `${stats.activeSubscriptions} abonnement${stats.activeSubscriptions !== 1 ? 's' : ''}`, accent: 'text-primary' },
    { label: 'Factures impayées',value: fmt.currency(stats.unpaidAmount),   sub: `${stats.unpaidCount} en attente`, accent: stats.unpaidAmount > 0 ? 'text-danger' : 'text-muted' },
    { label: 'Clients',          value: String(stats.clients),              sub: 'total',                      accent: 'text-[#E5E7EB]' },
  ]

  const wonDeals  = stats.pipeline.find(p => p.status === 'WON')
  const openDeals = stats.pipeline.filter(p => !['WON','LOST'].includes(p.status))
  const openCount = openDeals.reduce((s, p) => s + p.count, 0)
  const openValue = openDeals.reduce((s, p) => s + p.value, 0)

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4">
        {topStats.map(s => (
          <Card key={s.label}>
            <p className="text-xs font-medium text-muted mb-3">{s.label}</p>
            <p className={`text-2xl font-semibold tabular-nums ${s.accent}`}>{s.value}</p>
            <p className="text-xs text-muted mt-2">{s.sub}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Pipeline */}
        <Card className="col-span-2" padding="none">
          <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E5E7EB]">Deal Pipeline</h2>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span>{openCount} open</span>
              <span className="text-[#E5E7EB] font-medium">{fmt.currency(openValue)}</span>
            </div>
          </div>
          <div className="p-5 space-y-3">
            {stats.pipeline.length === 0 ? (
              <p className="text-sm text-muted text-center py-6">No deals yet.</p>
            ) : stats.pipeline.map(p => {
              const meta    = dealStatusMeta[p.status]
              const maxVal  = Math.max(...stats.pipeline.map(x => x.value), 1)
              const pct     = Math.round((p.value / maxVal) * 100)
              return (
                <div key={p.status} className="flex items-center gap-3">
                  <div className="w-24 shrink-0">
                    <Badge variant={meta.badge}>{meta.label}</Badge>
                  </div>
                  <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary/60 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    <span className="text-muted w-6 text-right">{p.count}</span>
                    <span className="text-[#E5E7EB] font-medium w-24 text-right tabular-nums">{fmt.currency(p.value)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Quick links */}
        <div className="space-y-3">
          <Card className="flex items-center justify-between group cursor-pointer hover:border-white/10 transition-all">
            <div>
              <p className="text-sm font-medium text-[#E5E7EB]">Won Deals</p>
              <p className="text-xs text-muted mt-0.5">{wonDeals?.count ?? 0} deals · {fmt.currency(wonDeals?.value ?? 0)}</p>
            </div>
            <span className="text-2xl font-bold text-success tabular-nums">{wonDeals?.count ?? 0}</span>
          </Card>

          {stats.unpaidAmount > 0 && (
            <Link href="/invoices">
              <Card className="flex items-center justify-between hover:border-danger/20 transition-all cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-danger">Unpaid Invoices</p>
                  <p className="text-xs text-muted mt-0.5">{stats.unpaidCount} pending</p>
                </div>
                <span className="text-base font-bold text-danger tabular-nums">{fmt.currency(stats.unpaidAmount)}</span>
              </Card>
            </Link>
          )}

          <Link href="/deals">
            <Card className="flex items-center justify-between hover:border-white/10 transition-all cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#E5E7EB]">Open Pipeline</p>
                <p className="text-xs text-muted mt-0.5">{openCount} active deals</p>
              </div>
              <span className="text-base font-bold text-primary tabular-nums">{fmt.currency(openValue)}</span>
            </Card>
          </Link>
        </div>
      </div>

      {/* Urgent projects widget */}
      {projects.length > 0 && (
        <Card padding="none">
          <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-danger">Projets urgents</h2>
            <Link href="/projects" className="text-xs text-muted hover:text-primary transition-colors">Voir tout</Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {projects.map(p => {
              const tasks  = p.tasks ?? []
              const total  = tasks.length
              const done   = tasks.filter(t => t.status === 'DONE').length
              const pct    = total === 0 ? 0 : Math.round((done / total) * 100)
              const days   = p.deadline ? Math.ceil((new Date(p.deadline).getTime() - Date.now()) / 86_400_000) : null
              const pMeta  = projectPriorityMeta[p.priority]
              return (
                <Link key={p.id} href={`/projects/${p.id}`}>
                  <div className="flex items-center gap-4 px-5 py-3 hover:bg-white/[0.02] transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[#E5E7EB] truncate">{p.title}</p>
                        <Badge variant={pMeta.badge}>{pMeta.label}</Badge>
                      </div>
                      {total > 0 && (
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${pct === 100 ? 'bg-success' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[10px] text-muted shrink-0">{done}/{total}</span>
                        </div>
                      )}
                    </div>
                    {days !== null && (
                      <span className={`text-xs shrink-0 font-semibold tabular-nums ${days < 0 ? 'text-danger' : days <= 3 ? 'text-danger' : 'text-amber-400'}`}>
                        {days < 0 ? `${Math.abs(days)}j retard` : days === 0 ? "Auj." : `J-${days}`}
                      </span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        </Card>
      )}

      {/* Tasks widget */}
      {tasks.length > 0 && (
        <Card padding="none">
          <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E5E7EB]">Tâches à faire</h2>
            <Link href="/tasks" className="text-xs text-muted hover:text-primary transition-colors">Voir tout</Link>
          </div>
          <ul className="divide-y divide-white/[0.04]">
            {tasks.map(t => {
              const pMeta = taskPriorityMeta[t.priority]
              const sMeta = taskStatusMeta[t.status]
              const todayStr = new Date().toISOString().slice(0, 10)
              const isOverdue = t.dueDate && t.dueDate.slice(0, 10) < todayStr
              return (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors">
                  <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: t.priority === 'URGENT' ? 'var(--color-danger)' : t.priority === 'HIGH' ? 'var(--color-warning)' : undefined, background: t.priority === 'MEDIUM' ? 'rgb(99 102 241)' : t.priority === 'LOW' ? 'rgb(107 114 128)' : undefined }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#E5E7EB] truncate">{t.title}</p>
                    {(t.client || t.deal) && (
                      <p className="text-xs text-muted truncate">{t.client?.name ?? t.deal?.title}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {t.dueDate && (
                      <span className={`text-xs ${isOverdue ? 'text-danger' : 'text-muted'}`}>{fmt.dateShort(t.dueDate)}</span>
                    )}
                    <Badge variant={sMeta.badge}>{sMeta.label}</Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      {/* Recent payments */}
      {stats.recentPayments.length > 0 && (
        <Card padding="none">
          <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E5E7EB]">Recent Payments</h2>
            <Link href="/payments" className="text-xs text-muted hover:text-primary transition-colors">View all</Link>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {stats.recentPayments.map((p: any) => (
                <tr key={p.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3 text-muted text-xs w-28">{fmt.dateShort(p.paidAt)}</td>
                  <td className="px-5 py-3 text-[#E5E7EB]">{p.invoice?.quote?.deal?.client?.name ?? '—'}</td>
                  <td className="px-5 py-3 text-muted text-xs">{p.invoice?.quote?.deal?.title ?? '—'}</td>
                  <td className="px-5 py-3 font-mono text-xs text-primary">{p.invoice?.number ?? '—'}</td>
                  <td className="px-5 py-3 text-right font-semibold text-success">{fmt.currency(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
