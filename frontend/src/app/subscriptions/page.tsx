'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { Subscription, Client, BillingInterval, SubscriptionStatus } from '@/lib/types'
import { intervalMeta, subscriptionStatusMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

const intervalOptions = (['MONTHLY','QUARTERLY','BIANNUAL','YEARLY'] as BillingInterval[]).map(i => ({ value: i, label: intervalMeta[i].label }))

export default function SubscriptionsPage() {
  const [subs, setSubs]       = useState<Subscription[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [open, setOpen]       = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm]       = useState({ clientId: '', label: '', description: '', amount: '', interval: 'MONTHLY' as BillingInterval, startDate: '' })

  const load = () => apiFetch<Subscription[]>('/api/subscriptions').then(setSubs)
  useEffect(() => { load(); apiFetch<Client[]>('/api/clients').then(setClients) }, [])

  const mrr = subs.filter(s => s.status === 'ACTIVE').reduce((sum, s) => {
    return sum + s.amount / intervalMeta[s.interval].months
  }, 0)

  const submit = async () => {
    setLoading(true)
    try {
      await apiFetch('/api/subscriptions', { method: 'POST', body: JSON.stringify({ ...form, amount: parseFloat(form.amount) }) })
      setOpen(false); setForm({ clientId: '', label: '', description: '', amount: '', interval: 'MONTHLY', startDate: '' }); load()
    } finally { setLoading(false) }
  }

  const clientOptions = [{ value: '', label: 'Sélectionner un client...' }, ...clients.map(c => ({ value: c.id, label: c.company ? `${c.company} — ${c.name}` : c.name }))]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <p className="text-muted text-sm">{subs.filter(s => s.status === 'ACTIVE').length} actif{subs.filter(s=>s.status==='ACTIVE').length!==1?'s':''}</p>
          {mrr > 0 && (
            <span className="text-xs px-2 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20">
              MRR : {fmt.currency(mrr)} / mois
            </span>
          )}
        </div>
        <Button onClick={() => setOpen(true)}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          Nouvel abonnement
        </Button>
      </div>

      <Card padding="none">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              {['Client','Label','Montant','Intervalle','Prochaine fact.','Statut','Factures',''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {subs.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-10 text-center text-muted">Aucun abonnement.</td></tr>
            ) : subs.map(s => {
              const meta = subscriptionStatusMeta[s.status]
              const intv = intervalMeta[s.interval]
              const isOverdue = s.status === 'ACTIVE' && new Date(s.nextBillingDate) < new Date()
              return (
                <tr key={s.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3 text-muted">{s.client?.company || s.client?.name}</td>
                  <td className="px-4 py-3 font-medium text-[#E5E7EB]">{s.label}</td>
                  <td className="px-4 py-3 font-semibold text-[#E5E7EB]">{fmt.currency(s.amount)}</td>
                  <td className="px-4 py-3 text-muted">{intv.label}</td>
                  <td className={`px-4 py-3 text-xs ${isOverdue ? 'text-danger font-medium' : 'text-muted'}`}>
                    {fmt.date(s.nextBillingDate)}
                    {isOverdue && <span className="ml-1">⚠</span>}
                  </td>
                  <td className="px-4 py-3"><Badge variant={meta.badge}>{meta.label}</Badge></td>
                  <td className="px-4 py-3 text-muted text-xs">{s._count?.invoices ?? 0}</td>
                  <td className="px-4 py-3">
                    <Link href={`/subscriptions/${s.id}`} className="text-muted hover:text-[#E5E7EB] transition-colors">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Nouvel abonnement" size="sm">
        <div className="space-y-4">
          <Select label="Client *" value={form.clientId} onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))} options={clientOptions} />
          <Input label="Label *" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} placeholder="Maintenance site vitrine" />
          <Input label="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Mises à jour, sauvegardes, monitoring..." />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Montant (€) *" type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="150.00" />
            <Select label="Intervalle" value={form.interval} onChange={e => setForm(f => ({ ...f, interval: e.target.value as BillingInterval }))} options={intervalOptions} />
          </div>
          <Input label="Date de début" type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Annuler</Button>
            <Button className="flex-1" loading={loading} onClick={submit} disabled={!form.clientId || !form.label || !form.amount}>Créer</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
