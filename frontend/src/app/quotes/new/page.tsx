'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { Deal, Settings } from '@/lib/types'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

interface Line { description: string; detail: string; quantity: string; unit: string; unitPrice: string; discount: string }
const emptyLine = (): Line => ({ description: '', detail: '', quantity: '1', unit: 'forfait', unitPrice: '', discount: '0' })

export default function NewQuotePage() {
  const router = useRouter()
  const [deals, setDeals]       = useState<Deal[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [dealId, setDealId]     = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [taxRate, setTaxRate]   = useState('0')
  const [discount, setDiscount] = useState('0')
  const [discountType, setDiscountType] = useState<'percent'|'fixed'>('percent')
  const [paymentTerms, setPaymentTerms] = useState('')
  const [deliveryTerms, setDeliveryTerms] = useState('')
  const [notes, setNotes]       = useState('')
  const [lines, setLines]       = useState<Line[]>([emptyLine()])
  const [loading, setLoading]   = useState(false)

  useEffect(() => {
    apiFetch<Deal[]>('/api/deals').then(setDeals)
    apiFetch<Settings>('/api/settings').then(s => { setSettings(s); setPaymentTerms(s.paymentTerms) })
  }, [])

  const setLine = (i: number, f: keyof Line, v: string) =>
    setLines(ls => ls.map((l, idx) => idx === i ? { ...l, [f]: v } : l))

  const lineTotal = (l: Line) => {
    const base = (parseFloat(l.quantity) || 0) * (parseFloat(l.unitPrice) || 0)
    return base * (1 - (parseFloat(l.discount) || 0) / 100)
  }
  const subtotal  = lines.reduce((s, l) => s + lineTotal(l), 0)
  const discountAmt = discountType === 'percent' ? subtotal * (parseFloat(discount) || 0) / 100 : (parseFloat(discount) || 0)
  const ht        = subtotal - discountAmt
  const tva       = ht * (parseFloat(taxRate) || 0) / 100
  const ttc       = ht + tva

  const submit = async () => {
    setLoading(true)
    try {
      const q = await apiFetch<{id:string}>('/api/quotes', {
        method: 'POST',
        body: JSON.stringify({
          dealId, validUntil: validUntil || undefined,
          taxRate: parseFloat(taxRate) || 0,
          discount: parseFloat(discount) || 0,
          discountType, paymentTerms, deliveryTerms, notes,
          lineItems: lines.map(l => ({
            description: l.description, detail: l.detail || undefined,
            quantity: parseFloat(l.quantity) || 1, unit: l.unit,
            unitPrice: parseFloat(l.unitPrice) || 0,
            discount: parseFloat(l.discount) || 0,
          })),
        }),
      })
      router.push(`/quotes/${q.id}`)
    } finally { setLoading(false) }
  }

  const dealOptions = [{ value: '', label: 'Sélectionner un deal...' }, ...deals.map(d => ({ value: d.id, label: `${d.title}${d.client ? ` — ${d.client.name}` : ''}` }))]
  const valid = dealId && lines.every(l => l.description && l.unitPrice)

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-muted hover:text-[#E5E7EB] transition-colors">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          Retour
        </button>
        <Button onClick={submit} loading={loading} disabled={!valid}>Créer le devis</Button>
      </div>

      <Card>
        <div className="grid grid-cols-3 gap-4">
          <Select label="Deal *" value={dealId} onChange={e => setDealId(e.target.value)} options={dealOptions} className="col-span-2" />
          <Input label="Valide jusqu'au" type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)} />
          <Input label="Conditions de paiement" value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} className="col-span-2" />
          <Input label="Délai de livraison" value={deliveryTerms} onChange={e => setDeliveryTerms(e.target.value)} />
        </div>
      </Card>

      {/* Line items */}
      <Card padding="none">
        <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#E5E7EB]">Prestations</h2>
          <Button size="sm" variant="secondary" onClick={() => setLines(ls => [...ls, emptyLine()])}>+ Ligne</Button>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-12 gap-2 px-1">
            {[['Description','5'],['Détail','4'],['Qté','1'],['Unité','2'],['PU HT','2'],['Remise%','1'],['Total','2'],['','1']].map(([h,s]) => (
              <p key={h} className={`col-span-${s} text-[10px] uppercase tracking-wider text-muted font-medium`}>{h}</p>
            ))}
          </div>
          {lines.map((line, i) => (
            <div key={i} className="grid grid-cols-12 gap-2">
              <div className="col-span-5 space-y-1">
                <input className="w-full bg-secondary border border-white/5 rounded-xl px-3 py-2 text-sm text-[#E5E7EB] placeholder:text-muted/60 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="Développement web" value={line.description} onChange={e => setLine(i, 'description', e.target.value)} />
                <input className="w-full bg-secondary/50 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-muted placeholder:text-muted/40 outline-none focus:border-primary/60 transition-all"
                  placeholder="Détail optionnel..." value={line.detail} onChange={e => setLine(i, 'detail', e.target.value)} />
              </div>
              <div className="col-span-4 grid grid-cols-3 gap-2 items-start pt-0.5">
                <input type="number" min="0.01" step="0.01" className="w-full bg-secondary border border-white/5 rounded-xl px-2 py-2 text-sm text-[#E5E7EB] outline-none focus:border-primary/60 transition-all"
                  value={line.quantity} onChange={e => setLine(i, 'quantity', e.target.value)} />
                <input className="w-full bg-secondary border border-white/5 rounded-xl px-2 py-2 text-sm text-[#E5E7EB] outline-none focus:border-primary/60 transition-all col-span-2"
                  placeholder="forfait" value={line.unit} onChange={e => setLine(i, 'unit', e.target.value)} />
              </div>
              <div className="col-span-2 items-start pt-0.5">
                <input type="number" min="0" step="0.01" className="w-full bg-secondary border border-white/5 rounded-xl px-2 py-2 text-sm text-[#E5E7EB] outline-none focus:border-primary/60 transition-all"
                  placeholder="0.00" value={line.unitPrice} onChange={e => setLine(i, 'unitPrice', e.target.value)} />
              </div>
              <div className="col-span-1 items-start pt-0.5">
                <input type="number" min="0" max="100" className="w-full bg-secondary border border-white/5 rounded-xl px-2 py-2 text-sm text-[#E5E7EB] outline-none focus:border-primary/60 transition-all"
                  value={line.discount} onChange={e => setLine(i, 'discount', e.target.value)} />
              </div>
              <div className="col-span-2 pt-2.5 text-sm font-medium text-[#E5E7EB] text-right tabular-nums">
                {lineTotal(line).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
              </div>
              <div className="col-span-1 pt-2 flex justify-center">
                {lines.length > 1 && (
                  <button onClick={() => setLines(ls => ls.filter((_, idx) => idx !== i))} className="text-muted hover:text-danger transition-colors">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Totals */}
          <div className="flex justify-end pt-4 border-t border-white/5">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm text-muted">
                <span>Sous-total HT</span>
                <span className="tabular-nums">{subtotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted">Remise</span>
                <input type="number" min="0" className="w-16 bg-secondary border border-white/5 rounded-lg px-2 py-1 text-xs text-[#E5E7EB] outline-none focus:border-primary/60 ml-auto"
                  value={discount} onChange={e => setDiscount(e.target.value)} />
                <select className="bg-secondary border border-white/5 rounded-lg px-2 py-1 text-xs text-[#E5E7EB] outline-none" value={discountType} onChange={e => setDiscountType(e.target.value as any)}>
                  <option value="percent">%</option><option value="fixed">€</option>
                </select>
              </div>
              {discountAmt > 0 && (
                <div className="flex justify-between text-sm text-muted">
                  <span>Total HT</span>
                  <span className="tabular-nums">{ht.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted">TVA</span>
                <input type="number" min="0" max="100" className="w-16 bg-secondary border border-white/5 rounded-lg px-2 py-1 text-xs text-[#E5E7EB] outline-none focus:border-primary/60 ml-auto"
                  value={taxRate} onChange={e => setTaxRate(e.target.value)} />
                <span className="text-xs text-muted">%</span>
              </div>
              {settings?.vatExempt && (
                <p className="text-[10px] text-muted italic">{settings.vatExemptMention}</p>
              )}
              <div className="flex justify-between text-base font-semibold text-[#E5E7EB] pt-2 border-t border-white/10">
                <span>Total TTC</span>
                <span className="tabular-nums">{ttc.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <textarea className="w-full bg-secondary border border-white/5 rounded-xl px-3 py-2 text-sm text-[#E5E7EB] placeholder:text-muted/60 outline-none focus:border-primary/60 resize-none transition-all"
          rows={3} placeholder="Notes, conditions particulières..." value={notes} onChange={e => setNotes(e.target.value)} />
      </Card>
    </div>
  )
}
