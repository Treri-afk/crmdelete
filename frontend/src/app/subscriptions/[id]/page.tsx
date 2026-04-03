'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { Subscription, SubscriptionStatus } from '@/lib/types'
import { intervalMeta, subscriptionStatusMeta, invoiceStatusMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Select from '@/components/ui/Select'

const statusOptions = (['ACTIVE','PAUSED','CANCELLED'] as SubscriptionStatus[]).map(s => ({ value: s, label: subscriptionStatusMeta[s].label }))

export default function SubscriptionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router  = useRouter()
  const [sub, setSub]         = useState<Subscription | null>(null)
  const [generating, setGenerating] = useState(false)

  const load = () => apiFetch<Subscription>(`/api/subscriptions/${id}`).then(setSub)
  useEffect(() => { load() }, [id])

  const updateStatus = async (status: SubscriptionStatus) => {
    await apiFetch(`/api/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); load()
  }

  const generate = async () => {
    setGenerating(true)
    try {
      const inv: any = await apiFetch(`/api/subscriptions/${id}/generate`, { method: 'POST', body: JSON.stringify({}) })
      router.push(`/invoices/${inv.id}`)
    } finally { setGenerating(false) }
  }

  const deleteSub = async () => {
    if (!confirm('Supprimer cet abonnement ?')) return
    await apiFetch(`/api/subscriptions/${id}`, { method: 'DELETE' })
    router.push('/subscriptions')
  }

  if (!sub) return <div className="flex items-center justify-center h-64"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>

  const meta  = subscriptionStatusMeta[sub.status]
  const intv  = intervalMeta[sub.interval]
  const mrr   = sub.amount / intv.months
  const isOverdue = sub.status === 'ACTIVE' && new Date(sub.nextBillingDate) < new Date()
  const totalBilled = (sub.invoices ?? []).reduce((s: number, inv: any) => s + sub.amount, 0)

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-muted hover:text-[#E5E7EB] transition-colors">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          Retour
        </button>
        <div className="flex gap-2">
          {sub.status === 'ACTIVE' && (
            <Button size="sm" loading={generating} onClick={generate}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              Générer facture
            </Button>
          )}
          <Button variant="danger" size="sm" onClick={deleteSub}>Supprimer</Button>
        </div>
      </div>

      <Card>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-lg font-semibold text-[#E5E7EB]">{sub.label}</h2>
              <Badge variant={meta.badge}>{meta.label}</Badge>
            </div>
            <p className="text-sm text-muted">{sub.client?.company || sub.client?.name}</p>
            {sub.description && <p className="text-sm text-muted mt-1">{sub.description}</p>}
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-[#E5E7EB]">{fmt.currency(sub.amount)}</p>
            <p className="text-xs text-muted">{intv.label.toLowerCase()}</p>
            {intv.months > 1 && <p className="text-xs text-muted mt-0.5">≈ {fmt.currency(mrr)} / mois</p>}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Début</p>
            <p className="text-sm text-[#E5E7EB]">{fmt.date(sub.startDate)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Prochaine facture</p>
            <p className={`text-sm font-medium ${isOverdue ? 'text-danger' : 'text-[#E5E7EB]'}`}>
              {fmt.date(sub.nextBillingDate)}{isOverdue && ' ⚠'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Total facturé</p>
            <p className="text-sm text-[#E5E7EB]">{fmt.currency(totalBilled)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Statut</p>
            <Select value={sub.status} onChange={e => updateStatus(e.target.value as SubscriptionStatus)} options={statusOptions} />
          </div>
        </div>
      </Card>

      {/* Invoices history */}
      <Card padding="none">
        <div className="px-5 py-4 border-b border-white/5">
          <h3 className="text-sm font-semibold text-[#E5E7EB]">Historique de facturation</h3>
        </div>
        {!sub.invoices || sub.invoices.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted text-center">Aucune facture générée.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                {['Numéro','Date','Échéance','Statut','Payé'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sub.invoices.map((inv: any) => {
                const imeta = invoiceStatusMeta[inv.status as keyof typeof invoiceStatusMeta]
                const paid  = inv.payments?.reduce((s: number, p: any) => s + p.amount, 0) ?? 0
                return (
                  <tr key={inv.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3">
                      <Link href={`/invoices/${inv.id}`} className="font-mono text-xs text-primary hover:underline">{inv.number}</Link>
                    </td>
                    <td className="px-5 py-3 text-muted text-xs">{fmt.date(inv.issueDate)}</td>
                    <td className="px-5 py-3 text-muted text-xs">{inv.dueDate ? fmt.date(inv.dueDate) : '—'}</td>
                    <td className="px-5 py-3"><Badge variant={imeta.badge}>{imeta.label}</Badge></td>
                    <td className="px-5 py-3 font-medium text-success">{paid > 0 ? fmt.currency(paid) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
