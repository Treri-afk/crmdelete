'use client'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { Invoice, Payment, PaymentMethod } from '@/lib/types'
import { fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

const methodOptions = (['BANK_TRANSFER','CARD','CASH','CHECK','OTHER'] as PaymentMethod[]).map(m => ({
  value: m, label: m.replace('_', ' '),
}))

export default function PaymentsPage() {
  const [payments, setPayments]   = useState<Payment[]>([])
  const [invoices, setInvoices]   = useState<Invoice[]>([])
  const [open, setOpen]           = useState(false)
  const [loading, setLoading]     = useState(false)
  const [form, setForm]           = useState({ invoiceId: '', amount: '', method: 'BANK_TRANSFER' as PaymentMethod, reference: '', paidAt: '' })

  const load = () => apiFetch<Payment[]>('/api/payments').then(setPayments)

  useEffect(() => {
    load()
    apiFetch<Invoice[]>('/api/invoices').then(invs =>
      setInvoices(invs.filter(i => i.status !== 'PAID' && i.status !== 'CANCELLED'))
    )
  }, [])

  const selectedInvoice = invoices.find(i => i.id === form.invoiceId)
  const invoiceBalance  = selectedInvoice
    ? (selectedInvoice.quote?.lineItems?.reduce((s, i) => s + i.quantity * i.unitPrice * (1 - i.discount / 100), 0) ?? 0)
      - (selectedInvoice.payments?.reduce((s, p) => s + p.amount, 0) ?? 0)
    : 0

  const submit = async () => {
    setLoading(true)
    try {
      await apiFetch('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          invoiceId: form.invoiceId,
          amount: parseFloat(form.amount),
          method: form.method,
          reference: form.reference || undefined,
          paidAt: form.paidAt || undefined,
        }),
      })
      setOpen(false)
      setForm({ invoiceId: '', amount: '', method: 'BANK_TRANSFER', reference: '', paidAt: '' })
      load()
    } finally { setLoading(false) }
  }

  const invoiceOptions = [
    { value: '', label: 'Sélectionner une facture...' },
    ...invoices.map(i => ({
      value: i.id,
      label: `${i.number} — ${(i.quote?.deal as any)?.client?.name ?? ''} (${fmt.currency(
        (i.quote?.lineItems?.reduce((s, l) => s + l.quantity * l.unitPrice * (1 - l.discount / 100), 0) ?? 0) -
        (i.payments?.reduce((s, p) => s + p.amount, 0) ?? 0)
      )} restant)`,
    })),
  ]

  const totalReceived = payments.reduce((s, p) => s + p.amount, 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <p className="text-muted text-sm">{payments.length} paiement{payments.length !== 1 ? 's' : ''}</p>
          {totalReceived > 0 && (
            <span className="text-xs px-2 py-1 rounded-lg bg-success/10 text-success border border-success/20">
              {fmt.currency(totalReceived)} encaissé
            </span>
          )}
        </div>
        <Button onClick={() => setOpen(true)}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          Enregistrer paiement
        </Button>
      </div>

      <Card padding="none">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              {['Date','Facture','Client','Montant','Méthode','Référence'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">Aucun paiement enregistré.</td></tr>
            ) : payments.map(p => (
              <tr key={p.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 text-muted text-xs">{fmt.date(p.paidAt)}</td>
                <td className="px-4 py-3 font-mono text-xs text-primary">{(p.invoice as any)?.number ?? '—'}</td>
                <td className="px-4 py-3 text-muted">{(p.invoice?.quote?.deal as any)?.client?.name ?? '—'}</td>
                <td className="px-4 py-3 font-semibold text-success">{fmt.currency(p.amount)}</td>
                <td className="px-4 py-3 text-muted">{p.method.replace('_', ' ')}</td>
                <td className="px-4 py-3 text-muted">{p.reference ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Enregistrer un paiement" size="sm">
        <div className="space-y-4">
          <Select label="Facture *" value={form.invoiceId} onChange={e => setForm(f => ({ ...f, invoiceId: e.target.value, amount: '' }))} options={invoiceOptions} />
          {invoiceBalance > 0 && (
            <p className="text-xs text-muted bg-secondary/50 px-3 py-2 rounded-lg">
              Solde restant : <span className="text-[#E5E7EB] font-medium">{fmt.currency(invoiceBalance)}</span>
            </p>
          )}
          <Input
            label="Montant (€) *" type="number" step="0.01"
            value={form.amount}
            placeholder={invoiceBalance > 0 ? String(invoiceBalance.toFixed(2)) : '0.00'}
            onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
          />
          <Select label="Méthode" value={form.method} onChange={e => setForm(f => ({ ...f, method: e.target.value as PaymentMethod }))} options={methodOptions} />
          <Input label="Référence" value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} placeholder="Virement ref. 2025-..." />
          <Input label="Date" type="date" value={form.paidAt} onChange={e => setForm(f => ({ ...f, paidAt: e.target.value }))} />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Annuler</Button>
            <Button className="flex-1" loading={loading} onClick={submit} disabled={!form.invoiceId || !form.amount}>Enregistrer</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
