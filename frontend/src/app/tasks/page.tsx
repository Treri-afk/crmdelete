'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { Task, TaskStatus, TaskPriority, Client, Deal } from '@/lib/types'
import { taskStatusMeta, taskPriorityMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

const STATUS_OPTIONS: { value: TaskStatus | ''; label: string }[] = [
  { value: '', label: 'Tous les statuts' },
  { value: 'TODO', label: 'À faire' },
  { value: 'IN_PROGRESS', label: 'En cours' },
  { value: 'DONE', label: 'Terminé' },
]

const PRIORITY_OPTIONS: { value: TaskPriority | ''; label: string }[] = [
  { value: '', label: 'Toutes priorités' },
  { value: 'LOW', label: 'Basse' },
  { value: 'MEDIUM', label: 'Moyenne' },
  { value: 'HIGH', label: 'Haute' },
  { value: 'URGENT', label: 'Urgente' },
]

const emptyForm = {
  title: '',
  description: '',
  status: 'TODO' as TaskStatus,
  priority: 'MEDIUM' as TaskPriority,
  dueDate: '',
  clientId: '',
  dealId: '',
}

export default function TasksPage() {
  const [tasks, setTasks]     = useState<Task[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [deals, setDeals]     = useState<Deal[]>([])
  const [filterStatus, setFilterStatus]     = useState<TaskStatus | ''>('')
  const [filterPriority, setFilterPriority] = useState<TaskPriority | ''>('')
  const [open, setOpen]       = useState(false)
  const [loading, setLoading] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [form, setForm]       = useState(emptyForm)

  const load = () => {
    const params = new URLSearchParams()
    if (filterStatus)   params.set('status',   filterStatus)
    if (filterPriority) params.set('priority', filterPriority)
    apiFetch<Task[]>(`/api/tasks?${params}`).then(setTasks)
  }

  useEffect(() => { load() }, [filterStatus, filterPriority])

  useEffect(() => {
    apiFetch<Client[]>('/api/clients').then(setClients)
    apiFetch<Deal[]>('/api/deals').then(setDeals)
  }, [])

  const openCreate = () => { setEditTask(null); setForm(emptyForm); setOpen(true) }
  const openEdit   = (t: Task) => {
    setEditTask(t)
    setForm({
      title:       t.title,
      description: t.description ?? '',
      status:      t.status,
      priority:    t.priority,
      dueDate:     t.dueDate ? t.dueDate.slice(0, 10) : '',
      clientId:    t.clientId ?? '',
      dealId:      t.dealId ?? '',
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
      dueDate:     form.dueDate ? new Date(form.dueDate).toISOString() : null,
      clientId:    form.clientId || null,
      dealId:      form.dealId || null,
    }
    try {
      if (editTask) await apiFetch(`/api/tasks/${editTask.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      else await apiFetch('/api/tasks', { method: 'POST', body: JSON.stringify(payload) })
      setOpen(false); load()
    } finally { setLoading(false) }
  }

  const deleteTask = async (id: string) => {
    if (!confirm('Supprimer cette tâche ?')) return
    await apiFetch(`/api/tasks/${id}`, { method: 'DELETE' }); load()
  }

  const toggleDone = async (t: Task) => {
    const next: TaskStatus = t.status === 'DONE' ? 'TODO' : 'DONE'
    await apiFetch(`/api/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) })
    load()
  }

  const clientOptions = [{ value: '', label: 'Aucun client' }, ...clients.map(c => ({ value: c.id, label: c.name }))]
  const dealOptions   = [{ value: '', label: 'Aucun deal' }, ...deals.map(d => ({ value: d.id, label: d.title }))]

  const todayStr = new Date().toISOString().slice(0, 10)
  const overdue  = tasks.filter(t => t.status !== 'DONE' && t.dueDate && t.dueDate.slice(0, 10) < todayStr).length
  const todo     = tasks.filter(t => t.status === 'TODO').length
  const inProg   = tasks.filter(t => t.status === 'IN_PROGRESS').length
  const done     = tasks.filter(t => t.status === 'DONE').length

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#E5E7EB]">Tâches</h1>
          <p className="text-xs text-muted mt-0.5">{tasks.length} tâche{tasks.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={openCreate}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          Nouvelle tâche
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'À faire',   value: todo,   accent: 'text-muted' },
          { label: 'En cours',  value: inProg,  accent: 'text-primary' },
          { label: 'Terminées', value: done,    accent: 'text-success' },
          { label: 'En retard', value: overdue, accent: overdue > 0 ? 'text-danger' : 'text-muted' },
        ].map(s => (
          <Card key={s.label} padding="sm">
            <p className="text-xs text-muted">{s.label}</p>
            <p className={`text-2xl font-semibold mt-1 ${s.accent}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="w-44">
          <Select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as TaskStatus | '')}
            options={STATUS_OPTIONS}
          />
        </div>
        <div className="w-44">
          <Select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value as TaskPriority | '')}
            options={PRIORITY_OPTIONS}
          />
        </div>
        {(filterStatus || filterPriority) && (
          <button onClick={() => { setFilterStatus(''); setFilterPriority('') }} className="text-xs text-muted hover:text-[#E5E7EB] transition-colors">
            Réinitialiser
          </button>
        )}
      </div>

      {/* Table */}
      <Card padding="none">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              <th className="px-4 py-3 w-10" />
              <th className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">Tâche</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">Priorité</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">Statut</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">Échéance</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">Lié à</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-muted">Aucune tâche.</td></tr>
            ) : tasks.map(t => {
              const sMeta = taskStatusMeta[t.status]
              const pMeta = taskPriorityMeta[t.priority]
              const isOverdue = t.status !== 'DONE' && t.dueDate && t.dueDate.slice(0, 10) < todayStr
              return (
                <tr key={t.id} className={`border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors ${t.status === 'DONE' ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleDone(t)}
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${t.status === 'DONE' ? 'border-success bg-success/20' : 'border-white/20 hover:border-white/40'}`}
                    >
                      {t.status === 'DONE' && (
                        <svg className="w-3 h-3 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <p className={`font-medium text-[#E5E7EB] ${t.status === 'DONE' ? 'line-through' : ''}`}>{t.title}</p>
                    {t.description && <p className="text-xs text-muted mt-0.5 truncate max-w-xs">{t.description}</p>}
                  </td>
                  <td className="px-4 py-3"><Badge variant={pMeta.badge}>{pMeta.label}</Badge></td>
                  <td className="px-4 py-3"><Badge variant={sMeta.badge}>{sMeta.label}</Badge></td>
                  <td className="px-4 py-3 text-xs">
                    {t.dueDate ? (
                      <span className={isOverdue ? 'text-danger font-medium' : 'text-muted'}>
                        {fmt.date(t.dueDate)}
                        {isOverdue && ' · en retard'}
                      </span>
                    ) : <span className="text-muted">—</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {t.client ? (
                      <Link href={`/crm/${t.clientId}`} className="hover:text-primary transition-colors">
                        {t.client.company ?? t.client.name}
                      </Link>
                    ) : t.deal ? (
                      <Link href="/deals" className="hover:text-primary transition-colors">
                        {t.deal.title}
                      </Link>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => openEdit(t)} className="text-muted hover:text-[#E5E7EB] transition-colors">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
                      </button>
                      <button onClick={() => deleteTask(t.id)} className="text-muted hover:text-danger transition-colors">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>

      {/* Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title={editTask ? 'Modifier la tâche' : 'Nouvelle tâche'} size="sm">
        <div className="space-y-4">
          <Input
            label="Titre *"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Rappeler le client..."
          />
          <Input
            label="Description"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Détails optionnels..."
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Statut"
              value={form.status}
              onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}
              options={[
                { value: 'TODO',        label: 'À faire' },
                { value: 'IN_PROGRESS', label: 'En cours' },
                { value: 'DONE',        label: 'Terminé' },
              ]}
            />
            <Select
              label="Priorité"
              value={form.priority}
              onChange={e => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
              options={[
                { value: 'LOW',    label: 'Basse' },
                { value: 'MEDIUM', label: 'Moyenne' },
                { value: 'HIGH',   label: 'Haute' },
                { value: 'URGENT', label: 'Urgente' },
              ]}
            />
          </div>
          <Input
            label="Date d'échéance"
            type="date"
            value={form.dueDate}
            onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
          />
          <Select
            label="Client lié"
            value={form.clientId}
            onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))}
            options={clientOptions}
          />
          <Select
            label="Deal lié"
            value={form.dealId}
            onChange={e => setForm(f => ({ ...f, dealId: e.target.value }))}
            options={dealOptions}
          />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Annuler</Button>
            <Button className="flex-1" loading={loading} onClick={submit} disabled={!form.title.trim()}>
              {editTask ? 'Enregistrer' : 'Créer'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
