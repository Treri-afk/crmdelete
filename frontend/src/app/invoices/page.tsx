'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { Invoice, Quote } from '@/lib/types'
import { invoiceStatusMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Input from '@/components/ui/Input'

function invoiceTotal(inv: Invoice) {
  return inv.quote?.lineItems?.reduce((s, i) => s + i.quantity * i.unitPrice * (1 - i.discount / 100), 0) ?? 0
}
function invoicePaid(inv: Invoice) {
  return inv.payments?.reduce((s, p) => s + p.amount, 0) ?? 0
}

export default function InvoicesPage() {
  const router = useRouter()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [quotes, setQuotes]     = useState<Quote[]>([])
  const [open, setOpen]         = useState(false)
  const [loading, setLoading]   = useState(false)
  const [form, setForm]         = useState({ quoteId: '', dueDate: '' })

  const load = () => apiFetch<Invoice[]>('/api/invoices').then(setInvoices)

  useEffect(() => {
    load()
    apiFetch<Quote[]>('/api/quotes').then(qs =>
      setQuotes(qs.filter(q => q.status === 'ACCEPTED' && !q.invoice))
    )
  }, [])

  const submit = async () => {
    setLoading(true)
    try {
      const inv = await apiFetch<Invoice>('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({ quoteId: form.quoteId, dueDate: form.dueDate || undefined }),
      })
      setOpen(false); setForm({ quoteId: '', dueDate: '' })
      load(); router.push(`/invoices/${inv.id}`)
    } finally { setLoading(false) }
  }

  const quoteOptions = [
    { value: '', label: 'Sélectionner un devis accepté...' },
    ...quotes.map(q => ({ value: q.id, label: `${q.number} — ${q.deal?.title ?? ''} (${q.deal?.client?.name ?? ''})` })),
  ]

  const unpaidTotal = invoices
    .filter(i => i.status !== 'PAID' && i.status !== 'CANCELLED')
    .reduce((s, i) => s + Math.max(0, invoiceTotal(i) - invoicePaid(i)), 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <p className="text-muted text-sm">{invoices.length} facture{invoices.length !== 1 ? 's' : ''}</p>
          {unpaidTotal > 0 && (
            <span className="text-xs px-2 py-1 rounded-lg bg-danger/10 text-danger border border-danger/20">
              {fmt.currency(unpaidTotal)} impayé
            </span>
          )}
        </div>
        <Button onClick={() => setOpen(true)}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          Nouvelle facture
        </Button>
      </div>

      <Card padding="none">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              {['Numéro','Client','Deal','Total','Payé','Solde','Statut','Échéance',''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-muted">Aucune facture.</td></tr>
            ) : invoices.map(inv => {
              const total   = invoiceTotal(inv)
              const paid    = invoicePaid(inv)
              const balance = total - paid
              const meta    = invoiceStatusMeta[inv.status]
              return (
                <tr key={inv.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/invoices/${inv.id}`} className="font-mono text-xs font-medium text-primary hover:underline">{inv.number}</Link>
                  </td>
                  <td className="px-4 py-3 text-muted">{(inv.quote?.deal as any)?.client?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-[#E5E7EB]">{inv.quote?.deal?.title ?? '—'}</td>
                  <td className="px-4 py-3 font-medium text-[#E5E7EB]">{fmt.currency(total)}</td>
                  <td className="px-4 py-3 text-success">{paid > 0 ? fmt.currency(paid) : '—'}</td>
                  <td className={`px-4 py-3 font-medium ${balance > 0 ? 'text-danger' : 'text-muted'}`}>{balance > 0 ? fmt.currency(balance) : '—'}</td>
                  <td className="px-4 py-3"><Badge variant={meta.badge}>{meta.label}</Badge></td>
                  <td className="px-4 py-3 text-muted text-xs">{inv.dueDate ? fmt.date(inv.dueDate) : '—'}</td>
                  <td className="px-4 py-3">
                    <Link href={`/invoices/${inv.id}`} className="text-muted hover:text-[#E5E7EB] transition-colors">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Nouvelle facture" size="sm">
        <div className="space-y-4">
          <Select label="Devis *" value={form.quoteId} onChange={e => setForm(f => ({ ...f, quoteId: e.target.value }))} options={quoteOptions} />
          {quotes.length === 0 && (
            <p className="text-xs text-muted bg-secondary/50 px-3 py-2 rounded-lg">
              Aucun devis accepté sans facture. Acceptez d'abord un devis depuis la page Devis.
            </p>
          )}
          <Input label="Date d'échéance" type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Annuler</Button>
            <Button className="flex-1" loading={loading} onClick={submit} disabled={!form.quoteId}>Créer</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
