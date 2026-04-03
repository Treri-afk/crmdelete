'use client'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { Deal, Client, DealStatus } from '@/lib/types'
import { dealStatusMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

const STAGES: DealStatus[] = ['LEAD','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST']

const statusOptions = STAGES.map(s => ({ value: s, label: dealStatusMeta[s].label }))

export default function DealsPage() {
  const [deals, setDeals]   = useState<Deal[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [view, setView]     = useState<'kanban' | 'list'>('kanban')
  const [open, setOpen]     = useState(false)
  const [loading, setLoading] = useState(false)
  const [editDeal, setEditDeal] = useState<Deal | null>(null)
  const [form, setForm]     = useState({ title: '', value: '', status: 'LEAD' as DealStatus, clientId: '' })

  const load = () => apiFetch<Deal[]>('/api/deals').then(setDeals)
  useEffect(() => {
    load()
    apiFetch<Client[]>('/api/clients').then(setClients)
  }, [])

  const openCreate = () => { setEditDeal(null); setForm({ title: '', value: '', status: 'LEAD', clientId: '' }); setOpen(true) }
  const openEdit   = (d: Deal) => { setEditDeal(d); setForm({ title: d.title, value: String(d.value), status: d.status, clientId: d.clientId }); setOpen(true) }

  const submit = async () => {
    setLoading(true)
    const payload = { ...form, value: parseFloat(form.value) || 0 }
    try {
      if (editDeal) await apiFetch(`/api/deals/${editDeal.id}`, { method: 'PATCH', body: JSON.stringify({ title: payload.title, value: payload.value, status: payload.status }) })
      else await apiFetch('/api/deals', { method: 'POST', body: JSON.stringify(payload) })
      setOpen(false); load()
    } finally { setLoading(false) }
  }

  const deleteDeal = async (id: string) => {
    if (!confirm('Delete this deal?')) return
    await apiFetch(`/api/deals/${id}`, { method: 'DELETE' }); load()
  }

  const updateStatus = async (id: string, status: DealStatus) => {
    await apiFetch(`/api/deals/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); load()
  }

  const clientOptions = [{ value: '', label: 'Select client...' }, ...clients.map(c => ({ value: c.id, label: c.name }))]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 p-1 bg-secondary rounded-xl">
          {(['kanban','list'] as const).map(v => (
            <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-all ${view === v ? 'bg-surface text-[#E5E7EB] shadow-sm' : 'text-muted hover:text-[#E5E7EB]'}`}>{v}</button>
          ))}
        </div>
        <Button onClick={openCreate}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          New Deal
        </Button>
      </div>

      {view === 'kanban' ? (
        <KanbanView deals={deals} onEdit={openEdit} onDelete={deleteDeal} onStatusChange={updateStatus} />
      ) : (
        <ListView deals={deals} onEdit={openEdit} onDelete={deleteDeal} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editDeal ? 'Edit Deal' : 'New Deal'} size="sm">
        <div className="space-y-4">
          <Input label="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Website redesign" />
          <Input label="Value (€)" type="number" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} placeholder="0" />
          <Select label="Status" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as DealStatus }))} options={statusOptions} />
          {!editDeal && <Select label="Client *" value={form.clientId} onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))} options={clientOptions} />}
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="flex-1" loading={loading} onClick={submit} disabled={!form.title.trim() || (!editDeal && !form.clientId)}>
              {editDeal ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function KanbanView({ deals, onEdit, onDelete, onStatusChange }: {
  deals: Deal[]
  onEdit: (d: Deal) => void
  onDelete: (id: string) => void
  onStatusChange: (id: string, s: DealStatus) => void
}) {
  const stages: DealStatus[] = ['LEAD','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST']
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {stages.map(stage => {
        const col = deals.filter(d => d.status === stage)
        const meta = dealStatusMeta[stage]
        const total = col.reduce((s, d) => s + d.value, 0)
        return (
          <div key={stage} className="flex-shrink-0 w-56">
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-2">
                <Badge variant={meta.badge}>{meta.label}</Badge>
                <span className="text-xs text-muted">{col.length}</span>
              </div>
              {total > 0 && <span className="text-xs text-muted">{fmt.currency(total)}</span>}
            </div>
            <div className="space-y-2 min-h-20">
              {col.map(deal => (
                <DealCard key={deal.id} deal={deal} onEdit={onEdit} onDelete={onDelete} onStatusChange={onStatusChange} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DealCard({ deal, onEdit, onDelete, onStatusChange }: {
  deal: Deal
  onEdit: (d: Deal) => void
  onDelete: (id: string) => void
  onStatusChange: (id: string, s: DealStatus) => void
}) {
  const stages: DealStatus[] = ['LEAD','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST']
  const currentIdx = stages.indexOf(deal.status)
  return (
    <Card padding="sm" className="group cursor-pointer hover:border-white/10 transition-all">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-[#E5E7EB] leading-snug">{deal.title}</p>
        <button onClick={() => onEdit(deal)} className="opacity-0 group-hover:opacity-100 text-muted hover:text-[#E5E7EB] transition-all shrink-0">
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
        </button>
      </div>
      {deal.client && <p className="text-[10px] text-muted mt-1">{deal.client.name}</p>}
      <div className="flex items-center justify-between mt-3">
        <span className="text-xs font-semibold text-[#E5E7EB]">{fmt.currency(deal.value)}</span>
        <div className="flex gap-1">
          {currentIdx > 0 && (
            <button onClick={() => onStatusChange(deal.id, stages[currentIdx - 1])} className="w-5 h-5 rounded flex items-center justify-center text-muted hover:bg-white/10 transition-colors">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
          )}
          {currentIdx < stages.length - 1 && (
            <button onClick={() => onStatusChange(deal.id, stages[currentIdx + 1])} className="w-5 h-5 rounded flex items-center justify-center text-muted hover:bg-white/10 transition-colors">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          )}
        </div>
      </div>
    </Card>
  )
}

function ListView({ deals, onEdit, onDelete }: { deals: Deal[]; onEdit: (d: Deal) => void; onDelete: (id: string) => void }) {
  return (
    <Card padding="none">
      <div className="w-full overflow-x-auto rounded-xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              {['Deal','Client','Value','Status','Date',''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {deals.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No deals yet.</td></tr>
            ) : deals.map(d => {
              const meta = dealStatusMeta[d.status]
              return (
                <tr key={d.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3 font-medium text-[#E5E7EB]">{d.title}</td>
                  <td className="px-4 py-3 text-muted">{d.client?.name ?? '—'}</td>
                  <td className="px-4 py-3 font-medium text-[#E5E7EB]">{fmt.currency(d.value)}</td>
                  <td className="px-4 py-3"><Badge variant={meta.badge}>{meta.label}</Badge></td>
                  <td className="px-4 py-3 text-muted text-xs">{fmt.date(d.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => onEdit(d)} className="text-muted hover:text-[#E5E7EB] transition-colors">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
                      </button>
                      <button onClick={() => onDelete(d.id)} className="text-muted hover:text-danger transition-colors">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
