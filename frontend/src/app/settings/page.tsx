'use client'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { Settings } from '@/lib/types'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Card padding="none">
    <div className="px-5 py-4 border-b border-white/5">
      <h2 className="text-sm font-semibold text-[#E5E7EB]">{title}</h2>
    </div>
    <div className="p-5 grid grid-cols-2 gap-4">{children}</div>
  </Card>
)

const F = ({ label, name, value, onChange, placeholder, span }: {
  label: string; name: string; value: string; onChange: (k: string, v: string) => void; placeholder?: string; span?: boolean
}) => (
  <div className={span ? 'col-span-2' : ''}>
    <Input label={label} value={value} placeholder={placeholder} onChange={e => onChange(name, e.target.value)} />
  </div>
)

export default function SettingsPage() {
  const [form, setForm] = useState<Settings | null>(null)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => { apiFetch<Settings>('/api/settings').then(setForm) }, [])

  const set = (k: string, v: string | boolean) => setForm(f => f ? { ...f, [k]: v } : f)

  const save = async () => {
    setLoading(true)
    await apiFetch('/api/settings', { method: 'PUT', body: JSON.stringify(form) })
    setSaved(true); setTimeout(() => setSaved(false), 2000)
    setLoading(false)
  }

  if (!form) return <div className="flex items-center justify-center h-64"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex justify-end">
        <Button onClick={save} loading={loading}>
          {saved ? '✓ Saved' : 'Save'}
        </Button>
      </div>

      <Section title="Mon entreprise">
        <F label="Nom de l'entreprise"  name="companyName" value={form.companyName} placeholder="Dupont Dev" span />
        <F label="Forme juridique"      name="legalForm"   value={form.legalForm}   placeholder="Auto-entrepreneur" />
        <F label="Email professionnel"  name="email"       value={form.email}       placeholder="contact@monsite.fr" />
        <F label="Téléphone"            name="phone"       value={form.phone}       placeholder="+33 6 00 00 00 00" />
        <F label="Site web"             name="website"     value={form.website}     placeholder="https://monsite.fr" span />
      </Section>

      <Section title="Adresse">
        <F label="Adresse"     name="address" value={form.address} placeholder="12 rue de la Paix" span />
        <F label="Code postal" name="zipCode" value={form.zipCode} placeholder="75001" />
        <F label="Ville"       name="city"    value={form.city}    placeholder="Paris" />
        <F label="Pays"        name="country" value={form.country} placeholder="France" />
      </Section>

      <Section title="Informations légales">
        <F label="SIRET"         name="siret"     value={form.siret}     placeholder="000 000 000 00000" />
        <F label="Code APE/NAF"  name="apeCode"   value={form.apeCode}   placeholder="6201Z" />
        <F label="N° TVA intra"  name="vatNumber" value={form.vatNumber} placeholder="FR00000000000" />
        <div className="col-span-2 flex items-center gap-3">
          <input type="checkbox" id="vatExempt" checked={form.vatExempt} onChange={e => set('vatExempt', e.target.checked)}
            className="w-4 h-4 rounded border-white/20 bg-secondary text-primary cursor-pointer" />
          <label htmlFor="vatExempt" className="text-sm text-[#E5E7EB] cursor-pointer">TVA non applicable (auto-entrepreneur)</label>
        </div>
        {form.vatExempt && (
          <div className="col-span-2">
            <Input label="Mention TVA" value={form.vatExemptMention} onChange={e => set('vatExemptMention', e.target.value)} />
          </div>
        )}
      </Section>

      <Section title="Paiement">
        <F label="IBAN" name="iban" value={form.iban} placeholder="FR76 0000 0000 0000 0000 0000 000" span />
        <F label="BIC"  name="bic"  value={form.bic}  placeholder="BNPAFRPP" />
        <F label="Conditions de paiement" name="paymentTerms" value={form.paymentTerms} placeholder="Paiement à 30 jours" />
        <F label="Taux pénalités de retard" name="penaltyRate" value={form.penaltyRate} placeholder="Taux légal en vigueur" />
        <F label="Indemnité forfaitaire de recouvrement (€)" name="recoveryFee" value={form.recoveryFee} placeholder="40" />
      </Section>

      <Card padding="none">
        <div className="px-5 py-4 border-b border-white/5">
          <h2 className="text-sm font-semibold text-[#E5E7EB]">Pied de page devis / factures</h2>
        </div>
        <div className="p-5">
          <textarea
            className="w-full bg-secondary border border-white/5 rounded-xl px-3 py-2 text-sm text-[#E5E7EB] placeholder:text-muted/60 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/10 resize-none transition-all"
            rows={3}
            placeholder="Texte libre affiché en bas de chaque devis et facture..."
            value={form.invoiceFooter}
            onChange={e => set('invoiceFooter', e.target.value)}
          />
        </div>
      </Card>
    </div>
  )
}
