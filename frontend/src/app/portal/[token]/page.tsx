'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { QuoteStatus, InvoiceStatus, PaymentMethod, Settings } from '@/lib/types'
import { quoteStatusMeta, invoiceStatusMeta, fmt } from '@/lib/utils'

// ── Types locaux (données minimales exposées au client) ─────────────────────
interface PortalLineItem  { quantity: number; unitPrice: number; discount: number }
interface PortalPayment   { id: string; amount: number; method: PaymentMethod; paidAt: string; reference: string | null }
interface PortalInvoice   { id: string; number: string; status: InvoiceStatus; issueDate: string; dueDate: string | null; payments: PortalPayment[] }
interface PortalQuote     { id: string; number: string; status: QuoteStatus; validUntil: string | null; taxRate: number; discount: number; discountType: string; createdAt: string; lineItems: PortalLineItem[]; invoice: PortalInvoice | null }
interface PortalDeal      { id: string; title: string; quote: PortalQuote | null }
interface PortalSub       { id: string; label: string; amount: number; interval: string; status: string; invoices: PortalInvoice[] }
interface PortalClient    { id: string; name: string; company: string | null; email: string | null; phone: string | null; deals: PortalDeal[]; subscriptions: PortalSub[] }
interface PortalData      { client: PortalClient; settings: Settings | null }

// ── Helpers calcul devis ─────────────────────────────────────────────────────
function computeQuoteTotal(q: PortalQuote) {
  let subtotal = q.lineItems.reduce((sum, li) => {
    const lineTotal = li.quantity * li.unitPrice * (1 - li.discount / 100)
    return sum + lineTotal
  }, 0)
  const discountAmount = q.discountType === 'percent'
    ? subtotal * (q.discount / 100)
    : q.discount
  subtotal -= discountAmount
  return subtotal * (1 + q.taxRate / 100)
}

function computeInvoicePaid(inv: PortalInvoice) {
  return inv.payments.reduce((s, p) => s + p.amount, 0)
}

const methodLabels: Record<PaymentMethod, string> = {
  BANK_TRANSFER: 'Virement',
  CARD:          'Carte',
  CASH:          'Espèces',
  CHECK:         'Chèque',
  OTHER:         'Autre',
}

