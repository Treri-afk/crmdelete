'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { Quote, QuoteStatus } from '@/lib/types'
import { quoteStatusMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Select from '@/components/ui/Select'

const statusOptions = (['DRAFT','SENT','ACCEPTED','REJECTED'] as QuoteStatus[]).map(s => ({
  value: s, label: quoteStatusMeta[s].label,
}))

export default function QuoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [status, setStatus] = useState<QuoteStatus>('DRAFT')
  const [saving, setSaving] = useState(false)

  const load = () => apiFetch<Quote>(`/api/quotes/${id}`).then(q => { setQuote(q); setStatus(q.status) })
  useEffect(() => { load() }, [id])

  const updateStatus = async (s: QuoteStatus) => {
    setSaving(true)
    await apiFetch(`/api/quotes/${id}`, { method: 'PATCH', body: JSON.stringify({ status: s }) })
    setStatus(s); setSaving(false); load()
  }

  const deleteQuote = async () => {
    if (!confirm('Delete this quote?')) return
    await apiFetch(`/api/quotes/${id}`, { method: 'DELETE' })
    router.push('/quotes')
  }

  const createInvoice = async () => {
    await apiFetch('/api/invoices', { method: 'POST', body: JSON.stringify({ quoteId: id }) })
    router.push('/invoices')
  }

  if (!quote) return <div className="flex items-center justify-center h-64"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>

  const total = quote.lineItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0)
  const meta  = quoteStatusMeta[quote.status]

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-muted hover:text-[#E5E7EB] transition-colors">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          Back
        </button>
        <div className="flex items-center gap-2">
          <a href={`/print/quote/${id}`} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              Imprimer
            </Button>
          </a>
          {quote.status === 'ACCEPTED' && !(quote as any).invoice && (
            <Button variant="secondary" size="sm" onClick={createInvoice}>Convertir en facture</Button>
          )}
          <Button variant="danger" size="sm" onClick={deleteQuote}>Supprimer</Button>
        </div>
      </div>

      <Card>
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-xs text-muted mb-1">{quote.number}</p>
            <h2 className="text-lg font-semibold text-[#E5E7EB]">{quote.deal?.title}</h2>
            <p className="text-sm text-muted mt-0.5">{(quote.deal as any)?.client?.name ?? '—'}</p>
          </div>
          <Badge variant={meta.badge} className="text-sm px-3 py-1">{meta.label}</Badge>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Created</p>
            <p className="text-sm text-[#E5E7EB]">{fmt.date(quote.createdAt)}</p>
          </div>
          {quote.validUntil && (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Valid Until</p>
              <p className="text-sm text-[#E5E7EB]">{fmt.date(quote.validUntil)}</p>
            </div>
          )}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-1">Status</p>
            <Select value={status} onChange={e => updateStatus(e.target.value as QuoteStatus)} options={statusOptions} />
          </div>
        </div>
      </Card>

      <Card padding="none">
        <div className="px-5 py-4 border-b border-white/5">
          <h3 className="text-sm font-semibold text-[#E5E7EB]">Line Items</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              {['Description','Qty','Unit Price','Total'].map(h => (
                <th key={h} className="px-5 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider last:text-right">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {quote.lineItems.map(item => (
              <tr key={item.id} className="border-b border-white/[0.04] last:border-0">
                <td className="px-5 py-3 text-[#E5E7EB]">{item.description}</td>
                <td className="px-5 py-3 text-muted">{item.quantity}</td>
                <td className="px-5 py-3 text-muted">{fmt.currency(item.unitPrice)}</td>
                <td className="px-5 py-3 text-[#E5E7EB] font-medium text-right">{fmt.currency(item.quantity * item.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-white/5">
              <td colSpan={3} className="px-5 py-4 text-right text-sm font-medium text-muted">Total</td>
              <td className="px-5 py-4 text-right text-lg font-semibold text-[#E5E7EB]">{fmt.currency(total)}</td>
            </tr>
          </tfoot>
        </table>
      </Card>

      {quote.notes && (
        <Card>
          <p className="text-[10px] uppercase tracking-widest text-muted/60 mb-2">Notes</p>
          <p className="text-sm text-muted whitespace-pre-wrap">{quote.notes}</p>
        </Card>
      )}
    </div>
  )
}
