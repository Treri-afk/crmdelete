'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { Invoice, InvoiceStatus, PaymentMethod } from '@/lib/types'
import { invoiceStatusMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Select from '@/components/ui/Select'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'

const statusOptions = (['DRAFT','SENT','PAID','OVERDUE','CANCELLED'] as InvoiceStatus[]).map(s => ({ value: s, label: invoiceStatusMeta[s].label }))
const methodOptions = (['BANK_TRANSFER','CARD','CASH','CHECK','OTHER'] as PaymentMethod[]).map(m => ({ value: m, label: m.replace('_', ' ') }))

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router  = useRouter()
  const [inv, setInv]           = useState<Invoice | null>(null)
  const [payModal, setPayModal] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [payForm, setPayForm]   = useState({ amount: '', method: 'BANK_TRANSFER' as PaymentMethod, reference: '', paidAt: '' })

  const load = () => apiFetch<Invoice>(`/api/invoices/${id}`).then(setInv)
  useEffect(() => { load() }, [id])

  const updateStatus = async (status: InvoiceStatus) => {
    await apiFetch(`/api/invoices/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); load()
  }

  const addPayment = async () => {
    setSaving(true)
    try {
      await apiFetch('/api/payments', { method: 'POST', body: JSON.stringify({ invoiceId: id, amount: parseFloat(payForm.amount), method: payForm.method, reference: payForm.reference || undefined, paidAt: payForm.paidAt || undefined }) })
      setPayModal(false); setPayForm({ amount: '', method: 'BANK_TRANSFER', reference: '', paidAt: '' }); load()
    } finally { setSaving(false) }
  }

  if (!inv) return <div className="flex items-center justify-center h-64"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>

  const total   = inv.quote?.lineItems?.reduce((s, i) => s + i.quantity * i.unitPrice, 0) ?? 0
  const paid    = inv.payments?.reduce((s, p) => s + p.amount, 0) ?? 0
  const balance = total - paid
  const meta    = invoiceStatusMeta[inv.status]

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-muted hover:text-[#E5E7EB] transition-colors">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          Back
        </button>
        <div className="flex gap-2">
          <a href={`/print/invoice/${id}`} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              Imprimer
            </Button>
          </a>
          {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
            <Button size="sm" onClick={() => setPayModal(true)}>Enregistrer paiement</Button>
          )}
        </div>
      </div>

      <Card>
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-xs text-muted mb-1">{inv.number}</p>
            <h2 className="text-lg font-semibold text-[#E5E7EB]">{inv.quote?.deal?.title}</h2>
            <p className="text-sm text-muted">{(inv.quote?.deal as any)?.client?.name ?? '—'}</p>
          </div>
          <Badge variant={meta.badge} className="text-sm px-3 py-1">{meta.label}</Badge>
        </div>
        <div className="mt-5 grid grid-cols-4 gap-4">
          <div><p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Total</p><p className="text-base font-semibold text-[#E5E7EB]">{fmt.currency(total)}</p></div>
          <div><p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Paid</p><p className="text-base font-semibold text-success">{fmt.currency(paid)}</p></div>
          <div><p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Balance</p><p className={`text-base font-semibold ${balance > 0 ? 'text-danger' : 'text-muted'}`}>{fmt.currency(balance)}</p></div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Status</p>
            <Select value={inv.status} onChange={e => updateStatus(e.target.value as InvoiceStatus)} options={statusOptions} />
          </div>
        </div>
      </Card>

      <Card padding="none">
        <div className="px-5 py-4 border-b border-white/5"><h3 className="text-sm font-semibold text-[#E5E7EB]">Line Items</h3></div>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-white/5">{['Description','Qty','Unit Price','Total'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider last:text-right">{h}</th>)}</tr></thead>
          <tbody>
            {inv.quote?.lineItems?.map(item => (
              <tr key={item.id} className="border-b border-white/[0.04] last:border-0">
                <td className="px-5 py-3 text-[#E5E7EB]">{item.description}</td>
                <td className="px-5 py-3 text-muted">{item.quantity}</td>
                <td className="px-5 py-3 text-muted">{fmt.currency(item.unitPrice)}</td>
                <td className="px-5 py-3 text-right font-medium text-[#E5E7EB]">{fmt.currency(item.quantity * item.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr className="border-t border-white/5"><td colSpan={3} className="px-5 py-4 text-right text-sm font-medium text-muted">Total</td><td className="px-5 py-4 text-right text-lg font-semibold text-[#E5E7EB]">{fmt.currency(total)}</td></tr></tfoot>
        </table>
      </Card>

      {inv.payments && inv.payments.length > 0 && (
        <Card padding="none">
          <div className="px-5 py-4 border-b border-white/5"><h3 className="text-sm font-semibold text-[#E5E7EB]">Payments</h3></div>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">{['Date','Amount','Method','Reference'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>)}</tr></thead>
            <tbody>
              {inv.payments.map(p => (
                <tr key={p.id} className="border-b border-white/[0.04] last:border-0">
                  <td className="px-5 py-3 text-muted text-xs">{fmt.date(p.paidAt)}</td>
                  <td className="px-5 py-3 font-medium text-success">{fmt.currency(p.amount)}</td>
                  <td className="px-5 py-3 text-muted">{p.method.replace('_', ' ')}</td>
                  <td className="px-5 py-3 text-muted">{p.reference ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={payModal} onClose={() => setPayModal(false)} title="Record Payment" size="sm">
        <div className="space-y-4">
          <Input label="Amount (€) *" type="number" step="0.01" value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} placeholder={fmt.currency(balance)} />
          <Select label="Method" value={payForm.method} onChange={e => setPayForm(f => ({ ...f, method: e.target.value as PaymentMethod }))} options={methodOptions} />
          <Input label="Reference" value={payForm.reference} onChange={e => setPayForm(f => ({ ...f, reference: e.target.value }))} placeholder="Wire ref, cheque #..." />
          <Input label="Date" type="date" value={payForm.paidAt} onChange={e => setPayForm(f => ({ ...f, paidAt: e.target.value }))} />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setPayModal(false)}>Cancel</Button>
            <Button className="flex-1" loading={saving} onClick={addPayment} disabled={!payForm.amount}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
