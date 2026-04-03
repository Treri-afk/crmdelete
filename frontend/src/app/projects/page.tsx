'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { Project, ProjectStatus, ProjectPriority, Client } from '@/lib/types'
import { projectStatusMeta, projectPriorityMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

const emptyForm = {
  title: '', description: '',
  status: 'ACTIVE' as ProjectStatus,
  priority: 'MEDIUM' as ProjectPriority,
  deadline: '', clientId: '',
}

function daysUntil(deadline: string) {
  const diff = new Date(deadline).getTime() - Date.now()
  return Math.ceil(diff / 86_400_000)
}

function urgencyLabel(days: number, deadline: string): { text: string; cls: string } {
  if (days < 0)   return { text: `${Math.abs(days)}j de retard`, cls: 'text-danger' }
  if (days === 0) return { text: "Aujourd'hui !", cls: 'text-danger font-bold' }
  if (days <= 3)  return { text: `J-${days} 🔥`, cls: 'text-danger font-semibold' }
  if (days <= 7)  return { text: `J-${days}`, cls: 'text-amber-400' }
  return { text: fmt.date(deadline), cls: 'text-muted' }
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [clients, setClients]   = useState<Client[]>([])
  const [open, setOpen]         = useState(false)
  const [loading, setLoading]   = useState(false)
  const [editProject, setEditProject] = useState<Project | null>(null)
  const [form, setForm]         = useState(emptyForm)

  const load = () => apiFetch<Project[]>('/api/projects').then(setProjects)

  useEffect(() => {
    load()
    apiFetch<Client[]>('/api/clients').then(setClients)
  }, [])

  const openCreate = () => { setEditProject(null); setForm(emptyForm); setOpen(true) }
  const openEdit   = (p: Project) => {
    setEditProject(p)
    setForm({
      title:       p.title,
      description: p.description ?? '',
      status:      p.status,
      priority:    p.priority,
      deadline:    p.deadline ? p.deadline.slice(0, 10) : '',
      clientId:    p.clientId ?? '',
    })
    setOpen(true)
  }

  const submit = async () => {
    setLoading(true)
    const payload: any = {
      title:       form.title,
      description: form.description || null,
      status:      form.status,
      priority:    form.priority,
      deadline:    form.deadline ? new Date(form.deadline).toISOString() : null,
      clientId:    form.clientId || null,
    }
    try {
      if (editProject) await apiFetch(`/api/projects/${editProject.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      else await apiFetch('/api/projects', { method: 'POST', body: JSON.stringify(payload) })
      setOpen(false); load()
    } finally { setLoading(false) }
  }

  const deleteProject = async (id: string) => {
    if (!confirm('Supprimer ce projet ? Les tâches liées ne seront pas supprimées.')) return
    await apiFetch(`/api/projects/${id}`, { method: 'DELETE' }); load()
  }

  const clientOptions = [{ value: '', label: 'Aucun client' }, ...clients.map(c => ({ value: c.id, label: c.name }))]

  const urgent   = projects.filter(p => p.status === 'ACTIVE' && p.deadline && daysUntil(p.deadline) <= 7)
  const active   = projects.filter(p => p.status === 'ACTIVE')
  const done     = projects.filter(p => p.status === 'COMPLETED')
  const archived = projects.filter(p => p.status === 'ARCHIVED')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">Projets</h1>
          <p className="text-xs text-muted mt-0.5">{active.length} actif{active.length !== 1 ? 's' : ''} · {done.length} terminé{done.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={openCreate}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          Nouveau projet
        </Button>
      </div>

      {/* Urgents */}
      {urgent.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-danger uppercase tracking-widest mb-3">⚡ Urgents — deadline dans 7 jours ou moins</p>
          <div className="grid grid-cols-1 gap-3">
            {urgent.map(p => <ProjectCard key={p.id} project={p} onEdit={openEdit} onDelete={deleteProject} highlight />)}
          </div>
        </div>
      )}

      {/* Actifs */}
      {active.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-3">En cours</p>
          <div className="grid grid-cols-1 gap-3">
            {active.filter(p => !urgent.includes(p)).map(p => <ProjectCard key={p.id} project={p} onEdit={openEdit} onDelete={deleteProject} />)}
            {urgent.length === active.length && <p className="text-sm text-muted px-1">Tous les projets actifs sont urgents.</p>}
          </div>
        </div>
      )}

      {/* Terminés */}
      {done.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-3">Terminés</p>
          <div className="grid grid-cols-1 gap-3">
            {done.map(p => <ProjectCard key={p.id} project={p} onEdit={openEdit} onDelete={deleteProject} />)}
          </div>
        </div>
      )}

      {projects.length === 0 && (
        <Card className="text-center py-12">
          <p className="text-muted">Aucun projet. Créez votre premier projet pour organiser vos tâches.</p>
        </Card>
      )}

      {/* Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title={editProject ? 'Modifier le projet' : 'Nouveau projet'} size="sm">
        <div className="space-y-4">
          <Input label="Titre *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Refonte site client..." />
          <Input label="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Objectif du projet..." />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Statut" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}
              options={[{ value: 'ACTIVE', label: 'Actif' }, { value: 'COMPLETED', label: 'Terminé' }, { value: 'ARCHIVED', label: 'Archivé' }]} />
            <Select label="Priorité" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as ProjectPriority }))}
              options={[{ value: 'LOW', label: 'Basse' }, { value: 'MEDIUM', label: 'Moyenne' }, { value: 'HIGH', label: 'Haute' }, { value: 'URGENT', label: 'Urgente' }]} />
          </div>
          <Input label="Deadline" type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
          <Select label="Client lié" value={form.clientId} onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))} options={clientOptions} />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Annuler</Button>
            <Button className="flex-1" loading={loading} onClick={submit} disabled={!form.title.trim()}>
              {editProject ? 'Enregistrer' : 'Créer'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function ProjectCard({ project: p, onEdit, onDelete, highlight = false }: {
  project: Project
  onEdit: (p: Project) => void
  onDelete: (id: string) => void
  highlight?: boolean
}) {
  const tasks   = p.tasks ?? []
  const total   = tasks.length
  const doneCount = tasks.filter(t => t.status === 'DONE').length
  const pct     = total === 0 ? 0 : Math.round((doneCount / total) * 100)
  const remaining = total - doneCount
  const pMeta   = projectPriorityMeta[p.priority]
  const sMeta   = projectStatusMeta[p.status]

  return (
    <div className={`rounded-xl border transition-all ${highlight ? 'border-danger/30 bg-danger/5' : 'border-white/5 bg-surface'}`}>
      <div className="flex items-start gap-4 p-5">
        {/* Left */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/projects/${p.id}`} className="text-sm font-semibold text-[#E5E7EB] hover:text-primary transition-colors">
              {p.title}
            </Link>
            <Badge variant={pMeta.badge}>{pMeta.label}</Badge>
            {p.status !== 'ACTIVE' && <Badge variant={sMeta.badge}>{sMeta.label}</Badge>}
          </div>
          {p.description && <p className="text-xs text-muted mt-1 truncate">{p.description}</p>}
          {p.client && <p className="text-xs text-muted/60 mt-0.5">{p.client.company ?? p.client.name}</p>}

          {/* Progress */}
          {total > 0 && (
            <div className="mt-3 flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${pct === 100 ? 'bg-success' : 'bg-primary'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs text-muted shrink-0 tabular-nums">{doneCount}/{total}</span>
            </div>
          )}
          {total > 0 && (
            <p className="text-xs mt-1.5">
              {pct === 100
                ? <span className="text-success">Toutes les tâches terminées ✓</span>
                : <span className="text-muted">{remaining} tâche{remaining !== 1 ? 's' : ''} restante{remaining !== 1 ? 's' : ''}</span>
              }
            </p>
          )}
          {total === 0 && <p className="text-xs text-muted mt-2">Aucune tâche — <Link href={`/projects/${p.id}`} className="text-primary hover:underline">en ajouter</Link></p>}
        </div>

        {/* Right */}
        <div className="flex flex-col items-end gap-3 shrink-0">
          {p.deadline && (() => {
            const days = daysUntil(p.deadline)
            const { text, cls } = urgencyLabel(days, p.deadline)
            return <span className={`text-xs ${cls}`}>{text}</span>
          })()}
          <div className="flex items-center gap-1.5">
            <Link href={`/projects/${p.id}`}>
              <button className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-white/5 transition-colors">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </Link>
            <button onClick={() => onEdit(p)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-[#E5E7EB] hover:bg-white/5 transition-colors">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button onClick={() => onDelete(p.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-danger hover:bg-white/5 transition-colors">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

