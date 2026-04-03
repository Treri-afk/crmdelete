'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { Client } from '@/lib/types'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'

export default function CrmPage() {
  const [clients, setClients]   = useState<Client[]>([])
  const [open, setOpen]         = useState(false)
  const [loading, setLoading]   = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [form, setForm]         = useState({ name: '', email: '', phone: '', company: '' })

  const load = () => apiFetch<Client[]>('/api/clients').then(setClients)
  useEffect(() => { load() }, [])

  const submit = async () => {
    setLoading(true)
    try {
      await apiFetch('/api/clients', { method: 'POST', body: JSON.stringify(form) })
      setOpen(false)
      setForm({ name: '', email: '', phone: '', company: '' })
      load()
    } finally { setLoading(false) }
  }

  const generateAndCopy = async (client: Client) => {
    let token = client.portalToken

    // Génère le token s'il n'existe pas encore
    if (!token) {
      const res = await apiFetch<{ portalToken: string }>(`/api/clients/${client.id}/portal/generate`, { method: 'POST' })
      token = res.portalToken
      setClients(cs => cs.map(c => c.id === client.id ? { ...c, portalToken: token } : c))
    }

    const url = `${window.location.origin}/portal/${token}`
    await navigator.clipboard.writeText(url)
    setCopiedId(client.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-muted text-sm">{clients.length} client{clients.length !== 1 ? 's' : ''}</p>
        <Button onClick={() => setOpen(true)}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          New Client
        </Button>
      </div>

      <Card padding="none">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              {['Client', 'Entreprise', 'Email', 'Téléphone', 'Deals', 'Portail', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {clients.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">Aucun client.</td></tr>
            ) : clients.map(c => (
              <tr key={c.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3">
                  <Link href={`/crm/${c.id}`} className="font-medium text-[#E5E7EB] hover:text-primary transition-colors">
                    {c.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted">{c.company ?? '—'}</td>
                <td className="px-4 py-3 text-muted">{c.email ?? '—'}</td>
                <td className="px-4 py-3 text-muted">{c.phone ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-primary/10 text-primary text-xs font-medium">
                    {c._count?.deals ?? 0}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    {/* Bouton copier le lien */}
                    <button
                      onClick={() => generateAndCopy(c)}
                      title={c.portalToken ? 'Copier le lien client' : 'Générer et copier le lien client'}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-all ${
                        copiedId === c.id
                          ? 'bg-success/10 text-success border border-success/20'
                          : 'bg-white/5 text-muted hover:text-[#E5E7EB] hover:bg-white/10 border border-white/5'
                      }`}
                    >
                      {copiedId === c.id ? (
                        <>
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                          Copié
                        </>
                      ) : (
                        <>
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                          </svg>
                          {c.portalToken ? 'Lien' : 'Générer'}
                        </>
                      )}
                    </button>
                    {/* Aperçu direct si token existe */}
                    {c.portalToken && (
                      <a
                        href={`/portal/${c.portalToken}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Voir l'espace client"
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-primary hover:bg-white/5 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                        </svg>
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/crm/${c.id}`} className="text-muted hover:text-[#E5E7EB] transition-colors">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New Client" size="sm">
        <div className="space-y-4">
          <Input label="Nom *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Sophie Martin" />
          <Input label="Entreprise" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} placeholder="Acme Inc." />
          <Input label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="contact@acme.com" />
          <Input label="Téléphone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+33 6 00 00 00 00" />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Annuler</Button>
            <Button className="flex-1" loading={loading} onClick={submit} disabled={!form.name.trim()}>Créer</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