// ── Composants UI légers ─────────────────────────────────────────────────────
function Badge({ children, cls }: { children: React.ReactNode; cls: string }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${cls}`}>{children}</span>
}

const badgeCls: Record<string, string> = {
  default: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  success: 'bg-green-500/10 text-green-400 border-green-500/20',
  danger:  'bg-red-500/10 text-red-400 border-red-500/20',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  info:    'bg-sky-500/10 text-sky-400 border-sky-500/20',
  muted:   'bg-white/5 text-gray-400 border-white/10',
}

// ── Page principale ───────────────────────────────────────────────────────────
export default function PortalPage() {
  const { token } = useParams<{ token: string }>()
  const [data, setData]   = useState<PortalData | null>(null)
  const [error, setError] = useState(false)
  const [tab, setTab]     = useState<'quotes' | 'invoices' | 'payments'>('invoices')

  useEffect(() => {
    apiFetch<PortalData>(`/api/portal/${token}`)
      .then(setData)
      .catch(() => setError(true))
  }, [token])

  if (error) return <ErrorPage />

  if (!data) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const { client, settings } = data

  // ── Devis ──
  const quotes = client.deals
    .filter(d => d.quote)
    .map(d => ({ deal: d, quote: d.quote! }))

  // ── Factures (depuis devis + abonnements) ──
  const invoicesFromQuotes = quotes
    .filter(q => q.quote.invoice)
    .map(q => ({ invoice: q.quote.invoice!, label: q.deal.title }))

  const invoicesFromSubs = client.subscriptions.flatMap(s =>
    s.invoices.map(inv => ({ invoice: inv, label: s.label }))
  )

  const allInvoices = [
    ...invoicesFromQuotes,
    ...invoicesFromSubs,
  ].sort((a, b) => new Date(b.invoice.issueDate).getTime() - new Date(a.invoice.issueDate).getTime())

  // ── Paiements (tous) ──
  const allPayments = allInvoices
    .flatMap(({ invoice, label }) =>
      invoice.payments.map(p => ({ payment: p, invoiceNumber: invoice.number, label }))
    )
    .sort((a, b) => new Date(b.payment.paidAt).getTime() - new Date(a.payment.paidAt).getTime())

  const totalPaid = allPayments.reduce((s, { payment }) => s + payment.amount, 0)
  const pendingInvoices = allInvoices.filter(({ invoice }) =>
    invoice.status === 'SENT' || invoice.status === 'OVERDUE'
  )
  const pendingAmount = pendingInvoices.reduce((s, { invoice }) => {
    const paid = computeInvoicePaid(invoice)
    // Récupère le total depuis le devis lié si possible
    const linkedQuote = quotes.find(q => q.quote.invoice?.id === invoice.id)
    const total = linkedQuote ? computeQuoteTotal(linkedQuote.quote) : paid
    return s + Math.max(0, total - paid)
  }, 0)

  const todayStr = new Date().toISOString().slice(0, 10)

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white/5 bg-[#0F1117]/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#E5E7EB]">{settings?.companyName || 'Espace client'}</p>
              {settings?.email && <p className="text-[10px] text-gray-500">{settings.email}</p>}
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-[#E5E7EB]">{client.company ?? client.name}</p>
            {client.company && <p className="text-xs text-gray-500">{client.name}</p>}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* Résumé */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total encaissé',    value: fmt.currency(totalPaid),    cls: 'text-green-400' },
            { label: 'En attente',        value: fmt.currency(pendingAmount), cls: pendingAmount > 0 ? 'text-red-400' : 'text-gray-400' },
            { label: 'Devis en cours',    value: String(quotes.filter(q => q.quote.status === 'SENT').length), cls: 'text-blue-400' },
          ].map(s => (
            <div key={s.label} className="bg-white/[0.03] border border-white/5 rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-2">{s.label}</p>
              <p className={`text-2xl font-bold tabular-nums ${s.cls}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-white/5">
          {([
            { key: 'invoices', label: 'Factures',  count: allInvoices.length },
            { key: 'quotes',   label: 'Devis',     count: quotes.length },
            { key: 'payments', label: 'Paiements', count: allPayments.length },
          ] as const).map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                tab === t.key
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-[#E5E7EB]'
              }`}
            >
              {t.label}
              <span className="ml-2 text-xs opacity-60">{t.count}</span>
            </button>
          ))}
        </div>

        {/* ── Factures ── */}
        {tab === 'invoices' && (
          <div className="space-y-2">
            {allInvoices.length === 0 && <Empty message="Aucune facture pour le moment." />}
            {allInvoices.map(({ invoice: inv, label }) => {
              const meta    = invoiceStatusMeta[inv.status]
              const paid    = computeInvoicePaid(inv)
              const isOverdue = inv.status === 'OVERDUE' || (inv.status === 'SENT' && inv.dueDate && inv.dueDate.slice(0, 10) < todayStr)
              return (
                <div key={inv.id} className="bg-white/[0.03] border border-white/5 rounded-xl p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-gray-400">{inv.number}</span>
                      <Badge cls={badgeCls[meta.badge]}>{meta.label}</Badge>
                      {isOverdue && inv.status !== 'OVERDUE' && <Badge cls={badgeCls.danger}>En retard</Badge>}
                    </div>
                    <p className="text-sm text-[#E5E7EB] mt-1">{label}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-500">Émise le {fmt.date(inv.issueDate)}</span>
                      {inv.dueDate && <span className={`text-xs ${isOverdue ? 'text-red-400' : 'text-gray-500'}`}>· Échéance {fmt.date(inv.dueDate)}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {paid > 0 && inv.status !== 'PAID' && (
                      <p className="text-xs text-gray-500 mb-0.5">{fmt.currency(paid)} payé</p>
                    )}
                    <Link href={`/print/invoice/${inv.id}`} target="_blank"
                      className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                      Télécharger
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ── Devis ── */}
        {tab === 'quotes' && (
          <div className="space-y-2">
            {quotes.length === 0 && <Empty message="Aucun devis pour le moment." />}
            {quotes.map(({ deal, quote: q }) => {
              const meta  = quoteStatusMeta[q.status]
              const total = computeQuoteTotal(q)
              return (
                <div key={q.id} className="bg-white/[0.03] border border-white/5 rounded-xl p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-gray-400">{q.number}</span>
                      <Badge cls={badgeCls[meta.badge]}>{meta.label}</Badge>
                    </div>
                    <p className="text-sm text-[#E5E7EB] mt-1">{deal.title}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-500">Créé le {fmt.date(q.createdAt)}</span>
                      {q.validUntil && <span className="text-xs text-gray-500">· Valide jusqu'au {fmt.date(q.validUntil)}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-semibold text-[#E5E7EB] tabular-nums">{fmt.currency(total)}</p>
                    <Link href={`/print/quote/${q.id}`} target="_blank"
                      className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                      Télécharger
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ── Paiements ── */}
        {tab === 'payments' && (
          <div className="space-y-2">
            {allPayments.length === 0 && <Empty message="Aucun paiement enregistré." />}
            {allPayments.map(({ payment: p, invoiceNumber, label }) => (
              <div key={p.id} className="bg-white/[0.03] border border-white/5 rounded-xl p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-gray-400">{invoiceNumber}</span>
                    <span className="text-xs text-gray-500">· {methodLabels[p.method]}</span>
                    {p.reference && <span className="text-xs text-gray-500">· Réf. {p.reference}</span>}
                  </div>
                  <p className="text-sm text-[#E5E7EB] mt-1">{label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{fmt.date(p.paidAt)}</p>
                </div>
                <p className="text-base font-semibold text-green-400 tabular-nums shrink-0">{fmt.currency(p.amount)}</p>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <footer className="pt-4 border-t border-white/5 text-center">
          <p className="text-xs text-gray-600">
            Espace client sécurisé · {settings?.companyName}
            {settings?.email && <> · <a href={`mailto:${settings.email}`} className="hover:text-gray-400 transition-colors">{settings.email}</a></>}
          </p>
        </footer>
      </main>
    </div>
  )
}

function Empty({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center py-16 border border-dashed border-white/10 rounded-xl">
      <p className="text-sm text-gray-500">{message}</p>
    </div>
  )
}

function ErrorPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 px-6">
      <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
        <svg className="w-6 h-6 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      </div>
      <div className="text-center">
        <h1 className="text-lg font-semibold text-[#E5E7EB]">Lien invalide ou expiré</h1>
        <p className="text-sm text-gray-500 mt-1">Ce lien n'est plus valide. Contactez votre prestataire pour en obtenir un nouveau.</p>
      </div>
    </div>
  )
}
