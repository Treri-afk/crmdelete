'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { Invoice, Settings } from '@/lib/types'

export default function InvoicePrintPage() {
  const { id } = useParams<{ id: string }>()
  const [invoice, setInvoice]   = useState<Invoice | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)

  useEffect(() => {
    Promise.all([
      apiFetch<Invoice>(`/api/invoices/${id}`),
      apiFetch<Settings>('/api/settings'),
    ]).then(([inv, s]) => { setInvoice(inv); setSettings(s) })
  }, [id])

  if (!invoice || !settings) return <div className="flex items-center justify-center h-screen text-gray-400">Chargement...</div>

  const quote  = invoice.quote!
  const client = (quote.deal as any)?.client
  const lineTotal = (item: any) => item.quantity * item.unitPrice * (1 - item.discount / 100)
  const subtotal  = quote.lineItems.reduce((s: number, i: any) => s + lineTotal(i), 0)
  const discountAmt = quote.discountType === 'percent' ? subtotal * quote.discount / 100 : quote.discount
  const ht     = subtotal - discountAmt
  const tva    = ht * quote.taxRate / 100
  const ttc    = ht + tva
  const paid   = invoice.payments?.reduce((s, p) => s + p.amount, 0) ?? 0
  const balance = ttc - paid

  const statusLabel: Record<string, string> = { DRAFT: 'Brouillon', SENT: 'Envoyée', PAID: 'Payée', OVERDUE: 'En retard', CANCELLED: 'Annulée' }
  const isPaid = invoice.status === 'PAID'

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-[210mm] mx-auto px-12 py-10 print:px-8 print:py-8">

        <div className="flex justify-end mb-8 print:hidden">
          <button onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            Imprimer / PDF
          </button>
        </div>

        {/* Header */}
        <div className="flex justify-between items-start mb-10">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{settings.companyName}</h1>
            {settings.legalForm && <p className="text-sm text-gray-500">{settings.legalForm}</p>}
            <div className="mt-2 text-sm text-gray-600 space-y-0.5">
              <p>{settings.address}</p>
              <p>{settings.zipCode} {settings.city}</p>
              {settings.phone && <p>{settings.phone}</p>}
              {settings.email && <p>{settings.email}</p>}
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-3 justify-end mb-1">
              <h2 className="text-3xl font-bold text-gray-900 tracking-tight">FACTURE</h2>
              {isPaid && (
                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded border border-green-200 rotate-[-5deg]">PAYÉE</span>
              )}
            </div>
            <div className="mt-2 text-sm space-y-1">
              <div className="flex justify-between gap-8">
                <span className="text-gray-500">Numéro</span>
                <span className="font-semibold text-gray-900">{invoice.number}</span>
              </div>
              <div className="flex justify-between gap-8">
                <span className="text-gray-500">Date d'émission</span>
                <span className="font-medium text-gray-700">{new Date(invoice.issueDate).toLocaleDateString('fr-FR')}</span>
              </div>
              {invoice.dueDate && (
                <div className="flex justify-between gap-8">
                  <span className="text-gray-500">Date d'échéance</span>
                  <span className={`font-medium ${!isPaid && new Date(invoice.dueDate) < new Date() ? 'text-red-600' : 'text-gray-700'}`}>
                    {new Date(invoice.dueDate).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-8">
                <span className="text-gray-500">Devis ref.</span>
                <span className="text-gray-600">{quote.number}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Client */}
        <div className="mb-8 flex justify-end">
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 min-w-64">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Facturé à</p>
            <p className="font-semibold text-gray-900">{client?.company || client?.name}</p>
            {client?.company && client?.name && <p className="text-sm text-gray-600">{client.name}</p>}
            {client?.address && <p className="text-sm text-gray-600 mt-1">{client.address}</p>}
            {(client?.zipCode || client?.city) && <p className="text-sm text-gray-600">{client.zipCode} {client.city}</p>}
            {client?.siret && <p className="text-xs text-gray-400 mt-1">SIRET : {client.siret}</p>}
            {client?.vatNumber && <p className="text-xs text-gray-400">TVA : {client.vatNumber}</p>}
          </div>
        </div>

        {/* Object */}
        {quote.deal?.title && (
          <div className="mb-6 p-3 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-sm"><span className="text-gray-500 font-medium">Objet : </span><span className="text-gray-800">{quote.deal.title}</span></p>
          </div>
        )}

        {/* Line items — same structure as quote */}
        <table className="w-full text-sm mb-6">
          <thead>
            <tr className="bg-gray-900 text-white">
              <th className="px-3 py-2.5 text-left font-medium rounded-tl-lg">Désignation</th>
              <th className="px-3 py-2.5 text-center font-medium w-16">Qté</th>
              <th className="px-3 py-2.5 text-center font-medium w-20">Unité</th>
              <th className="px-3 py-2.5 text-right font-medium w-24">PU HT</th>
              <th className="px-3 py-2.5 text-right font-medium w-20">Remise</th>
              <th className="px-3 py-2.5 text-right font-medium w-28 rounded-tr-lg">Total HT</th>
            </tr>
          </thead>
          <tbody>
            {quote.lineItems.map((item: any, i: number) => (
              <tr key={item.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="px-3 py-2.5 border-b border-gray-100">
                  <p className="font-medium text-gray-900">{item.description}</p>
                  {item.detail && <p className="text-xs text-gray-400 mt-0.5">{item.detail}</p>}
                </td>
                <td className="px-3 py-2.5 border-b border-gray-100 text-center text-gray-700">{item.quantity}</td>
                <td className="px-3 py-2.5 border-b border-gray-100 text-center text-gray-500">{item.unit}</td>
                <td className="px-3 py-2.5 border-b border-gray-100 text-right text-gray-700 tabular-nums">{item.unitPrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</td>
                <td className="px-3 py-2.5 border-b border-gray-100 text-right text-gray-500">{item.discount > 0 ? `${item.discount}%` : '—'}</td>
                <td className="px-3 py-2.5 border-b border-gray-100 text-right font-medium text-gray-900 tabular-nums">{lineTotal(item).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals + payment summary */}
        <div className="flex justify-between items-end mb-8 gap-8">
          {/* Payment info */}
          <div className="flex-1">
            {settings.iban && (
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm">
                <p className="font-semibold text-gray-800 mb-1">Règlement par virement</p>
                <p className="text-gray-600">IBAN : <span className="font-mono">{settings.iban}</span></p>
                {settings.bic && <p className="text-gray-600">BIC : <span className="font-mono">{settings.bic}</span></p>}
              </div>
            )}
            {quote.paymentTerms && (
              <p className="text-xs text-gray-500 mt-2">{quote.paymentTerms}</p>
            )}
          </div>

          <div className="w-72 space-y-1.5">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Sous-total HT</span>
              <span className="tabular-nums">{subtotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
            </div>
            {discountAmt > 0 && (
              <div className="flex justify-between text-sm text-gray-600">
                <span>Remise</span>
                <span className="tabular-nums text-red-500">− {discountAmt.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-gray-600 border-t border-gray-200 pt-1.5">
              <span>Total HT</span>
              <span className="tabular-nums">{ht.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
            </div>
            {settings.vatExempt ? (
              <p className="text-xs text-gray-400 italic">{settings.vatExemptMention}</p>
            ) : (
              <div className="flex justify-between text-sm text-gray-600">
                <span>TVA {quote.taxRate}%</span>
                <span className="tabular-nums">{tva.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold bg-gray-900 text-white px-3 py-2 rounded-lg mt-2">
              <span>Total TTC</span>
              <span className="tabular-nums">{ttc.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
            </div>
            {paid > 0 && (
              <>
                <div className="flex justify-between text-sm text-green-600">
                  <span>Déjà réglé</span>
                  <span className="tabular-nums">− {paid.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-gray-900 border-t border-gray-200 pt-1.5">
                  <span>Reste à payer</span>
                  <span className="tabular-nums">{balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
                </div>
              </>
            )}
          </div>
        </div>

        {invoice.notes && (
          <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Notes</p>
            <p className="text-sm text-gray-600 whitespace-pre-wrap">{invoice.notes}</p>
          </div>
        )}

        {/* Legal mentions obligatoires */}
        <div className="border-t border-gray-200 pt-4 mt-4 space-y-1.5 text-xs text-gray-400">
          <p>En cas de retard de paiement, des pénalités de retard au taux de {settings.penaltyRate} seront appliquées, ainsi qu'une indemnité forfaitaire pour frais de recouvrement de {settings.recoveryFee} €.</p>
          <div className="flex flex-wrap gap-4">
            {settings.siret && <span>SIRET : {settings.siret}</span>}
            {settings.apeCode && <span>APE : {settings.apeCode}</span>}
            {settings.vatNumber && !settings.vatExempt && <span>N° TVA : {settings.vatNumber}</span>}
          </div>
          {settings.invoiceFooter && <p className="mt-1">{settings.invoiceFooter}</p>}
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 10mm 15mm; }
          body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `}</style>
    </div>
  )
}
