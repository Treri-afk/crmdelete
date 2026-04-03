'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { ClientDetail, Contact, Note } from '@/lib/types'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import { dealStatusMeta } from '@/lib/utils'

export default function ClientPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [client, setClient] = useState<ClientDetail | null>(null)
  const [tab, setTab] = useState<'contacts' | 'notes' | 'deals' | 'portal'>('contacts')
  const [portalLoading, setPortalLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const [contactModal, setContactModal] = useState(false)
  const [noteModal, setNoteModal] = useState(false)
  const [loadingContact, setLoadingContact] = useState(false)
  const [loadingNote, setLoadingNote] = useState(false)

  const [contactForm, setContactForm] = useState({ firstName: '', lastName: '', email: '', phone: '', role: '' })
  const [noteContent, setNoteContent] = useState('')

  const load = () => apiFetch<ClientDetail>(`/api/clients/${id}`).then(setClient)
  useEffect(() => { load() }, [id])

  const addContact = async () => {
    setLoadingContact(true)
    try {
      await apiFetch(`/api/clients/${id}/contacts`, { method: 'POST', body: JSON.stringify(contactForm) })
      setContactModal(false)
      setContactForm({ firstName: '', lastName: '', email: '', phone: '', role: '' })
      load()
    } finally { setLoadingContact(false) }
  }

  const addNote = async () => {
    setLoadingNote(true)
    try {
      await apiFetch(`/api/clients/${id}/notes`, { method: 'POST', body: JSON.stringify({ content: noteContent }) })
      setNoteModal(false)
      setNoteContent('')
      load()
    } finally { setLoadingNote(false) }
  }

  const deleteNote = async (noteId: string) => {
    await apiFetch(`/api/clients/notes/${noteId}`, { method: 'DELETE' })
    load()
  }

  const portalUrl = (token: string) =>
    typeof window !== 'undefined' ? `${window.location.origin}/portal/${token}` : ''

  const generatePortal = async () => {
    setPortalLoading(true)
    try {
      const res = await apiFetch<{ portalToken: string }>(`/api/clients/${id}/portal/generate`, { method: 'POST' })
      setClient(c => c ? { ...c, portalToken: res.portalToken } : c)
    } finally { setPortalLoading(false) }
  }

  const regeneratePortal = async () => {
    if (!confirm('Régénérer le lien ? L\'ancien lien sera immédiatement invalidé.')) return
    setPortalLoading(true)
    try {
      const res = await apiFetch<{ portalToken: string }>(`/api/clients/${id}/portal/regenerate`, { method: 'POST' })
      setClient(c => c ? { ...c, portalToken: res.portalToken } : c)
    } finally { setPortalLoading(false) }
  }

  const copyPortalLink = async (token: string) => {
    await navigator.clipboard.writeText(portalUrl(token))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const deleteClient = async () => {
    if (!confirm('Delete this client and all associated data?')) return
    await apiFetch(`/api/clients/${id}`, { method: 'DELETE' })
    router.push('/crm')
  }

  if (!client) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header card */}
      <Card>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <span className="text-primary text-lg font-semibold">{client.name[0].toUpperCase()}</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#E5E7EB]">{client.name}</h2>
              <p className="text-sm text-muted">{client.company ?? 'No company'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="danger" size="sm" onClick={deleteClient}>Delete</Button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-4">
          {[
            { label: 'Email', value: client.email },
            { label: 'Phone', value: client.phone },
            { label: 'Address', value: client.address },
          ].map(f => (
            <div key={f.label}>
              <p className="text-[10px] uppercase tracking-widest text-muted/60 font-medium mb-1">{f.label}</p>
              <p className="text-sm text-[#E5E7EB]">{f.value ?? <span className="text-muted">—</span>}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-white/5 pb-0">
        {([
          { key: 'contacts', label: 'Contacts', count: client.contacts.length },
          { key: 'notes',    label: 'Notes',    count: client.notes.length },
          { key: 'deals',    label: 'Deals',    count: client.deals.length },
          { key: 'portal',   label: 'Espace client', count: null },
        ] as const).map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-[#E5E7EB]'
            }`}
          >
            {t.label}
            {t.count !== null && <span className="ml-2 text-xs opacity-60">{t.count}</span>}
          </button>
        ))}
      </div>

      {/* Contacts tab */}
      {tab === 'contacts' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setContactModal(true)}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
              Add Contact
            </Button>
          </div>
          {client.contacts.length === 0 ? (
            <EmptyState message="No contacts yet." />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {client.contacts.map((c: Contact) => (
                <Card key={c.id} className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#E5E7EB]">{c.firstName} {c.lastName}</p>
                    {c.role && <p className="text-xs text-muted mt-0.5">{c.role}</p>}
                    {c.email && <p className="text-xs text-muted mt-1">{c.email}</p>}
                    {c.phone && <p className="text-xs text-muted">{c.phone}</p>}
                  </div>
                  <button
                    onClick={() => apiFetch(`/api/clients/contacts/${c.id}`, { method: 'DELETE' }).then(load)}
                    className="text-muted hover:text-danger transition-colors mt-0.5"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  </button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Notes tab */}
      {tab === 'notes' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setNoteModal(true)}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
              Add Note
            </Button>
          </div>
          {client.notes.length === 0 ? (
            <EmptyState message="No notes yet." />
          ) : (
            <div className="space-y-2">
              {client.notes.map((n: Note) => (
                <Card key={n.id} className="flex items-start gap-3">
                  <p className="flex-1 text-sm text-[#E5E7EB] whitespace-pre-wrap">{n.content}</p>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="text-[10px] text-muted">{new Date(n.createdAt).toLocaleDateString()}</span>
                    <button onClick={() => deleteNote(n.id)} className="text-muted hover:text-danger transition-colors">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Deals tab */}
      {tab === 'deals' && (
        <div className="space-y-3">
          {client.deals.length === 0 ? (
            <EmptyState message="No deals linked to this client." />
          ) : (
            <div className="space-y-2">
              {client.deals.map(d => {
                const meta = dealStatusMeta[d.status]
                return (
                  <Card key={d.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-[#E5E7EB]">{d.title}</p>
                      <p className="text-xs text-muted mt-0.5">{new Date(d.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-[#E5E7EB]">€{d.value.toLocaleString()}</span>
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Portal tab */}
      {tab === 'portal' && (
        <div className="space-y-4 max-w-xl">
          <Card>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#E5E7EB]">Lien d'accès client</h3>
                <p className="text-xs text-muted mt-0.5">
                  Envoyez ce lien à votre client pour qu'il accède à ses devis, factures et paiements.
                  Le lien ne nécessite aucune inscription.
                </p>
              </div>
            </div>

            {client.portalToken ? (
              <div className="space-y-3">
                {/* Lien */}
                <div className="flex items-center gap-2 bg-secondary rounded-xl px-3 py-2.5 border border-white/5">
                  <span className="flex-1 text-xs text-muted font-mono truncate">
                    {portalUrl(client.portalToken)}
                  </span>
                  <button
                    onClick={() => copyPortalLink(client.portalToken!)}
                    className="shrink-0 flex items-center gap-1.5 text-xs font-medium transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
                    style={{ color: copied ? 'var(--color-success, #4ade80)' : undefined }}
                  >
                    {copied ? (
                      <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        Copié !
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        Copier
                      </>
                    )}
                  </button>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => copyPortalLink(client.portalToken!)}
                    className="flex-1"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    {copied ? 'Lien copié !' : 'Copier le lien'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => window.open(`/portal/${client.portalToken}`, '_blank')}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    Aperçu
                  </Button>
                </div>

                {/* Régénérer */}
                <div className="pt-2 border-t border-white/5">
                  <div className="flex items-start gap-2">
                    <svg className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                    <p className="text-xs text-muted flex-1">
                      Régénérer le lien invalide immédiatement l'ancien. Votre client devra utiliser le nouveau lien.
                    </p>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={portalLoading}
                      onClick={regeneratePortal}
                      className="shrink-0"
                    >
                      Régénérer
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <Button loading={portalLoading} onClick={generatePortal} className="w-full">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
                Générer le lien d'accès
              </Button>
            )}
          </Card>

          <Card className="bg-amber-500/5 border-amber-500/15">
            <p className="text-xs font-semibold text-amber-400 mb-1">Sécurité</p>
            <ul className="text-xs text-muted space-y-1">
              <li>· Le lien est unique et non devinable (256 bits d'entropie)</li>
              <li>· Accès en lecture seule — le client ne peut rien modifier</li>
              <li>· Seules les données liées à ce client sont visibles</li>
              <li>· En cas de compromission, régénérez le lien pour l'invalider immédiatement</li>
            </ul>
          </Card>
        </div>
      )}

      {/* Contact modal */}
      <Modal open={contactModal} onClose={() => setContactModal(false)} title="Add Contact" size="sm">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name *" value={contactForm.firstName} onChange={e => setContactForm(f => ({ ...f, firstName: e.target.value }))} />
            <Input label="Last name *"  value={contactForm.lastName}  onChange={e => setContactForm(f => ({ ...f, lastName: e.target.value }))} />
          </div>
          <Input label="Role" value={contactForm.role} onChange={e => setContactForm(f => ({ ...f, role: e.target.value }))} placeholder="CEO, CTO..." />
          <Input label="Email" type="email" value={contactForm.email} onChange={e => setContactForm(f => ({ ...f, email: e.target.value }))} />
          <Input label="Phone" value={contactForm.phone} onChange={e => setContactForm(f => ({ ...f, phone: e.target.value }))} />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setContactModal(false)}>Cancel</Button>
            <Button className="flex-1" loading={loadingContact} onClick={addContact} disabled={!contactForm.firstName || !contactForm.lastName}>Add</Button>
          </div>
        </div>
      </Modal>

      {/* Note modal */}
      <Modal open={noteModal} onClose={() => setNoteModal(false)} title="Add Note" size="sm">
        <div className="space-y-4">
          <textarea
            className="w-full bg-secondary border border-white/5 rounded-xl px-3 py-2 text-sm text-[#E5E7EB] placeholder:text-muted/60 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/10 resize-none transition-all"
            rows={5}
            placeholder="Write a note..."
            value={noteContent}
            onChange={e => setNoteContent(e.target.value)}
          />
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setNoteModal(false)}>Cancel</Button>
            <Button className="flex-1" loading={loadingNote} onClick={addNote} disabled={!noteContent.trim()}>Save Note</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-32 border border-dashed border-white/10 rounded-xl">
      <p className="text-sm text-muted">{message}</p>
    </div>
  )
}
